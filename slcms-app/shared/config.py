"""Shared configuration module for all SLCMS microservices."""

import os


def _resolve_default_model_path() -> str:
    """Resolve model path for both local development and container runtime."""
    env_path = os.getenv("MODEL_PATH")
    if env_path:
        return env_path

    repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    candidates = [
        os.path.join(repo_root, "predictor", "models", "model_latest.joblib"),
        os.path.join(repo_root, "models", "model_latest.joblib"),
        "/app/models/model_latest.joblib",
    ]

    for candidate in candidates:
        if os.path.exists(candidate):
            return candidate

    # Keep container-style fallback if none of the local candidates exist yet.
    return "/app/models/model_latest.joblib"


class Settings:
    # Database
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql+asyncpg://slcms:slcms@localhost:5432/slcms"
    )
    DATABASE_URL_SYNC: str = os.getenv(
        "DATABASE_URL_SYNC",
        "postgresql://slcms:slcms@localhost:5432/slcms"
    )

    # Redis
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379")

    # JWT
    JWT_SECRET: str = os.getenv("JWT_SECRET", "slcms-dev-secret-change-in-production")
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_MINUTES: int = int(os.getenv("JWT_EXPIRATION_MINUTES", "60"))

    # Services
    GATEWAY_PORT: int = int(os.getenv("GATEWAY_PORT", "8000"))
    SIMULATOR_PORT: int = int(os.getenv("SIMULATOR_PORT", "8001"))
    PREDICTOR_PORT: int = int(os.getenv("PREDICTOR_PORT", "8002"))
    ALERTER_PORT: int = int(os.getenv("ALERTER_PORT", "8003"))

    SIMULATOR_URL: str = os.getenv("SIMULATOR_URL", "http://localhost:8001")
    PREDICTOR_URL: str = os.getenv("PREDICTOR_URL", "http://localhost:8002")
    ALERTER_URL: str = os.getenv("ALERTER_URL", "http://localhost:8003")

    # Redis Stream names
    STREAM_SENSOR_READINGS: str = "sensor:readings"
    STREAM_HEALTH_PREDICTIONS: str = "health:predictions"
    STREAM_ALERTS_LIVE: str = "alerts:live"

    # ML Model
    MODEL_PATH: str = _resolve_default_model_path()

    # Advanced AI (NVIDIA Integrate)
    NVIDIA_INTEGRATE_BASE_URL: str = os.getenv("NVIDIA_INTEGRATE_BASE_URL", "https://integrate.api.nvidia.com/v1")
    NVIDIA_INTEGRATE_API_KEY: str = os.getenv("NVIDIA_INTEGRATE_API_KEY", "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")
    NVIDIA_INTEGRATE_MODEL: str = os.getenv("NVIDIA_INTEGRATE_MODEL", "openai/gpt-oss-120b")


settings = Settings()
