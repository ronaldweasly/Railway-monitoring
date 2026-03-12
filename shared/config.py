"""Shared configuration module for all SLCMS microservices."""

import os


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
    MODEL_PATH: str = os.getenv("MODEL_PATH", "/app/models/model_latest.joblib")

    # Advanced AI (NVIDIA Integrate)
    NVIDIA_INTEGRATE_BASE_URL: str = os.getenv("NVIDIA_INTEGRATE_BASE_URL", "https://integrate.api.nvidia.com/v1")
    NVIDIA_INTEGRATE_API_KEY: str = os.getenv("NVIDIA_INTEGRATE_API_KEY", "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")
    NVIDIA_INTEGRATE_MODEL: str = os.getenv("NVIDIA_INTEGRATE_MODEL", "openai/gpt-oss-120b")


settings = Settings()
