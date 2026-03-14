"""Generate labeled training data for the ML model.

Creates a CSV with simulated sensor readings and engineered features,
each labeled with the failure scenario class.
"""

import os
import sys
import random
import numpy as np
import pandas as pd

from config import SAMPLES_PER_CLASS, FEATURE_COLUMNS, TRAINING_DATA_PATH


def generate_normal_sample(rng: random.Random) -> dict:
    temp = rng.gauss(72, 4)
    pressure = rng.gauss(7.0, 0.5)
    vibration = rng.gauss(3.5, 0.8)
    fuel = rng.gauss(11, 1.5)
    speed = rng.gauss(85, 15)
    return {
        "temperature": round(max(55, min(82, temp)), 1),
        "brake_pressure": round(max(5.5, min(8.5, pressure)), 2),
        "vibration": round(max(1.0, min(5.5, vibration)), 2),
        "fuel_consumption": round(max(7, min(16, fuel)), 1),
        "speed": round(max(30, min(130, speed)), 1),
        "temp_rolling_avg": round(max(55, min(80, temp + rng.gauss(0, 1))), 1),
        "temp_rate_of_change": round(rng.gauss(0, 0.3), 2),
        "vib_rolling_std": round(max(0.1, rng.gauss(0.5, 0.2)), 2),
        "pressure_rolling_min": round(max(5.0, min(8.0, pressure - abs(rng.gauss(0, 0.3)))), 2),
        "speed_normalized": round(max(0, min(1, speed / 160)), 3),
    }


def generate_overheat_sample(rng: random.Random) -> dict:
    temp = rng.gauss(95, 8)
    pressure = rng.gauss(6.8, 0.5)
    vibration = rng.gauss(4.5, 1.0)
    fuel = rng.gauss(14, 2)
    speed = rng.gauss(80, 15)
    temp_avg = temp - rng.uniform(3, 12)  # Rolling avg lags behind current
    return {
        "temperature": round(max(82, min(130, temp)), 1),
        "brake_pressure": round(max(5.0, min(8.5, pressure)), 2),
        "vibration": round(max(2.0, min(8.0, vibration)), 2),
        "fuel_consumption": round(max(10, min(22, fuel)), 1),
        "speed": round(max(30, min(130, speed)), 1),
        "temp_rolling_avg": round(max(75, min(120, temp_avg)), 1),
        "temp_rate_of_change": round(max(0.5, rng.gauss(2.0, 0.8)), 2),
        "vib_rolling_std": round(max(0.2, rng.gauss(0.8, 0.3)), 2),
        "pressure_rolling_min": round(max(4.5, min(8.0, pressure - abs(rng.gauss(0, 0.4)))), 2),
        "speed_normalized": round(max(0, min(1, speed / 160)), 3),
    }


def generate_brake_fail_sample(rng: random.Random) -> dict:
    temp = rng.gauss(73, 5)
    pressure = rng.gauss(3.0, 0.8)
    vibration = rng.gauss(3.8, 0.7)
    fuel = rng.gauss(11, 1.5)
    speed = rng.gauss(85, 15)
    return {
        "temperature": round(max(55, min(90, temp)), 1),
        "brake_pressure": round(max(0.8, min(4.5, pressure)), 2),
        "vibration": round(max(1.0, min(6.0, vibration)), 2),
        "fuel_consumption": round(max(7, min(16, fuel)), 1),
        "speed": round(max(30, min(130, speed)), 1),
        "temp_rolling_avg": round(max(55, min(85, temp + rng.gauss(0, 1.5))), 1),
        "temp_rate_of_change": round(rng.gauss(0, 0.4), 2),
        "vib_rolling_std": round(max(0.1, rng.gauss(0.5, 0.2)), 2),
        "pressure_rolling_min": round(max(0.5, min(4.0, pressure - abs(rng.gauss(0.5, 0.3)))), 2),
        "speed_normalized": round(max(0, min(1, speed / 160)), 3),
    }


def generate_vibration_sample(rng: random.Random) -> dict:
    temp = rng.gauss(74, 5)
    pressure = rng.gauss(6.8, 0.5)
    vibration = rng.gauss(9, 2)
    fuel = rng.gauss(12, 1.5)
    speed = rng.gauss(85, 15)
    return {
        "temperature": round(max(55, min(90, temp)), 1),
        "brake_pressure": round(max(5.0, min(8.5, pressure)), 2),
        "vibration": round(max(5.5, min(15, vibration)), 2),
        "fuel_consumption": round(max(7, min(16, fuel)), 1),
        "speed": round(max(30, min(130, speed)), 1),
        "temp_rolling_avg": round(max(55, min(85, temp + rng.gauss(0, 1))), 1),
        "temp_rate_of_change": round(rng.gauss(0.1, 0.3), 2),
        "vib_rolling_std": round(max(1.5, rng.gauss(3.5, 1.0)), 2),
        "pressure_rolling_min": round(max(4.5, min(8.0, pressure - abs(rng.gauss(0, 0.3)))), 2),
        "speed_normalized": round(max(0, min(1, speed / 160)), 3),
    }


GENERATORS = {
    0: generate_normal_sample,
    1: generate_overheat_sample,
    2: generate_brake_fail_sample,
    3: generate_vibration_sample,
}


def main():
    rng = random.Random(42)
    rows = []

    for label, count in SAMPLES_PER_CLASS.items():
        gen_func = GENERATORS[label]
        print(f"Generating {count} samples for class {label}...")
        for _ in range(count):
            sample = gen_func(rng)
            sample["label"] = label
            rows.append(sample)

    df = pd.DataFrame(rows)
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)  # Shuffle

    os.makedirs(os.path.dirname(TRAINING_DATA_PATH) or ".", exist_ok=True)
    df.to_csv(TRAINING_DATA_PATH, index=False)
    print(f"\nGenerated {len(df)} samples -> {TRAINING_DATA_PATH}")
    print(f"Class distribution:\n{df['label'].value_counts().sort_index()}")


if __name__ == "__main__":
    main()
