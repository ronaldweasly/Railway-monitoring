"""Generate historical training data from the simulator's sensor engine.

Produces a CSV with realistic timeseries including labelled failure windows,
degradation signals (RUL-like), and anomaly markers.

Usage:
    python simulator/generate_historical.py --days 30 --trains 20 --output training_data_expanded.csv
"""

import argparse
import csv
import math
import os
import random
import sys
from datetime import datetime, timedelta

# Allow running from repo root
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from simulator.generator import SensorGenerator, get_scenario_label
from simulator.scenarios import assign_random_scenario

FEATURE_COLUMNS = [
    "timestamp",
    "train_id",
    "scenario",
    "temperature",
    "brake_pressure",
    "vibration",
    "fuel_consumption",
    "speed",
    "rpm",
    "axle_temperature",
    "load_factor",
    "wear_factor",
    "failure_probability",
    "health_score",
    "anomaly_score",
    "severity",
    "predicted_component",
    "latitude",
    "longitude",
    # Engineered features
    "temp_rolling_avg",
    "temp_rate_of_change",
    "vib_rolling_std",
    "pressure_rolling_min",
    "speed_normalized",
    # Labels
    "label",
    "is_failure_within_24h",
    "rul_hours",
]


def generate_historical_data(
    num_days: int = 30,
    num_trains: int = 20,
    readings_per_hour: int = 30,
    seed: int = 42,
) -> list[dict]:
    """Generate historical sensor data with controlled failure scenarios.

    Each train runs through a sequence of scenarios with realistic transitions.
    Failure windows are labelled for supervised learning.
    """
    rng = random.Random(seed)
    rows = []

    train_ids = [f"LOCO-{i:04d}" for i in range(1, num_trains + 1)]
    start_time = datetime(2025, 1, 1, 0, 0, 0)
    total_readings = num_days * 24 * readings_per_hour
    interval_seconds = 3600 / readings_per_hour  # seconds between readings

    for train_id in train_ids:
        gen = SensorGenerator(train_id, "normal")

        # Plan scenario transitions for this train
        scenario_schedule = _plan_scenarios(rng, total_readings)

        # Rolling buffers for feature engineering
        temp_buf: list[float] = []
        vib_buf: list[float] = []
        pres_buf: list[float] = []
        window_size = 30

        for tick in range(total_readings):
            # Apply scenario at this tick
            scenario, ticks_until_failure = scenario_schedule[tick]
            if gen.scenario != scenario:
                gen.set_scenario(scenario)

            reading = gen.generate_reading()
            ts = start_time + timedelta(seconds=tick * interval_seconds)

            # Update rolling buffers
            temp = reading["temperature"]
            vib = reading["vibration"]
            pres = reading["brake_pressure"]
            speed = reading["speed"]

            temp_buf.append(temp)
            vib_buf.append(vib)
            pres_buf.append(pres)
            if len(temp_buf) > window_size:
                temp_buf.pop(0)
            if len(vib_buf) > window_size:
                vib_buf.pop(0)
            if len(pres_buf) > window_size:
                pres_buf.pop(0)

            # Compute rolling features
            temp_avg = sum(temp_buf) / len(temp_buf)
            vib_std = _std(vib_buf) if len(vib_buf) > 1 else 0.0
            pres_min = min(pres_buf)

            # Temperature rate of change
            if len(temp_buf) >= 3:
                n = len(temp_buf)
                x_mean = (n - 1) / 2.0
                y_mean = sum(temp_buf) / n
                num = sum((i - x_mean) * (t - y_mean) for i, t in enumerate(temp_buf))
                den = sum((i - x_mean) ** 2 for i in range(n))
                slope = num / den if den != 0 else 0.0
                temp_rate = slope * readings_per_hour  # per hour
            else:
                temp_rate = 0.0

            speed_norm = min(1.0, max(0.0, speed / 160.0))

            # Labels
            label = get_scenario_label(scenario)
            is_failure = 1 if (ticks_until_failure is not None and ticks_until_failure <= 24 * readings_per_hour) else 0
            rul = round(ticks_until_failure / readings_per_hour, 1) if ticks_until_failure is not None else 999.0

            # GPS (simplified - just vary slightly)
            lat = 20.0 + rng.uniform(-5, 10) + math.sin(tick / 500) * 2
            lng = 75.0 + rng.uniform(-5, 10) + math.cos(tick / 500) * 2

            rows.append({
                "timestamp": ts.isoformat(),
                "train_id": train_id,
                "scenario": scenario,
                "temperature": round(temp, 1),
                "brake_pressure": round(pres, 2),
                "vibration": round(vib, 2),
                "fuel_consumption": reading["fuel_consumption"],
                "speed": round(speed, 1),
                "rpm": reading["rpm"],
                "axle_temperature": reading["axle_temperature"],
                "load_factor": reading["load_factor"],
                "wear_factor": reading["wear_factor"],
                "failure_probability": reading["failure_probability"],
                "health_score": reading["health_score"],
                "anomaly_score": reading["anomaly_score"],
                "severity": reading["severity"],
                "predicted_component": reading["predicted_component"],
                "latitude": round(lat, 4),
                "longitude": round(lng, 4),
                "temp_rolling_avg": round(temp_avg, 1),
                "temp_rate_of_change": round(temp_rate, 2),
                "vib_rolling_std": round(vib_std, 2),
                "pressure_rolling_min": round(pres_min, 2),
                "speed_normalized": round(speed_norm, 3),
                "label": label,
                "is_failure_within_24h": is_failure,
                "rul_hours": round(rul, 1),
            })

    return rows


def _plan_scenarios(rng: random.Random, total_ticks: int) -> list[tuple[str, int | None]]:
    """Plan scenario transitions over the total timeline.

    Returns a list of (scenario, ticks_until_next_failure_event) per tick.
    Normal periods have ticks_until_failure=None.
    Fault periods count down to a simulated failure event.
    """
    schedule: list[tuple[str, int | None]] = []
    tick = 0

    while tick < total_ticks:
        # Normal period: 200-2000 ticks
        normal_len = rng.randint(200, 2000)
        for _ in range(min(normal_len, total_ticks - tick)):
            schedule.append(("normal", None))
            tick += 1

        if tick >= total_ticks:
            break

        # Fault period: 50-300 ticks
        fault_scenario = rng.choice([
            "overheat", "brake_fail", "vibration_anomaly",
            "axle_overheat", "fuel_efficiency_loss",
        ])
        fault_len = rng.randint(50, 300)
        actual_fault_len = min(fault_len, total_ticks - tick)

        for i in range(actual_fault_len):
            ticks_remaining = actual_fault_len - i
            schedule.append((fault_scenario, ticks_remaining))
            tick += 1

    return schedule


def _std(values: list[float]) -> float:
    """Compute standard deviation."""
    n = len(values)
    if n < 2:
        return 0.0
    mean = sum(values) / n
    variance = sum((x - mean) ** 2 for x in values) / (n - 1)
    return variance ** 0.5


def main():
    parser = argparse.ArgumentParser(description="Generate historical SLCMS training data")
    parser.add_argument("--days", type=int, default=30, help="Number of days to simulate")
    parser.add_argument("--trains", type=int, default=20, help="Number of locomotives")
    parser.add_argument("--readings-per-hour", type=int, default=30, help="Readings per hour per train")
    parser.add_argument("--output", type=str, default="training_data_expanded.csv", help="Output CSV path")
    parser.add_argument("--seed", type=int, default=42, help="Random seed")
    parser.add_argument("--quick", action="store_true", help="Quick mode: 3 days, 5 trains")
    args = parser.parse_args()

    if args.quick:
        args.days = 3
        args.trains = 5
        args.readings_per_hour = 10

    print(f"Generating {args.days} days of data for {args.trains} trains...")
    print(f"  Readings per hour: {args.readings_per_hour}")
    print(f"  Estimated rows: ~{args.days * 24 * args.readings_per_hour * args.trains:,}")

    rows = generate_historical_data(
        num_days=args.days,
        num_trains=args.trains,
        readings_per_hour=args.readings_per_hour,
        seed=args.seed,
    )

    # Write CSV
    output_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), args.output)
    with open(output_path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=FEATURE_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)

    print(f"\nGenerated {len(rows):,} rows -> {output_path}")

    # Print stats
    labels = {}
    failures = 0
    for r in rows:
        labels[r["scenario"]] = labels.get(r["scenario"], 0) + 1
        if r["is_failure_within_24h"]:
            failures += 1

    print(f"\nScenario distribution:")
    for scenario, count in sorted(labels.items()):
        print(f"  {scenario:25s}: {count:>8,} ({100*count/len(rows):.1f}%)")
    print(f"\nFailure-within-24h samples: {failures:,} ({100*failures/len(rows):.1f}%)")


if __name__ == "__main__":
    main()
