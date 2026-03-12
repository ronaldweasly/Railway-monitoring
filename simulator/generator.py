"""Sensor data generator with realistic locomotive degradation patterns."""

import math
import random
from datetime import datetime


COMPONENT_ACTIONS = {
    "Engine": "Inspect coolant loop and radiator airflow.",
    "Braking": "Check compressor efficiency and brake pipe continuity.",
    "Wheel Assembly": "Inspect wheel balance, bogie suspension, and axle boxes.",
    "Axle Bearings": "Perform thermal scan and relubricate axle bearing pack.",
    "Fuel System": "Validate injector spray pattern and replace clogged filters.",
}


def clamp(value: float, minimum: float, maximum: float) -> float:
    return max(minimum, min(maximum, value))


class SensorGenerator:
    """Generates realistic simulated locomotive telemetry for enterprise dashboards."""

    def __init__(self, train_pnr: str, scenario: str = "normal"):
        self.train_pnr = train_pnr
        self.scenario = scenario
        self.tick = 0

        seed = abs(hash(train_pnr)) % 100_000
        self.rng = random.Random(seed)
        self.base_temp = self.rng.uniform(66.0, 74.0)
        self.base_pressure = self.rng.uniform(7.2, 8.4)
        self.base_vibration = self.rng.uniform(1.6, 2.8)
        self.base_axle_temp = self.rng.uniform(58.0, 66.0)
        self.base_fuel = self.rng.uniform(96.0, 108.0)
        self.base_speed = self.rng.uniform(62.0, 108.0)
        self.base_rpm = self.rng.uniform(780.0, 1020.0)
        self.base_load = self.rng.uniform(0.38, 0.72)
        self.wear_factor = self.rng.uniform(0.12, 0.36)

    def set_scenario(self, scenario: str):
        self.scenario = scenario
        self.tick = 0

    def _noise(self, scale: float) -> float:
        return self.rng.gauss(0, scale)

    def _component_risk(self, engine_temp: float, brake_pressure: float, vibration: float, axle_temp: float, fuel_consumption: float, load_factor: float) -> dict[str, float]:
        thermal_risk = clamp((engine_temp - 84.0) / 20.0, 0.0, 1.0)
        brake_risk = clamp((5.8 - brake_pressure) / 2.6, 0.0, 1.0)
        vibration_risk = clamp((vibration - 4.0) / 3.8, 0.0, 1.0)
        axle_risk = clamp((axle_temp - 76.0) / 16.0, 0.0, 1.0)
        fuel_risk = clamp((fuel_consumption - 118.0) / 24.0, 0.0, 1.0)

        return {
            "Engine": clamp(thermal_risk * 0.92 + self.wear_factor * 0.18 + load_factor * 0.08, 0.0, 1.0),
            "Braking": clamp(brake_risk * 0.96 + self.wear_factor * 0.12, 0.0, 1.0),
            "Wheel Assembly": clamp(vibration_risk * 0.94 + self.wear_factor * 0.18, 0.0, 1.0),
            "Axle Bearings": clamp(axle_risk * 0.95 + self.wear_factor * 0.2, 0.0, 1.0),
            "Fuel System": clamp(fuel_risk * 0.88 + load_factor * 0.1, 0.0, 1.0),
        }

    def generate_reading(self) -> dict:
        """Generate one telemetry frame with gradual wear and scenario-driven faults."""
        self.tick += 1
        self.wear_factor = clamp(self.wear_factor + 0.01, 0.08, 1.45)

        load_factor = clamp(
            self.base_load + math.sin(self.tick / 8.5) * 0.12 + self._noise(0.04),
            0.2,
            1.0,
        )
        speed = clamp(
            self.base_speed + math.sin(self.tick / 5.5) * 7.0 + self._noise(3.4),
            0.0,
            140.0,
        )

        temp_bias = 0.0
        pressure_bias = 0.0
        vibration_bias = 0.0
        axle_bias = 0.0
        fuel_bias = 0.0

        if self.scenario == "overheat":
            temp_bias += min(self.tick * 0.42, 24.0)
            axle_bias += min(self.tick * 0.26, 12.0)
        elif self.scenario == "brake_fail":
            pressure_bias -= min(self.tick * 0.08, 2.9)
        elif self.scenario == "vibration_anomaly":
            vibration_bias += abs(math.sin(self.tick / 2.2)) * 1.8 + self.rng.choice([0.0, 0.0, 0.0, 1.8, 2.7])
        elif self.scenario == "axle_overheat":
            axle_bias += min(self.tick * 0.34, 18.0)
            vibration_bias += min(self.tick * 0.04, 1.2)
        elif self.scenario == "fuel_efficiency_loss":
            fuel_bias += min(self.tick * 0.18, 9.0)
            temp_bias += min(self.tick * 0.08, 6.0)

        engine_temp = clamp(
            self.base_temp + load_factor * 15.0 + self.wear_factor * 11.0 + temp_bias + self._noise(1.5),
            48.0,
            132.0,
        )
        brake_pressure = clamp(
            self.base_pressure - load_factor * 0.55 - self.wear_factor * 0.84 + pressure_bias + self._noise(0.12),
            1.2,
            8.8,
        )
        vibration = clamp(
            self.base_vibration + self.wear_factor * 1.85 + load_factor * 1.45 + vibration_bias + abs(self._noise(0.22)),
            0.8,
            15.0,
        )
        axle_temp = clamp(
            self.base_axle_temp + load_factor * 12.0 + self.wear_factor * 9.5 + axle_bias + self._noise(1.0),
            44.0,
            124.0,
        )
        rpm = clamp(
            self.base_rpm + load_factor * 620.0 + speed * 10.5 + self._noise(32.0),
            450.0,
            2400.0,
        )
        fuel_consumption = clamp(
            self.base_fuel + load_factor * 13.5 + self.wear_factor * 10.5 + fuel_bias + self._noise(1.8),
            78.0,
            165.0,
        )

        component_risk = self._component_risk(
            engine_temp,
            brake_pressure,
            vibration,
            axle_temp,
            fuel_consumption,
            load_factor,
        )
        predicted_component, top_risk = max(component_risk.items(), key=lambda item: item[1])
        failure_probability = clamp(top_risk * 0.82 + self.wear_factor * 0.12 + load_factor * 0.08, 0.03, 0.99)
        health_score = clamp(100.0 - failure_probability * 56.0 - self.wear_factor * 18.0, 18.0, 99.0)
        anomaly_score = clamp(sum(component_risk.values()) / len(component_risk), 0.0, 1.0)

        if failure_probability >= 0.85:
            severity = "critical"
            estimated_failure_window = "1-3 hours"
        elif failure_probability >= 0.68:
            severity = "warning"
            estimated_failure_window = "3-6 hours"
        else:
            severity = "healthy"
            estimated_failure_window = "12-24 hours"

        return {
            "train_pnr": self.train_pnr,
            "timestamp": datetime.utcnow().isoformat(),
            "scenario": self.scenario,
            "temperature": round(engine_temp, 1),
            "engine_temperature": round(engine_temp, 1),
            "brake_pressure": round(brake_pressure, 2),
            "vibration": round(vibration, 2),
            "wheel_vibration": round(vibration, 2),
            "axle_temperature": round(axle_temp, 1),
            "rpm": round(rpm, 0),
            "fuel_consumption": round(fuel_consumption, 1),
            "speed": round(speed, 1),
            "load_factor": round(load_factor, 2),
            "wear_factor": round(self.wear_factor, 2),
            "failure_probability": round(failure_probability, 2),
            "health_score": round(health_score, 0),
            "severity": severity,
            "predicted_component": predicted_component,
            "recommended_action": COMPONENT_ACTIONS[predicted_component],
            "estimated_failure_window": estimated_failure_window,
            "anomaly_score": round(anomaly_score, 2),
        }


def get_scenario_label(scenario: str) -> int:
    """Map scenario name to ML label."""
    return {
        "normal": 0,
        "overheat": 1,
        "brake_fail": 2,
        "vibration_anomaly": 3,
        "axle_overheat": 4,
        "fuel_efficiency_loss": 5,
    }.get(scenario, 0)
