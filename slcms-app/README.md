# SLCMS — Smart Locomotive Condition Monitoring System

A full-stack **predictive maintenance platform** for railway locomotive fleets.
Combines real-time sensor simulation, ML-driven failure prediction with explainability,
and a professional operations dashboard — all built on synthetic data.

![Python 3.12](https://img.shields.io/badge/Python-3.12-blue)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.5-F7931E)

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Frontend   React 19 + Vite + TailwindCSS + ECharts + Leaflet  │
│             13 pages — dark industrial operations theme         │
└───────────────────────────┬─────────────────────────────────────┘
                            │ /api/v2 proxy
┌───────────────────────────▼─────────────────────────────────────┐
│  Gateway    FastAPI :8000   JWT auth · REST · WebSocket         │
└──┬────────────┬─────────────┬────────────────┬──────────────────┘
   │            │             │                │
┌──▼───┐  ┌────▼────┐  ┌─────▼─────┐  ┌───────▼───────┐
│Simul.│  │Predictor│  │  Alerter  │  │  PostgreSQL   │
│:8001 │  │ :8002   │  │  :8003    │  │ + TimescaleDB │
│      │  │ RF+IF   │  │           │  │               │
└──┬───┘  └────┬────┘  └─────┬─────┘  └───────────────┘
   │           │              │
   └───────────┴──────────────┘
         Redis Streams
         sensor:readings · health:predictions · alerts:live
```

### Services

| Service       | Port | Description                                              |
|---------------|------|----------------------------------------------------------|
| **Gateway**   | 8000 | API gateway — JWT auth, REST proxy, WebSocket manager    |
| **Simulator** | 8001 | Generates realistic sensor telemetry with fault scenarios |
| **Predictor** | 8002 | ML inference — RandomForest + IsolationForest            |
| **Alerter**   | 8003 | Rule engine — threshold + trend alerts                   |
| **Frontend**  | 3000 | React SPA (Vite dev: 5173)                               |
| **Postgres**  | 5432 | TimescaleDB for time-series storage                      |
| **Redis**     | 6379 | Inter-service messaging via Streams                      |
| **Prometheus**| 9090 | Metrics scraping                                         |
| **Grafana**   | 3001 | Dashboards & visualization                               |

---

## Quick Start

### Prerequisites

- **Python 3.12+** with `pip`
- **Node.js 20+** with `npm`
- **Docker + Docker Compose** (for full stack)

### Option A: Full Stack (Docker)

```bash
# Clone and start everything
docker compose up -d --build

# Or use the Makefile
make up
```

Open http://localhost:3000 for the frontend.

### Option B: Local Development

```bash
# 1. Install frontend dependencies
npm install

# 2. Generate training data
python simulator/generate_historical.py --quick
# Full: python simulator/generate_historical.py --days 30 --trains 20

# 3. Train the ML model
python predictor/train.py --quick
# Full: python predictor/train.py --data training_data_expanded.csv

# 4. Start the frontend (dev server)
npm run dev
```

The frontend works standalone with synthetic client-side data.
Backend services (simulator, predictor, alerter) require Docker or manual startup.

---

## ML Pipeline

### Data Generation

```bash
python simulator/generate_historical.py --days 30 --trains 20 --output training_data_expanded.csv
```

Generates labeled time-series data with:
- **5 sensor channels**: temperature, brake_pressure, vibration, fuel_consumption, speed
- **13 engineered features**: rolling averages, rate of change, FFT energy, interaction terms
- **Labels**: `health_label` (0–3), `is_failure_within_24h`, `rul_hours`
- **Fault scenarios**: normal → degradation → critical transitions

### Training

```bash
python predictor/train.py --data training_data_expanded.csv
```

Trains two models:
1. **RandomForestClassifier** (200 trees, depth 12) — 4-class health prediction
2. **IsolationForest** — anomaly detection (contamination=0.05)

Outputs:
- `models/model_latest.joblib` — serialized model artifact
- `models/metrics_latest.json` — accuracy, F1 macro, AUC, class report

### Explainability

The predictor returns per-prediction explanations:
- `top_features_contributing` — ranked features by importance × z-score
- `component_health_scores` — per-component risk breakdown
- `failure_probability` — calibrated probability
- `is_anomaly` — IsolationForest flag

### Smoke Test

```bash
# Quick generate + train (< 30 seconds)
python simulator/generate_historical.py --quick
python predictor/train.py --quick
```

---

## Frontend

13 operational pages built with React 19, Vite, TailwindCSS 4, ECharts, and Leaflet:

| Page                  | Description                                        |
|-----------------------|----------------------------------------------------|
| Dashboard             | KPI cards, top-risk table, fault stream             |
| Fleet Monitor         | Full fleet table with status, telemetry, health     |
| Real-Time Telemetry   | Live sensor stream — all channels                   |
| Duplicate Sensors     | Triple-redundant sensor cross-validation            |
| Predictive Maintenance| ML-driven failure forecast queue                    |
| Fault Diagnostics     | Chronological fault event log                       |
| Alert Center          | Alert management and acknowledgment                 |
| Railway Network Map   | Leaflet map with live positions and routes          |
| Analytics             | Trend charts — temperature, vibration, pressure     |
| ML Model Monitor      | Model architecture, features, class definitions     |
| DevOps Pipeline       | Infrastructure metrics, CI/CD status                |
| Locomotive Detail     | Per-unit gauges, history, risk bars, explainability |
| Settings              | Thresholds and configuration                        |

---

## Testing

```bash
# All tests
make test

# Backend only
python -m pytest simulator/tests/ predictor/tests/ alerter/tests/ gateway/tests/ -v

# Frontend build check
npm run build
```

---

## Project Structure

```
slcms-app/
├── gateway/          # API gateway (FastAPI)
├── simulator/        # Sensor data generator
├── predictor/        # ML inference service
├── alerter/          # Alert rule engine
├── ml_pipeline/      # Training scripts (legacy)
├── shared/           # Common config, Redis client
├── database/         # SQL init + seed
├── src/              # React frontend
│   ├── pages/        # 13 page components
│   ├── context/      # FleetContext (data layer)
│   ├── services/     # operationsData.ts (synthetic data engine)
│   ├── charts/       # ECharts wrappers
│   ├── maps/         # Leaflet FleetMap
│   └── layouts/      # MainLayout with sidebar
├── models/           # Trained model artifacts
├── monitoring/       # Prometheus + Grafana configs
├── docker-compose.yml
├── Makefile
└── AUDIT_REPORT.md
```

---

## Makefile Targets

| Target              | Description                                  |
|---------------------|----------------------------------------------|
| `make up`           | Start all Docker services                    |
| `make down`         | Stop all services                            |
| `make train`        | Train ML model (full)                        |
| `make train-quick`  | Smoke-test training                          |
| `make generate-data`| Generate 30-day training dataset             |
| `make retrain`      | Full pipeline: generate + train              |
| `make test`         | Run all tests                                |
| `make lint`         | Lint Python with ruff                        |
| `make clean`        | Remove caches and build artifacts            |
| `make logs`         | Tail Docker logs                             |
| `make help`         | Show all targets                             |

---

## Presentation Guide

For a simple run guide and professor-facing explanation, see:

- [docs/RUN_AND_PRESENTATION_GUIDE.md](docs/RUN_AND_PRESENTATION_GUIDE.md)

---

## Acceptance Criteria

```bash
# 1. Docker stack boots cleanly
make up

# 2. Quick ML pipeline smoke test
python simulator/generate_historical.py --quick
python predictor/train.py --quick

# 3. Predictor health check
curl http://localhost:8002/health

# 4. Frontend builds without errors
npm run build
```

---

## License

Internal project — not for distribution.
