-- SLCMS Database Schema
-- PostgreSQL + TimescaleDB

CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(80) UNIQUE NOT NULL,
    password_hash VARCHAR(256) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Trains table
CREATE TABLE IF NOT EXISTS trains (
    pnr VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    current_location VARCHAR(100) NOT NULL,
    latitude DOUBLE PRECISION DEFAULT 22.5,
    longitude DOUBLE PRECISION DEFAULT 82.0,
    speed DOUBLE PRECISION DEFAULT 0.0,
    status VARCHAR(20) DEFAULT 'Running',
    route_index DOUBLE PRECISION DEFAULT 0.0,
    direction VARCHAR(10) DEFAULT 'forward',
    route_name VARCHAR(50)
);

-- Sensor readings (TimescaleDB hypertable)
CREATE TABLE IF NOT EXISTS locomotive_readings (
    id SERIAL,
    timestamp TIMESTAMPTZ NOT NULL,
    temperature DOUBLE PRECISION NOT NULL,
    vibration DOUBLE PRECISION NOT NULL,
    brake_pressure DOUBLE PRECISION NOT NULL,
    fuel_consumption DOUBLE PRECISION DEFAULT 0.0,
    speed DOUBLE PRECISION DEFAULT 0.0,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    train_pnr VARCHAR(50) REFERENCES trains(pnr),
    PRIMARY KEY (id, timestamp)
);

-- Convert to hypertable for time-series optimization
SELECT create_hypertable('locomotive_readings', 'timestamp', if_not_exists => TRUE);

-- Health predictions table
CREATE TABLE IF NOT EXISTS health_predictions (
    id SERIAL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    train_pnr VARCHAR(50) REFERENCES trains(pnr),
    prediction_class INTEGER NOT NULL,
    prediction_label VARCHAR(50) NOT NULL,
    confidence DOUBLE PRECISION NOT NULL,
    prob_normal DOUBLE PRECISION,
    prob_overheat DOUBLE PRECISION,
    prob_brake_fail DOUBLE PRECISION,
    prob_vibration DOUBLE PRECISION,
    model_version VARCHAR(20),
    PRIMARY KEY (id, timestamp)
);

SELECT create_hypertable('health_predictions', 'timestamp', if_not_exists => TRUE);

-- Alerts table
CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    train_pnr VARCHAR(50) REFERENCES trains(pnr),
    severity VARCHAR(20) NOT NULL,
    alert_type VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    confidence DOUBLE PRECISION,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_at TIMESTAMPTZ,
    acknowledged_by VARCHAR(80)
);

-- Thresholds (singleton config)
CREATE TABLE IF NOT EXISTS thresholds (
    id INTEGER PRIMARY KEY DEFAULT 1,
    temp_warning DOUBLE PRECISION DEFAULT 80.0,
    temp_critical DOUBLE PRECISION DEFAULT 90.0,
    vib_warning DOUBLE PRECISION DEFAULT 6.0,
    vib_critical DOUBLE PRECISION DEFAULT 8.0,
    pressure_warning DOUBLE PRECISION DEFAULT 4.0,
    pressure_critical DOUBLE PRECISION DEFAULT 3.0
);

-- ML model registry
CREATE TABLE IF NOT EXISTS ml_models (
    id SERIAL PRIMARY KEY,
    version VARCHAR(20) NOT NULL UNIQUE,
    accuracy DOUBLE PRECISION,
    f1_score DOUBLE PRECISION,
    training_samples INTEGER,
    trained_at TIMESTAMPTZ DEFAULT NOW(),
    file_path VARCHAR(255),
    is_active BOOLEAN DEFAULT FALSE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_readings_pnr ON locomotive_readings (train_pnr, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_predictions_pnr ON health_predictions (train_pnr, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_pnr ON alerts (train_pnr, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_active ON alerts (acknowledged, timestamp DESC);
