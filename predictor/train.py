"""Train ML models for SLCMS locomotive health prediction.

Trains two models:
  1. RandomForest classifier — failure type prediction (4 classes)
  2. IsolationForest — unsupervised anomaly detection

Usage:
    python predictor/train.py              # Full training
    python predictor/train.py --quick      # Quick smoke test (small subset)
"""

import argparse
import json
import os
import sys
from datetime import datetime, timezone

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    f1_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

# Allow running from repo root
sys.path.insert(0, os.path.dirname(__file__))
from feature_engine import FEATURE_COLUMNS

LABELS = {
    0: "Normal",
    1: "Engine Overheating Risk",
    2: "Brake Failure Risk",
    3: "Vibration Anomaly",
}

# Extended feature columns for the new model
TRAIN_FEATURE_COLUMNS = list(FEATURE_COLUMNS)

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
TRAINING_DATA_DEFAULT = os.path.join(
    os.path.dirname(os.path.dirname(__file__)), "training_data.csv"
)


def get_next_version() -> str:
    os.makedirs(MODEL_DIR, exist_ok=True)
    existing = [
        f
        for f in os.listdir(MODEL_DIR)
        if f.startswith("model_v") and f.endswith(".joblib")
    ]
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


def add_derived_features(df: pd.DataFrame) -> pd.DataFrame:
    """Add derived features if they're missing from the CSV."""
    if "vib_fft_energy" not in df.columns:
        df["vib_fft_energy"] = df["vibration"].rolling(4, min_periods=1).apply(
            lambda x: np.sum(np.abs(np.fft.rfft(x - x.mean())) ** 2) / len(x)
            if len(x) >= 4
            else 0.0
        )
    if "temp_vib_interaction" not in df.columns:
        df["temp_vib_interaction"] = df["temperature"] * df["vibration"] / 100.0
    if "brake_margin" not in df.columns:
        df["brake_margin"] = (df["brake_pressure"] - 3.0).clip(lower=0.0)
    return df


def train(
    data_path: str = TRAINING_DATA_DEFAULT,
    quick: bool = False,
    min_accuracy: float = 0.85,
) -> dict:
    print("=" * 60)
    print("SLCMS ML Model Training Pipeline")
    print("=" * 60)

    # 1. Load data
    print(f"\nLoading data from {data_path}...")
    df = pd.read_csv(data_path)

    if quick:
        df = df.sample(n=min(2000, len(df)), random_state=42)
        print(f"Quick mode: using {len(df)} samples")

    print(f"Loaded {len(df):,} samples")

    # Add derived features if missing
    df = add_derived_features(df)

    # Use only columns that exist in both the data and our feature list
    available_features = [c for c in TRAIN_FEATURE_COLUMNS if c in df.columns]
    missing = [c for c in TRAIN_FEATURE_COLUMNS if c not in df.columns]
    if missing:
        print(f"Warning: Missing features (will use subset): {missing}")

    print(f"Features ({len(available_features)}): {available_features}")
    print(f"Class distribution:\n{df['label'].value_counts().sort_index()}")

    # 2. Split
    X = df[available_features].fillna(0)
    y = df["label"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )
    print(f"\nTrain: {len(X_train):,}, Test: {len(X_test):,}")

    # 3. Scale
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # 4. Train RandomForest classifier
    print("\n--- Training RandomForest Classifier ---")
    n_estimators = 30 if quick else 150
    clf = RandomForestClassifier(
        n_estimators=n_estimators,
        max_depth=15,
        min_samples_split=5,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1,
    )
    clf.fit(X_train_scaled, y_train)

    # 5. Evaluate classifier
    y_pred = clf.predict(X_test_scaled)
    y_proba = clf.predict_proba(X_test_scaled)
    accuracy = accuracy_score(y_test, y_pred)
    f1_macro = f1_score(y_test, y_pred, average="macro")

    # AUC (one-vs-rest)
    try:
        auc = roc_auc_score(y_test, y_proba, multi_class="ovr", average="macro")
    except ValueError:
        auc = 0.0

    report = classification_report(
        y_test, y_pred, target_names=list(LABELS.values()), output_dict=True
    )

    print(f"\n{'='*60}")
    print("CLASSIFIER RESULTS")
    print(f"{'='*60}")
    print(f"Accuracy: {accuracy:.4f}")
    print(f"F1 Macro: {f1_macro:.4f}")
    print(f"AUC:      {auc:.4f}")
    print(
        classification_report(y_test, y_pred, target_names=list(LABELS.values()))
    )

    # Feature importance
    importances = dict(zip(available_features, clf.feature_importances_))
    print("\nFeature Importance:")
    for feat, imp in sorted(importances.items(), key=lambda x: -x[1]):
        print(f"  {feat:30s}: {imp:.4f}")

    # 6. Train IsolationForest for anomaly detection
    print("\n--- Training IsolationForest (Anomaly Detection) ---")
    iso = IsolationForest(
        n_estimators=50 if quick else 100,
        contamination=0.15,
        random_state=42,
        n_jobs=-1,
    )
    iso.fit(X_train_scaled)
    anomaly_scores = iso.decision_function(X_test_scaled)
    anomaly_labels = iso.predict(X_test_scaled)
    n_anomalies = (anomaly_labels == -1).sum()
    print(f"Anomalies detected in test set: {n_anomalies}/{len(X_test)} ({100*n_anomalies/len(X_test):.1f}%)")

    # 7. Save models
    version = get_next_version()
    os.makedirs(MODEL_DIR, exist_ok=True)

    artifact = {
        "model": clf,
        "scaler": scaler,
        "isolation_forest": iso,
        "feature_columns": available_features,
        "labels": LABELS,
        "version": version,
        "accuracy": accuracy,
        "f1_macro": f1_macro,
        "auc": auc,
        "feature_importances": importances,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "training_samples": len(df),
    }

    model_path = os.path.join(MODEL_DIR, f"model_{version}.joblib")
    latest_path = os.path.join(MODEL_DIR, "model_latest.joblib")

    if accuracy >= min_accuracy or quick:
        joblib.dump(artifact, model_path)
        joblib.dump(artifact, latest_path)
        print(f"\nModel {version} saved to {model_path}")

        # Save metrics JSON
        metrics = {
            "version": version,
            "accuracy": round(accuracy, 4),
            "f1_macro": round(f1_macro, 4),
            "auc": round(auc, 4),
            "report": report,
            "feature_importances": {k: round(v, 4) for k, v in importances.items()},
            "training_samples": len(df),
            "trained_at": datetime.now(timezone.utc).isoformat(),
        }
        metrics_path = os.path.join(MODEL_DIR, f"metrics_{version}.json")
        with open(metrics_path, "w") as f:
            json.dump(metrics, f, indent=2, default=str)
        print(f"Metrics: {metrics_path}")
    else:
        print(f"\nModel BELOW threshold: {accuracy:.4f} < {min_accuracy}")
        print("Model NOT saved.")

    return {
        "version": version,
        "accuracy": accuracy,
        "f1_macro": f1_macro,
        "auc": auc,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train SLCMS ML model")
    parser.add_argument(
        "--data", type=str, default=TRAINING_DATA_DEFAULT, help="Training data CSV"
    )
    parser.add_argument(
        "--quick", action="store_true", help="Quick smoke test mode"
    )
    parser.add_argument(
        "--min-accuracy", type=float, default=0.85, help="Minimum accuracy to save"
    )
    args = parser.parse_args()
    train(data_path=args.data, quick=args.quick, min_accuracy=args.min_accuracy)
