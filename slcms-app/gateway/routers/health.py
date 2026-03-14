"""Health prediction endpoints — proxy to predictor service."""

import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
import httpx

from shared.config import settings
from models.database import get_db, HealthPrediction, User, Threshold, MLModel
from models.schemas import PredictionOut, PredictionRequest, ThresholdOut, ThresholdUpdate, ModelInfo
from middleware.auth import get_current_user

router = APIRouter()


@router.get("/{pnr}", response_model=PredictionOut | None)
async def get_latest_prediction(
    pnr: str,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    """Get latest health prediction for a train."""
    result = await db.execute(
        select(HealthPrediction)
        .where(HealthPrediction.train_pnr == pnr)
        .order_by(HealthPrediction.timestamp.desc())
        .limit(1)
    )
    pred = result.scalar_one_or_none()
    if not pred:
        return None
    return PredictionOut(
        prediction_class=pred.prediction_class,
        prediction_label=pred.prediction_label,
        confidence=pred.confidence,
        probabilities={
            "Normal": pred.prob_normal or 0,
            "Engine Overheating Risk": pred.prob_overheat or 0,
            "Brake Failure Risk": pred.prob_brake_fail or 0,
            "Vibration Anomaly": pred.prob_vibration or 0,
        },
        timestamp=pred.timestamp,
        model_version=pred.model_version,
    )


@router.get("/{pnr}/history", response_model=list[PredictionOut])
async def get_prediction_history(
    pnr: str,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(HealthPrediction)
        .where(HealthPrediction.train_pnr == pnr)
        .order_by(HealthPrediction.timestamp.desc())
        .limit(limit)
    )
    preds = result.scalars().all()
    return [
        PredictionOut(
            prediction_class=p.prediction_class,
            prediction_label=p.prediction_label,
            confidence=p.confidence,
            probabilities={
                "Normal": p.prob_normal or 0,
                "Engine Overheating Risk": p.prob_overheat or 0,
                "Brake Failure Risk": p.prob_brake_fail or 0,
                "Vibration Anomaly": p.prob_vibration or 0,
            },
            timestamp=p.timestamp,
            model_version=p.model_version,
        )
        for p in preds
    ]


@router.post("/predict", response_model=PredictionOut)
async def on_demand_predict(
    data: PredictionRequest,
    _user: User = Depends(get_current_user),
):
    """Send data to predictor service for on-demand prediction."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                f"{settings.PREDICTOR_URL}/predict",
                json=data.model_dump(),
            )
            resp.raise_for_status()
            return PredictionOut(**resp.json())
    except httpx.HTTPError:
        raise HTTPException(status_code=503, detail="Predictor service unavailable")


# --- Thresholds ---
@router.get("/settings/thresholds", response_model=ThresholdOut)
async def get_thresholds(db: AsyncSession = Depends(get_db), _user: User = Depends(get_current_user)):
    result = await db.execute(select(Threshold).where(Threshold.id == 1))
    th = result.scalar_one_or_none()
    if not th:
        th = Threshold(id=1)
        db.add(th)
        await db.commit()
        await db.refresh(th)
    return ThresholdOut.model_validate(th)


@router.put("/settings/thresholds", response_model=ThresholdOut)
async def update_thresholds(
    data: ThresholdUpdate,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(select(Threshold).where(Threshold.id == 1))
    th = result.scalar_one_or_none()
    if not th:
        th = Threshold(id=1)
        db.add(th)

    for field, value in data.model_dump().items():
        setattr(th, field, value)
    await db.commit()
    await db.refresh(th)
    return ThresholdOut.model_validate(th)


# --- Model Info ---
@router.get("/model/info", response_model=ModelInfo | None)
async def get_model_info(db: AsyncSession = Depends(get_db), _user: User = Depends(get_current_user)):
    result = await db.execute(
        select(MLModel).where(MLModel.is_active == True).limit(1)
    )
    model = result.scalar_one_or_none()
    if not model:
        return None
    return ModelInfo(
        version=model.version,
        accuracy=model.accuracy,
        f1_score=model.f1_score,
        training_samples=model.training_samples,
        trained_at=model.trained_at,
        is_active=model.is_active,
    )
