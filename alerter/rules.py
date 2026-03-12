"""Alert rule engine — evaluates predictions and generates alerts."""

from datetime import datetime, timedelta, timezone

# Minimum time between duplicate alerts for the same train + alert type
DEDUP_WINDOW = timedelta(minutes=5)

# Recent alert tracker: key = (train_pnr, alert_type), value = last alert timestamp
_recent_alerts: dict[tuple[str, str], datetime] = {}

# Severity mapping based on prediction class and confidence
SEVERITY_MAP = {
    1: "warning",   # Engine Overheating Risk
    2: "critical",  # Brake Failure Risk
    3: "warning",   # Vibration Anomaly
}


def evaluate_prediction(prediction: dict) -> dict | None:
    """
    Evaluate a prediction and return an alert dict if action needed.
    Returns None for normal predictions or deduplicated alerts.
    """
    pred_class = prediction.get("prediction_class", 0)

    # Normal — no alert
    if pred_class == 0:
        return None

    label = prediction.get("prediction_label", "Unknown")
    confidence = prediction.get("confidence", 0.0)
    train_pnr = prediction.get("train_pnr", "unknown")

    # Confidence threshold — skip low-confidence predictions
    if confidence < 0.5:
        return None

    # Deduplication
    key = (train_pnr, label)
    now = datetime.now(timezone.utc)
    if key in _recent_alerts:
        if now - _recent_alerts[key] < DEDUP_WINDOW:
            return None
    _recent_alerts[key] = now

    # Escalate severity at high confidence
    base_severity = SEVERITY_MAP.get(pred_class, "info")
    severity = "critical" if confidence > 0.85 and base_severity == "warning" else base_severity

    return {
        "train_pnr": train_pnr,
        "alert_type": label,
        "severity": severity,
        "confidence": confidence,
        "message": f"{label} detected on train {train_pnr} (confidence: {confidence:.0%})",
        "prediction_class": pred_class,
        "model_version": prediction.get("model_version", "unknown"),
        "timestamp": prediction.get("timestamp", now.isoformat()),
        "acknowledged": False,
    }


def clear_dedup_cache():
    """Clear old entries from dedup cache."""
    now = datetime.now(timezone.utc)
    expired = [k for k, v in _recent_alerts.items() if now - v > DEDUP_WINDOW * 2]
    for k in expired:
        del _recent_alerts[k]
