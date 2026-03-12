"""Pydantic schemas for request/response validation."""

from datetime import datetime
from pydantic import BaseModel, Field


# --- Auth ---
class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=80)
    password: str = Field(min_length=3, max_length=128)


class UserLogin(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserInfo(BaseModel):
    id: int
    username: str


# --- Train ---
class TrainOut(BaseModel):
    pnr: str
    name: str
    current_location: str
    latitude: float
    longitude: float
    speed: float
    status: str
    route_index: float
    direction: str
    route_name: str | None = None
    health_status: str = "Good"

    class Config:
        from_attributes = True


class TrainLocationOut(BaseModel):
    pnr: str
    name: str
    location: str
    latitude: float
    longitude: float
    speed: float
    status: str
    health_status: str
    route: list[list[float]]
    route_index: float
    direction: str


# --- Readings ---
class ReadingCreate(BaseModel):
    train_pnr: str
    temperature: float
    vibration: float
    brake_pressure: float
    fuel_consumption: float = 0.0
    speed: float = 0.0
    latitude: float | None = None
    longitude: float | None = None


class ReadingOut(BaseModel):
    id: int
    timestamp: datetime
    temperature: float
    vibration: float
    brake_pressure: float
    fuel_consumption: float
    speed: float
    latitude: float | None
    longitude: float | None
    train_pnr: str
    status: str = "Good"

    class Config:
        from_attributes = True


# --- Health Prediction ---
class PredictionOut(BaseModel):
    prediction_class: int
    prediction_label: str
    confidence: float
    probabilities: dict[str, float]
    timestamp: datetime | None = None
    model_version: str | None = None


class PredictionRequest(BaseModel):
    temperature: float
    brake_pressure: float
    vibration: float
    fuel_consumption: float = 11.0
    speed: float = 80.0


# --- Alerts ---
class AlertOut(BaseModel):
    id: int
    timestamp: datetime
    train_pnr: str
    severity: str
    alert_type: str
    message: str
    confidence: float | None
    acknowledged: bool

    class Config:
        from_attributes = True


class AlertAcknowledge(BaseModel):
    acknowledged_by: str


# --- Thresholds ---
class ThresholdOut(BaseModel):
    temp_warning: float
    temp_critical: float
    vib_warning: float
    vib_critical: float
    pressure_warning: float
    pressure_critical: float

    class Config:
        from_attributes = True


class ThresholdUpdate(BaseModel):
    temp_warning: float = Field(ge=0)
    temp_critical: float = Field(ge=0)
    vib_warning: float = Field(ge=0)
    vib_critical: float = Field(ge=0)
    pressure_warning: float = Field(ge=0)
    pressure_critical: float = Field(ge=0)


# --- Simulator ---
class SimulatorStatus(BaseModel):
    running: bool
    active_trains: int
    scenarios: dict[str, str] = {}


class ScenarioSet(BaseModel):
    train_pnr: str
    scenario: str = Field(pattern="^(normal|overheat|brake_fail|vibration_anomaly)$")


# --- Model Info ---
class ModelInfo(BaseModel):
    version: str
    accuracy: float | None
    f1_score: float | None
    training_samples: int | None
    trained_at: datetime | None
    is_active: bool
