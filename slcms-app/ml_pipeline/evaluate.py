"""Evaluate a trained model and print detailed metrics."""

import os
import sys
import json
import joblib
import pandas as pd
import numpy as np
from sklearn.metrics import (
    classification_report, confusion_matrix, accuracy_score, f1_score,
)

from config import FEATURE_COLUMNS, LABELS, MODEL_OUTPUT_DIR, TRAINING_DATA_PATH, MIN_ACCURACY, MIN_F1_PER_CLASS


def evaluate(model_path: str = None):
    if model_path is None:
        model_path = os.path.join(MODEL_OUTPUT_DIR, "model_latest.joblib")

    if not os.path.exists(model_path):
        print(f"Model not found at {model_path}")
        sys.exit(1)

    print(f"Loading model from {model_path}...")
    artifact = joblib.load(model_path)
    model = artifact["model"]
    scaler = artifact["scaler"]
    version = artifact.get("version", "unknown")

    print(f"Model version: {version}")
    print(f"Loading test data from {TRAINING_DATA_PATH}...")

    df = pd.read_csv(TRAINING_DATA_PATH)
    X = df[FEATURE_COLUMNS]
    y = df["label"]

    # Use last 20% as test (same split as training)
    from sklearn.model_selection import train_test_split
    _, X_test, _, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)

    X_test_scaled = scaler.transform(X_test)
    y_pred = model.predict(X_test_scaled)

    accuracy = accuracy_score(y_test, y_pred)
    print(f"\nAccuracy: {accuracy:.4f}")
    print(f"\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=list(LABELS.values())))

    print("Confusion Matrix:")
    cm = confusion_matrix(y_test, y_pred)
    print(cm)

    # Check promotion criteria
    f1_per_class = f1_score(y_test, y_pred, average=None)
    promoted = accuracy >= MIN_ACCURACY
    for i, f1 in enumerate(f1_per_class):
        if f1 < MIN_F1_PER_CLASS:
            promoted = False
            print(f"WARNING: Class {LABELS[i]} F1={f1:.3f} < {MIN_F1_PER_CLASS}")

    if promoted:
        print(f"\nModel {version} PASSES promotion criteria.")
    else:
        print(f"\nModel {version} FAILS promotion criteria.")

    return promoted


if __name__ == "__main__":
    model_file = sys.argv[1] if len(sys.argv) > 1 else None
    evaluate(model_file)
