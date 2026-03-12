"""Tests for the alerter rules engine."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from rules import evaluate_prediction, _recent_alerts


def setup_function():
    _recent_alerts.clear()


def test_normal_prediction_no_alert():
    pred = {"prediction_class": 0, "prediction_label": "Normal", "confidence": 0.9}
    assert evaluate_prediction(pred) is None


def test_overheat_generates_alert():
    pred = {
        "prediction_class": 1,
        "prediction_label": "Engine Overheating Risk",
        "confidence": 0.78,
        "train_pnr": "12301",
    }
    alert = evaluate_prediction(pred)
    assert alert is not None
    assert alert["severity"] == "warning"
    assert alert["train_pnr"] == "12301"


def test_high_confidence_escalates_severity():
    pred = {
        "prediction_class": 1,
        "prediction_label": "Engine Overheating Risk",
        "confidence": 0.92,
        "train_pnr": "12302",
    }
    alert = evaluate_prediction(pred)
    assert alert is not None
    assert alert["severity"] == "critical"


def test_brake_failure_is_critical():
    pred = {
        "prediction_class": 2,
        "prediction_label": "Brake Failure Risk",
        "confidence": 0.7,
        "train_pnr": "12303",
    }
    alert = evaluate_prediction(pred)
    assert alert is not None
    assert alert["severity"] == "critical"


def test_low_confidence_suppressed():
    pred = {
        "prediction_class": 1,
        "prediction_label": "Engine Overheating Risk",
        "confidence": 0.3,
        "train_pnr": "12304",
    }
    assert evaluate_prediction(pred) is None


def test_dedup_suppresses_repeat():
    pred = {
        "prediction_class": 3,
        "prediction_label": "Vibration Anomaly",
        "confidence": 0.75,
        "train_pnr": "12305",
    }
    first = evaluate_prediction(pred)
    second = evaluate_prediction(pred)
    assert first is not None
    assert second is None  # dedup suppresses
