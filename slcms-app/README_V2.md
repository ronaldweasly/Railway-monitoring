# Predictive Locomotive Health Monitoring Platform (SLCMS v2)

A **software-only prototype** that demonstrates real-time locomotive health monitoring, ML-based failure prediction, and automated alerting — built with simulated data as a college-project-grade system structured like an industry platform.

## Architecture

```
┌─────────────┐     ┌──────────┐     ┌──────────┐     ┌─────────┐
│  Frontend    │────▶│ Gateway  │────▶│Predictor │────▶│ Alerter │
│  React+TS   │  WS │ FastAPI  │     │  ML/RF   │     │ Rules   │
│  :3000      │◀────│  :8000   │◀────│  :8002   │◀────│  :8003  │
└─────────────┘     └────┬─────┘     └──────────┘     └─────────┘
                         │                ▲                 ▲
                    ┌────┴─────┐     ┌────┴───────────────┘
                    │PostgreSQL│     │   Redis Streams
                    │TimescaleDB     │   (pub/sub bus)
                    │  :5432   │     │     :6379
                    └──────────┘     └────────────────┐
                                     ┌────────────────┤
                                     │  Simulator     │
                                     │  :8001         │
                                     └────────────────┘

Monitoring: Prometheus (:9090) + Grafana (:3001)
```

## Services

| Service | Port | Description |
|---------|------|-------------|
| **Frontend** | 3000 | React + TypeScript SPA with live map, health dashboard, alert center |
| **Gateway** | 8000 | Central API — auth, CRUD, WebSocket, Prometheus metrics |
| **Simulator** | 8001 | Generates realistic sensor data (4 scenarios) for 37 trains |
| **Predictor** | 8002 | ML inference (RandomForest) with rule-based fallback |
| **Alerter** | 8003 | Evaluates predictions → alerts with dedup & severity escalation |
| **PostgreSQL** | 5432 | TimescaleDB for time-series sensor readings |
| **Redis** | 6379 | Streams for real-time messaging between services |
| **Prometheus** | 9090 | Metrics collection from all FastAPI services |
| **Grafana** | 3001 | Monitoring dashboards (admin/admin) |

## Quick Start

### Windows
```bat
scripts\setup.bat
```

### Linux/Mac
```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

### Manual Start
```bash
# 1. Train the ML model (one-time)
pip install -r ml_pipeline/requirements.txt
python ml_pipeline/generate_training_data.py
python ml_pipeline/train_model.py

# 2. Start all services
docker compose up -d --build

# 3. Start frontend dev server
npm install
npm run dev
```

## ML Pipeline

The system uses a **Random Forest** classifier trained on 50,000 synthetic samples:

| Class | Label | Description |
|-------|-------|-------------|
| 0 | Normal | Healthy operation |
| 1 | Engine Overheating Risk | Temperature trends upward |
| 2 | Brake Failure Risk | Brake pressure declining |
| 3 | Vibration Anomaly | Irregular vibration spikes |

**Features extracted** (10 total):
- Raw: temperature, brake_pressure, vibration, fuel_consumption, speed
- Derived: temp_rolling_avg, temp_rate_of_change, vib_rolling_std, pressure_rolling_min, speed_normalized

Retrain manually: `python ml_pipeline/train_model.py`
Auto-retrain: GitHub Actions runs weekly (`.github/workflows/ml-retrain.yml`)

## Data Flow

1. **Simulator** generates sensor readings every 2 seconds for each train
2. Readings published to Redis Stream `sensor:readings`
3. **Predictor** consumes readings, extracts features, runs ML model
4. Predictions published to Redis Stream `health:predictions`
5. **Alerter** evaluates predictions against rules (severity, dedup)
6. Alerts published to Redis Stream `alerts:live`
7. **Gateway** WebSocket forwards alerts/locations to **Frontend** in real-time

## Project Structure

```
slcms-app/
├── gateway/          # API gateway (FastAPI)
├── simulator/        # Sensor data simulator
├── predictor/        # ML inference service
├── alerter/          # Alert rule engine
├── ml_pipeline/      # Model training pipeline
├── shared/           # Shared config & Redis helpers
├── database/         # PostgreSQL schema & seed data
├── monitoring/       # Prometheus + Grafana configs
├── frontend/         # Production Dockerfile + nginx
├── src/              # React frontend source
├── scripts/          # Setup scripts
├── .github/          # CI/CD workflows
├── docker-compose.yml
└── SLCMS_ARCHITECTURE_PLAN.md
```

## API Documentation

With services running, visit:
- Gateway: http://localhost:8000/docs
- Simulator: http://localhost:8001/docs
- Predictor: http://localhost:8002/docs
- Alerter: http://localhost:8003/docs

## Default Credentials

- **App login**: admin / admin123
- **Grafana**: admin / admin

## Tech Stack

- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.0 (async), asyncpg
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Chart.js, Leaflet
- **ML**: Scikit-learn (RandomForest), NumPy, Pandas, Joblib
- **Infra**: Docker Compose, PostgreSQL 16 + TimescaleDB, Redis 7
- **Monitoring**: Prometheus, Grafana
- **CI/CD**: GitHub Actions
