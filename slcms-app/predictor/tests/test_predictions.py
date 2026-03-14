"""Tests for the predictor service."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from feature_engine import FeatureEngine
from main import rule_based_predict


def test_feature_extraction_returns_all_columns():
    engine = FeatureEngine()
    reading = {
        "train_pnr": "12301",
        "temperature": 75.0,
        "brake_pressure": 7.0,
        "vibration": 3.5,
        "fuel_consumption": 11.0,
        "speed": 80.0,
    }
    features = engine.extract_features(reading)
    assert "temperature" in features
    assert "temp_rolling_avg" in features
    assert "vib_rolling_std" in features
    assert "speed_normalized" in features


def test_rule_based_normal():
    result = rule_based_predict({
        "temperature": 72, "brake_pressure": 7.0, "vibration": 3.5
    })
    assert result["prediction_class"] == 0


def test_rule_based_overheat():
    result = rule_based_predict({
        "temperature": 100, "brake_pressure": 7.0, "vibration": 3.5
    })
    assert result["prediction_class"] == 1


def test_rule_based_brake_failure():
    result = rule_based_predict({
        "temperature": 72, "brake_pressure": 2.0, "vibration": 3.5
    })
    assert result["prediction_class"] == 2


def test_rule_based_vibration():
    result = rule_based_predict({
        "temperature": 72, "brake_pressure": 7.0, "vibration": 9.0
    })
    assert result["prediction_class"] == 3
