"""Failure scenario definitions and scheduling."""

import random

# Scenario distribution for enterprise telemetry simulation
SCENARIO_WEIGHTS = {
    "normal": 0.64,
    "overheat": 0.10,
    "brake_fail": 0.09,
    "vibration_anomaly": 0.09,
    "axle_overheat": 0.04,
    "fuel_efficiency_loss": 0.04,
}

SCENARIO_DESCRIPTIONS = {
    "normal": "All sensors within normal operating ranges",
    "overheat": "Engine temperature gradually rising to critical levels",
    "brake_fail": "Brake pressure dropping below safe thresholds",
    "vibration_anomaly": "Intermittent high-vibration spikes indicating wheel/bearing issues",
    "axle_overheat": "Axle bearing temperature increases under sustained load",
    "fuel_efficiency_loss": "Fuel burn rate rises due to injector and combustion inefficiency",
}


def assign_random_scenario() -> str:
    """Pick a random scenario based on weighted distribution."""
    return random.choices(
        list(SCENARIO_WEIGHTS.keys()),
        weights=list(SCENARIO_WEIGHTS.values()),
        k=1,
    )[0]


def get_all_scenarios() -> dict:
    return SCENARIO_DESCRIPTIONS.copy()
