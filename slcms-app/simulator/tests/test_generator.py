"""Tests for sensor data generator."""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from generator import SensorGenerator, get_scenario_label


def test_normal_reading_in_range():
    gen = SensorGenerator("TEST001", "normal")
    for _ in range(20):
        r = gen.generate_reading()
        assert 40 <= r["temperature"] <= 130
        assert 0.5 <= r["brake_pressure"] <= 9.0
        assert 0.5 <= r["vibration"] <= 15.0
        assert r["train_pnr"] == "TEST001"
        assert 0.0 <= r["failure_probability"] <= 1.0
        assert r["predicted_component"] in {
            "Engine",
            "Braking",
            "Wheel Assembly",
            "Axle Bearings",
            "Fuel System",
        }


def test_overheat_scenario_temp_rises():
    gen = SensorGenerator("TEST002", "overheat")
    temps = [gen.generate_reading()["temperature"] for _ in range(50)]
    # Temperature should generally increase over time
    assert temps[-1] > temps[0]


def test_brake_fail_pressure_drops():
    gen = SensorGenerator("TEST003", "brake_fail")
    pressures = [gen.generate_reading()["brake_pressure"] for _ in range(40)]
    # Pressure should generally decrease
    assert pressures[-1] < pressures[0]


def test_vibration_anomaly_has_spikes():
    gen = SensorGenerator("TEST004", "vibration_anomaly")
    vibs = [gen.generate_reading()["vibration"] for _ in range(50)]
    # At least some readings should be notably higher
    assert max(vibs) > 6.0


def test_axle_overheat_raises_axle_temperature():
    gen = SensorGenerator("TEST005", "axle_overheat")
    axle_temps = [gen.generate_reading()["axle_temperature"] for _ in range(40)]
    assert axle_temps[-1] > axle_temps[0]


def test_wear_factor_progresses_over_time():
    gen = SensorGenerator("TEST006", "normal")
    wear = [gen.generate_reading()["wear_factor"] for _ in range(5)]
    assert wear[-1] > wear[0]


def test_scenario_labels():
    assert get_scenario_label("normal") == 0
    assert get_scenario_label("overheat") == 1
    assert get_scenario_label("brake_fail") == 2
    assert get_scenario_label("vibration_anomaly") == 3
    assert get_scenario_label("axle_overheat") == 4
    assert get_scenario_label("fuel_efficiency_loss") == 5
