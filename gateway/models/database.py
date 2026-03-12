"""SQLAlchemy models and database session management."""

import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text,
)
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base, relationship

from shared.config import settings

engine = create_async_engine(settings.DATABASE_URL, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()


# --- Dependency ---
async def get_db() -> AsyncSession:
    async with async_session() as session:
        yield session


# --- Models ---
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(80), unique=True, nullable=False, index=True)
    password_hash = Column(String(256), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Train(Base):
    __tablename__ = "trains"
    pnr = Column(String(50), primary_key=True)
    name = Column(String(100), nullable=False)
    current_location = Column(String(100), nullable=False)
    latitude = Column(Float, default=22.5)
    longitude = Column(Float, default=82.0)
    speed = Column(Float, default=0.0)
    status = Column(String(20), default="Running")
    route_index = Column(Float, default=0.0)
    direction = Column(String(10), default="forward")
    route_name = Column(String(50))
    readings = relationship("LocomotiveReading", back_populates="train")


class LocomotiveReading(Base):
    __tablename__ = "locomotive_readings"
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, nullable=False, default=datetime.utcnow)
    temperature = Column(Float, nullable=False)
    vibration = Column(Float, nullable=False)
    brake_pressure = Column(Float, nullable=False)
    fuel_consumption = Column(Float, default=0.0)
    speed = Column(Float, default=0.0)
    latitude = Column(Float)
    longitude = Column(Float)
    train_pnr = Column(String(50), ForeignKey("trains.pnr"))
    train = relationship("Train", back_populates="readings")


class HealthPrediction(Base):
    __tablename__ = "health_predictions"
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, nullable=False, default=datetime.utcnow)
    train_pnr = Column(String(50), ForeignKey("trains.pnr"))
    prediction_class = Column(Integer, nullable=False)
    prediction_label = Column(String(50), nullable=False)
    confidence = Column(Float, nullable=False)
    prob_normal = Column(Float)
    prob_overheat = Column(Float)
    prob_brake_fail = Column(Float)
    prob_vibration = Column(Float)
    model_version = Column(String(20))


class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, nullable=False, default=datetime.utcnow)
    train_pnr = Column(String(50), ForeignKey("trains.pnr"))
    severity = Column(String(20), nullable=False)
    alert_type = Column(String(50), nullable=False)
    message = Column(Text, nullable=False)
    confidence = Column(Float)
    acknowledged = Column(Boolean, default=False)
    acknowledged_at = Column(DateTime)
    acknowledged_by = Column(String(80))


class Threshold(Base):
    __tablename__ = "thresholds"
    id = Column(Integer, primary_key=True, default=1)
    temp_warning = Column(Float, default=80.0)
    temp_critical = Column(Float, default=90.0)
    vib_warning = Column(Float, default=6.0)
    vib_critical = Column(Float, default=8.0)
    pressure_warning = Column(Float, default=4.0)
    pressure_critical = Column(Float, default=3.0)


class MLModel(Base):
    __tablename__ = "ml_models"
    id = Column(Integer, primary_key=True, autoincrement=True)
    version = Column(String(20), unique=True, nullable=False)
    accuracy = Column(Float)
    f1_score = Column(Float)
    training_samples = Column(Integer)
    trained_at = Column(DateTime, default=datetime.utcnow)
    file_path = Column(String(255))
    is_active = Column(Boolean, default=False)


# --- Helpers ---
async def create_default_user():
    """Create default admin user and thresholds if they don't exist."""
    from passlib.hash import bcrypt

    async with async_session() as session:
        from sqlalchemy import select
        result = await session.execute(select(User).where(User.username == "admin"))
        if not result.scalar_one_or_none():
            admin = User(
                username="admin",
                password_hash=bcrypt.hash("admin"),
            )
            session.add(admin)

        result = await session.execute(select(Threshold).where(Threshold.id == 1))
        if not result.scalar_one_or_none():
            session.add(Threshold(id=1))

        await session.commit()
