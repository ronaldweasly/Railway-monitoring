"""Health Predictor Service — ML inference on sensor data."""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import asyncio
import json
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from prometheus_fastapi_instrumentator import Instrumentator

from shared.config import settings
from shared.redis_client import get_redis, publish_to_stream, close_redis
from model_loader import get_model, load_model
from feature_engine import FeatureEngine

feature_engine = FeatureEngine()
consumer_task: asyncio.Task | None = None

LABELS = {
    0: "Normal",
    1: "Engine Overheating Risk",
    2: "Brake Failure Risk",
    3: "Vibration Anomaly",
}


def predict_from_features(features: dict) -> dict:
    """Run the ML model on extracted features, with explainability."""
    artifact = get_model()
    if artifact is None:
        result = rule_based_predict(features)
        result["failure_probability"] = result["confidence"] if result["prediction_class"] != 0 else 0.05
        result["component_health_scores"] = {}
        result["top_features_contributing"] = []
        return result

    model = artifact["model"]
    scaler = artifact["scaler"]
    feature_cols = artifact.get("feature_columns", list(features.keys()))

    X = [[features.get(col, 0) for col in feature_cols]]
    X_scaled = scaler.transform(X)

    prediction = int(model.predict(X_scaled)[0])
    probabilities = model.predict_proba(X_scaled)[0]
    confidence = float(probabilities[prediction])

    # Failure probability = 1 - P(Normal)
    failure_probability = round(1.0 - float(probabilities[0]), 3)

    # Component health scores from class probabilities
    component_health_scores = {
        "Engine": round(1.0 - float(probabilities[1]) if len(probabilities) > 1 else 1.0, 3),
        "Braking": round(1.0 - float(probabilities[2]) if len(probabilities) > 2 else 1.0, 3),
        "Wheel Assembly": round(1.0 - float(probabilities[3]) if len(probabilities) > 3 else 1.0, 3),
    }

    # Feature importance (from model's built-in importance, weighted by feature values)
    top_features = _get_top_features(artifact, features, feature_cols, X_scaled)

    return {
        "prediction_class": prediction,
        "prediction_label": LABELS.get(prediction, "Unknown"),
        "confidence": round(confidence, 3),
        "failure_probability": failure_probability,
        "component_health_scores": component_health_scores,
        "top_features_contributing": top_features,
        "probabilities": {
            LABELS[i]: round(float(p), 3)
            for i, p in enumerate(probabilities)
        },
        "model_version": artifact.get("version", "unknown"),
    }


def _get_top_features(artifact: dict, features: dict, feature_cols: list, X_scaled) -> list[dict]:
    """Get top contributing features using permutation-style importance."""
    stored_importances = artifact.get("feature_importances", {})
    if not stored_importances:
        # Fall back to model's feature_importances_ if available
        model = artifact["model"]
        if hasattr(model, "feature_importances_"):
            stored_importances = dict(zip(feature_cols, model.feature_importances_))
        else:
            return []

    # Rank by importance * abs(z-score of feature value)
    scored = []
    scaler = artifact["scaler"]
    for i, col in enumerate(feature_cols):
        importance = stored_importances.get(col, 0.0)
        z_score = abs(float(X_scaled[0][i])) if i < len(X_scaled[0]) else 0.0
        contribution = importance * (1.0 + z_score)
        scored.append({
            "feature": col,
            "importance": round(importance, 4),
            "value": features.get(col, 0),
            "contribution": round(contribution, 4),
        })

    scored.sort(key=lambda x: x["contribution"], reverse=True)
    return scored[:5]


def rule_based_predict(features: dict) -> dict:
    """Fallback rule-based prediction when ML model is not available."""
    temp = features.get("temperature", 72)
    pressure = features.get("brake_pressure", 7.0)
    vibration = features.get("vibration", 3.5)

    if temp > 90:
        return {"prediction_class": 1, "prediction_label": "Engine Overheating Risk",
                "confidence": min(0.95, 0.5 + (temp - 90) * 0.03),
                "probabilities": {}, "model_version": "rules_v1"}
    if pressure < 3.5:
        return {"prediction_class": 2, "prediction_label": "Brake Failure Risk",
                "confidence": min(0.95, 0.5 + (3.5 - pressure) * 0.15),
                "probabilities": {}, "model_version": "rules_v1"}
    if vibration > 7.0:
        return {"prediction_class": 3, "prediction_label": "Vibration Anomaly",
                "confidence": min(0.95, 0.5 + (vibration - 7.0) * 0.1),
                "probabilities": {}, "model_version": "rules_v1"}

    return {"prediction_class": 0, "prediction_label": "Normal",
            "confidence": 0.85, "probabilities": {}, "model_version": "rules_v1"}


async def consume_readings():
    """Background: consume sensor readings from Redis, run predictions, publish results."""
    r = await get_redis()
    group = "predictor_group"
    consumer = "predictor_1"
    stream = settings.STREAM_SENSOR_READINGS

    try:
        await r.xgroup_create(stream, group, id="0", mkstream=True)
    except Exception:
        pass

    while True:
        try:
            messages = await r.xreadgroup(
                groupname=group, consumername=consumer,
                streams={stream: ">"}, count=20, block=2000,
            )
            for _stream, entries in messages:
                for msg_id, fields in entries:
                    reading = json.loads(fields.get("payload", "{}"))

                    # Extract features and predict
                    features = feature_engine.extract_features(reading)
                    prediction = predict_from_features(features)

                    # Enrich prediction with train info
                    prediction["train_pnr"] = reading.get("train_pnr")
                    prediction["timestamp"] = reading.get("timestamp")

                    # Publish to predictions stream
                    await publish_to_stream(settings.STREAM_HEALTH_PREDICTIONS, prediction)
                    await r.xack(stream, group, msg_id)

        except Exception:
            await asyncio.sleep(2)


@asynccontextmanager
async def lifespan(app: FastAPI):
    global consumer_task
    consumer_task = asyncio.create_task(consume_readings())
    yield
    if consumer_task:
        consumer_task.cancel()
    await close_redis()


app = FastAPI(title="SLCMS Predictor", version="2.0.0", lifespan=lifespan)
Instrumentator().instrument(app).expose(app)


class PredictRequest(BaseModel):
    temperature: float
    brake_pressure: float
    vibration: float
    fuel_consumption: float = 11.0
    speed: float = 80.0


@app.get("/health")
async def health_check():
    model = get_model()
    return {
        "status": "ok",
        "service": "predictor",
        "model_loaded": model is not None,
        "model_version": model.get("version") if model else None,
    }


@app.post("/predict")
async def predict(data: PredictRequest):
    """On-demand prediction from raw sensor values.

    Returns failure_probability, component_health_scores, and top_features_contributing.
    """
    reading = data.model_dump()
    reading["train_pnr"] = "manual"
    features = feature_engine.extract_features(reading)
    result = predict_from_features(features)
    return result


class BatchPredictRequest(BaseModel):
    readings: list[PredictRequest]
    train_id: str = "batch"


@app.post("/predict/batch")
async def predict_batch(data: BatchPredictRequest):
    """Batch prediction from multiple recent readings for a train."""
    results = []
    for reading_data in data.readings:
        reading = reading_data.model_dump()
        reading["train_pnr"] = data.train_id
        features = feature_engine.extract_features(reading)
        result = predict_from_features(features)
        results.append(result)

    if not results:
        raise HTTPException(status_code=400, detail="No readings provided")

    # Aggregate: use latest prediction, average probabilities
    latest = results[-1]
    return {
        "train_id": data.train_id,
        "prediction_count": len(results),
        "latest_prediction": latest,
        "failure_probability": latest.get("failure_probability", 0),
        "component_health_scores": latest.get("component_health_scores", {}),
        "top_features_contributing": latest.get("top_features_contributing", []),
    }


@app.get("/model/info")
async def model_info():
    """Return current model metadata."""
    artifact = get_model()
    if artifact is None:
        return {"model_loaded": False, "version": None}
    return {
        "model_loaded": True,
        "version": artifact.get("version"),
        "accuracy": artifact.get("accuracy"),
        "f1_macro": artifact.get("f1_macro"),
        "auc": artifact.get("auc"),
        "feature_columns": artifact.get("feature_columns"),
        "feature_importances": artifact.get("feature_importances"),
        "training_samples": artifact.get("training_samples"),
        "trained_at": artifact.get("trained_at"),
    }


@app.post("/reload-model")
async def reload_model():
    """Force reload the ML model from disk."""
    try:
        artifact = load_model(force=True)
        return {"status": "reloaded", "version": artifact.get("version")}
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
