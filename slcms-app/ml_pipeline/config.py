"""Hyperparameters and configuration for ML pipeline."""

# Labels
LABELS = {
    0: "Normal",
    1: "Engine Overheating Risk",
    2: "Brake Failure Risk",
    3: "Vibration Anomaly",
}

# Feature columns for the model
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
]

# Training data generation
TOTAL_SAMPLES = 50000
SAMPLES_PER_CLASS = {
    0: 35000,  # Normal
    1: 5000,   # Overheating
    2: 5000,   # Brake failure
    3: 5000,   # Vibration anomaly
}

# Model hyperparameters
MODEL_PARAMS = {
    "n_estimators": 100,
    "max_depth": 15,
    "min_samples_split": 5,
    "class_weight": "balanced",
    "random_state": 42,
    "n_jobs": -1,
}

# Promotion thresholds
MIN_ACCURACY = 0.90
MIN_F1_PER_CLASS = 0.85

# Output paths
TRAINING_DATA_PATH = "training_data.csv"
MODEL_OUTPUT_DIR = "models"
