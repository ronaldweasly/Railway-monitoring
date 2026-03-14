"""Train the ML model for locomotive health prediction."""

import os
import json
import joblib
import pandas as pd
import numpy as np
from datetime import datetime
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, accuracy_score

from config import (
    FEATURE_COLUMNS, MODEL_PARAMS, TRAINING_DATA_PATH,
    MODEL_OUTPUT_DIR, MIN_ACCURACY, LABELS,
)


def get_next_version() -> str:
    """Determine next model version number."""
    os.makedirs(MODEL_OUTPUT_DIR, exist_ok=True)
    existing = [f for f in os.listdir(MODEL_OUTPUT_DIR) if f.startswith("model_v") and f.endswith(".joblib")]
    if not existing:
        return "v1"
    versions = []
    for f in existing:
        try:
            v = int(f.replace("model_v", "").replace(".joblib", ""))
            versions.append(v)
        except ValueError:
            pass
    return f"v{max(versions, default=0) + 1}"


def train():
    print("=" * 60)
    print("SLCMS ML Model Training")
    print("=" * 60)

    # 1. Load data
    print(f"\nLoading training data from {TRAINING_DATA_PATH}...")
    df = pd.read_csv(TRAINING_DATA_PATH)
    print(f"Loaded {len(df)} samples")
    print(f"Features: {FEATURE_COLUMNS}")
    print(f"Class distribution:\n{df['label'].value_counts().sort_index()}")

    # 2. Split
    X = df[FEATURE_COLUMNS]
    y = df["label"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )
    print(f"\nTrain: {len(X_train)}, Test: {len(X_test)}")

    # 3. Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # 4. Train model
    print(f"\nTraining RandomForestClassifier with params: {MODEL_PARAMS}")
    model = RandomForestClassifier(**MODEL_PARAMS)
    model.fit(X_train_scaled, y_train)

    # 5. Evaluate
    y_pred = model.predict(X_test_scaled)
    accuracy = accuracy_score(y_test, y_pred)
    report = classification_report(y_test, y_pred, target_names=list(LABELS.values()), output_dict=True)

    print(f"\n{'='*60}")
    print(f"RESULTS")
    print(f"{'='*60}")
    print(f"Accuracy: {accuracy:.4f}")
    print(classification_report(y_test, y_pred, target_names=list(LABELS.values())))

    # Feature importance
    importances = model.feature_importances_
    print("\nFeature Importance:")
    for feat, imp in sorted(zip(FEATURE_COLUMNS, importances), key=lambda x: -x[1]):
        print(f"  {feat:25s}: {imp:.4f}")

    # 6. Save if good enough
    if accuracy >= MIN_ACCURACY:
        version = get_next_version()
        model_path = os.path.join(MODEL_OUTPUT_DIR, f"model_{version}.joblib")
        latest_path = os.path.join(MODEL_OUTPUT_DIR, "model_latest.joblib")

        artifact = {
            "model": model,
            "scaler": scaler,
            "feature_columns": FEATURE_COLUMNS,
            "labels": LABELS,
            "version": version,
            "accuracy": accuracy,
            "trained_at": datetime.utcnow().isoformat(),
            "training_samples": len(df),
        }

        os.makedirs(MODEL_OUTPUT_DIR, exist_ok=True)
        joblib.dump(artifact, model_path)
        joblib.dump(artifact, latest_path)

        # Save metrics JSON
        metrics_path = os.path.join(MODEL_OUTPUT_DIR, f"metrics_{version}.json")
        metrics = {
            "version": version,
            "accuracy": accuracy,
            "report": report,
            "training_samples": len(df),
            "trained_at": datetime.utcnow().isoformat(),
        }
        with open(metrics_path, "w") as f:
            json.dump(metrics, f, indent=2, default=str)

        print(f"\nModel {version} saved to {model_path}")
        print(f"Latest model link: {latest_path}")
        print(f"Metrics: {metrics_path}")
    else:
        print(f"\nModel BELOW threshold: {accuracy:.4f} < {MIN_ACCURACY}")
        print("Model NOT saved.")

    return accuracy


if __name__ == "__main__":
    train()
