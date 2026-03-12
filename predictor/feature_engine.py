"""Feature extraction from raw sensor readings for ML inference."""

import numpy as np
from collections import deque


# Canonical feature column order — must match training
FEATURE_COLUMNS = [
    "temperature",
    "brake_pressure",
    "vibration",
    "fuel_consumption",
    "speed",
    "temp_rolling_avg",
    "temp_rate_of_change",
    "vib_rolling_std",
    "pressure_rolling_min",
    "speed_normalized",
    "vib_fft_energy",
    "temp_vib_interaction",
    "brake_margin",
]


class FeatureEngine:
    """Maintains rolling window state and extracts features per train.

    Handles cold starts gracefully — returns sensible defaults when
    the rolling buffer hasn't filled yet.
    """

    def __init__(self, window_size: int = 30):
        self.window_size = window_size
        self.buffers: dict[str, dict[str, deque]] = {}

    def _get_buffer(self, train_pnr: str) -> dict[str, deque]:
        if train_pnr not in self.buffers:
            self.buffers[train_pnr] = {
                "temperature": deque(maxlen=self.window_size),
                "vibration": deque(maxlen=self.window_size),
                "brake_pressure": deque(maxlen=self.window_size),
            }
        return self.buffers[train_pnr]

    def extract_features(self, reading: dict) -> dict:
        """Extract feature vector from a raw sensor reading.

        Returns a dict with the features expected by the model.
        """
        pnr = reading.get("train_pnr", "unknown")
        buf = self._get_buffer(pnr)

        temp = float(reading.get("temperature", 72))
        pressure = float(reading.get("brake_pressure", 7.0))
        vibration = float(reading.get("vibration", 3.5))
        fuel = float(reading.get("fuel_consumption", 11.0))
        speed = float(reading.get("speed", 80.0))

        # Update rolling buffers
        buf["temperature"].append(temp)
        buf["vibration"].append(vibration)
        buf["brake_pressure"].append(pressure)

        temps = np.array(buf["temperature"])
        vibs = np.array(buf["vibration"])
        pressures = np.array(buf["brake_pressure"])

        # Rolling statistics (vectorized)
        temp_avg = float(np.mean(temps))
        vib_std = float(np.std(vibs, ddof=1)) if len(vibs) > 1 else 0.0
        pressure_min = float(np.min(pressures))

        # Temperature rate of change (linear regression slope)
        if len(temps) >= 3:
            x = np.arange(len(temps), dtype=np.float64)
            coeffs = np.polyfit(x, temps, 1)
            temp_rate = float(coeffs[0] * 30)  # scale to per-minute
        else:
            temp_rate = 0.0

        # FFT energy for vibration (short-time spectral energy)
        if len(vibs) >= 4:
            fft_vals = np.fft.rfft(vibs - np.mean(vibs))
            vib_fft_energy = float(np.sum(np.abs(fft_vals) ** 2) / len(vibs))
        else:
            vib_fft_energy = 0.0

        # Interaction features
        temp_vib_interaction = temp * vibration / 100.0  # cross-sensor signal
        brake_margin = max(0.0, pressure - 3.0)  # margin above critical threshold

        speed_norm = min(1.0, max(0.0, speed / 160.0))

        return {
            "temperature": round(temp, 1),
            "brake_pressure": round(pressure, 2),
            "vibration": round(vibration, 2),
            "fuel_consumption": round(fuel, 1),
            "speed": round(speed, 1),
            "temp_rolling_avg": round(temp_avg, 1),
            "temp_rate_of_change": round(temp_rate, 2),
            "vib_rolling_std": round(vib_std, 2),
            "pressure_rolling_min": round(pressure_min, 2),
            "speed_normalized": round(speed_norm, 3),
            "vib_fft_energy": round(vib_fft_energy, 4),
            "temp_vib_interaction": round(temp_vib_interaction, 3),
            "brake_margin": round(brake_margin, 2),
        }

    @staticmethod
    def feature_columns() -> list[str]:
        """Return the canonical feature column order."""
        return list(FEATURE_COLUMNS)

    def extract_batch(self, readings: list[dict]) -> list[dict]:
        """Extract features from a batch of readings (same train)."""
        return [self.extract_features(r) for r in readings]
