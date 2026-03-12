# SLCMS — Predictive Locomotive Health Monitoring Platform

## Complete System Architecture & Development Plan

> **Version:** 2.0 — Evolved from existing SLCMS demo app  
> **Target:** College-level project, industry-grade structure  
> **Constraint:** Software-only, simulated/dummy data, no real hardware

---

## TABLE OF CONTENTS

1. [Executive Summary](#1-executive-summary)
2. [System Architecture](#2-system-architecture)
3. [Project Folder Structure](#3-project-folder-structure)
4. [Microservices Breakdown](#4-microservices-breakdown)
5. [Data Flow Explanation](#5-data-flow-explanation)
6. [Dummy Data Generation Design](#6-dummy-data-generation-design)
7. [ML Model Pipeline Design](#7-ml-model-pipeline-design)
8. [DevOps CI/CD Pipeline](#8-devops-cicd-pipeline)
9. [API Endpoints Design](#9-api-endpoints-design)
10. [Dashboard Features](#10-dashboard-features)
11. [Step-by-Step Development Roadmap](#11-step-by-step-development-roadmap)

---

## 1. EXECUTIVE SUMMARY

### Problem
Railway locomotives experience unexpected mechanical failures (overheating engines, faulty brakes, excessive wheel vibration) causing delays, increased repair costs, and safety hazards. Current maintenance is reactive with no real-time monitoring, predictive diagnostics, or automated alerts.

### Solution
**SLCMS (Smart Locomotive Condition Monitoring System)** — a predictive locomotive health monitoring platform that:
- Ingests simulated sensor data streams in real time
- Detects anomalies and predicts failures using ML
- Alerts operators via a real-time dashboard
- Stores historical data for trend analysis
- Auto-retrains and deploys ML models via CI/CD

### What Already Exists (Current State)
The existing demo app provides:
- Flask backend with SQLite, user auth, train CRUD, sensor readings
- React + TypeScript frontend with live map (Leaflet), health dashboard (Chart.js), train list
- 45+ dummy trains on 8 predefined Indian railway routes
- Basic health evaluation (threshold-based: Good/Warning/Critical)
- Simulated train movement and sensor reading generation

### What This Plan Adds (Target State)
| Capability | Current | Target |
|---|---|---|
| Data Simulation | Basic random generation | Realistic multi-sensor streaming with failure scenarios |
| Health Evaluation | Static threshold rules | ML-based predictive classification |
| Message Queue | None (synchronous) | Redis Streams (lightweight Kafka alternative) |
| Database | SQLite | PostgreSQL + TimescaleDB extension |
| Alerts | Visual-only (color codes) | WebSocket push + alert history log |
| ML Pipeline | None | Scikit-learn model with auto-retrain |
| DevOps | None | Docker Compose + GitHub Actions CI/CD |
| Monitoring | None | Prometheus + Grafana |
| Backend | Flask (monolith) | FastAPI microservices |
| API | REST only | REST + WebSocket for real-time |

---

## 2. SYSTEM ARCHITECTURE

### 2.1 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              SLCMS PLATFORM                                 │
│                                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐                   │
│  │   FRONTEND   │    │  API GATEWAY │    │  MONITORING   │                  │
│  │   React +    │◄──►│   FastAPI    │    │  Prometheus + │                  │
│  │   TypeScript │    │   Gateway    │    │  Grafana      │                  │
│  │   (Vite)     │    │   :8000      │    │  :9090/:3001  │                  │
│  └──────────────┘    └──────┬───────┘    └──────────────┘                   │
│         ▲                   │                                               │
│         │ WebSocket         │ REST / Internal                               │
│         │                   ▼                                               │
│  ┌──────┴───────────────────────────────────────────────┐                   │
│  │                  MICROSERVICES LAYER                   │                  │
│  │                                                       │                  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  │                  │
│  │  │  SENSOR     │  │  HEALTH     │  │  ALERT       │  │                  │
│  │  │  SIMULATOR  │  │  PREDICTOR  │  │  SERVICE     │  │                  │
│  │  │  Service    │  │  Service    │  │              │  │                  │
│  │  │  :8001      │  │  :8002      │  │  :8003       │  │                  │
│  │  └──────┬──────┘  └──────┬──────┘  └──────┬───────┘  │                  │
│  │         │                │                │           │                  │
│  └─────────┼────────────────┼────────────────┼───────────┘                  │
│            │                │                │                              │
│            ▼                ▼                ▼                              │
│  ┌──────────────────────────────────────────────────────┐                   │
│  │                    DATA LAYER                         │                  │
│  │                                                       │                  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  │                  │
│  │  │   Redis     │  │ PostgreSQL  │  │  ML Model    │  │                  │
│  │  │   Streams   │  │ TimescaleDB │  │  Storage     │  │                  │
│  │  │   (Queue)   │  │  (DB)       │  │  (File/Vol)  │  │                  │
│  │  │   :6379     │  │  :5432      │  │              │  │                  │
│  │  └─────────────┘  └─────────────┘  └──────────────┘  │                  │
│  └──────────────────────────────────────────────────────┘                   │
│                                                                             │
│  ┌──────────────────────────────────────────────────────┐                   │
│  │                  ML PIPELINE (Offline)                 │                  │
│  │                                                       │                  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  │                  │
│  │  │  Training   │  │  Model      │  │  Model       │  │                  │
│  │  │  Data       │──►  Training   │──►  Registry    │  │                  │
│  │  │  (CSV/DB)   │  │  Script     │  │  (Versioned) │  │                  │
│  │  └─────────────┘  └─────────────┘  └──────────────┘  │                  │
│  └──────────────────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Data Pipeline Diagram

```
Sensor Simulator ──► Redis Streams ──► Health Predictor ──► PostgreSQL
       │                                     │                    │
       │                                     ▼                    │
       │                              ML Model (predict)          │
       │                                     │                    │
       │                                     ▼                    │
       │                              Alert Service ──► WebSocket ──► Dashboard
       │                                                          │
       └──────────────────────────────────────────────────────────┘
                          (readings also stored directly)
```

### 2.3 ML Pipeline Diagram

```
┌────────────┐    ┌────────────┐    ┌─────────────┐    ┌──────────────┐
│ Historical  │    │  Feature   │    │   Train     │    │   Evaluate   │
│ Sensor Data │──► │ Engineering│──► │   Model     │──► │   Metrics    │
│ (PostgreSQL)│    │            │    │(Scikit-learn)│    │ (Accuracy,   │
└────────────┘    └────────────┘    └─────────────┘    │  F1, etc.)   │
                                          │             └──────┬───────┘
                                          ▼                    │
                                   ┌─────────────┐            │
                                   │  Save Model │◄───────────┘
                                   │  (joblib)   │   (if metrics pass)
                                   └──────┬──────┘
                                          │
                                          ▼
                                   ┌─────────────┐
                                   │  Deploy to   │
                                   │  Predictor   │
                                   │  Service     │
                                   └─────────────┘
```

### 2.4 DevOps Pipeline Diagram

```
┌──────────┐   ┌───────────┐   ┌───────────┐   ┌──────────┐   ┌────────────┐
│  GitHub  │──►│  GitHub   │──►│   Build   │──►│  Test &  │──►│   Deploy   │
│  Push    │   │  Actions  │   │  Docker   │   │  Validate│   │   Compose  │
│          │   │  Trigger  │   │  Images   │   │          │   │   (local)  │
└──────────┘   └───────────┘   └───────────┘   └──────────┘   └────────────┘
                                                     │
                                                     ▼
                                              ┌──────────────┐
                                              │  ML Retrain  │
                                              │  (scheduled/ │
                                              │   on-demand) │
                                              └──────────────┘
```

---

## 3. PROJECT FOLDER STRUCTURE

```
slcms-app/
│
├── docker-compose.yml              # Orchestrates all services
├── docker-compose.dev.yml          # Development overrides
├── .github/
│   └── workflows/
│       ├── ci.yml                  # Build + test on every push
│       ├── deploy.yml              # Deploy pipeline
│       └── ml-retrain.yml          # Scheduled ML model retrain
│
├── gateway/                        # API Gateway Service
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py                     # FastAPI app, routes, WebSocket
│   ├── routers/
│   │   ├── trains.py               # Train CRUD endpoints
│   │   ├── readings.py             # Sensor data endpoints
│   │   ├── alerts.py               # Alert endpoints
│   │   ├── health.py               # Health prediction endpoints
│   │   └── auth.py                 # Authentication endpoints
│   ├── models/
│   │   ├── database.py             # SQLAlchemy models + DB session
│   │   └── schemas.py              # Pydantic request/response schemas
│   ├── middleware/
│   │   └── auth.py                 # JWT auth middleware
│   ├── websocket/
│   │   └── manager.py              # WebSocket connection manager
│   └── tests/
│       ├── test_trains.py
│       ├── test_readings.py
│       └── test_alerts.py
│
├── simulator/                      # Sensor Simulator Service
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py                     # FastAPI app for simulator control
│   ├── generator.py                # Core data generation logic
│   ├── scenarios.py                # Failure scenario definitions
│   ├── routes.py                   # Indian railway route data
│   └── tests/
│       └── test_generator.py
│
├── predictor/                      # Health Predictor Service (ML Inference)
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py                     # FastAPI app, prediction endpoints
│   ├── model_loader.py             # Load ML model from disk
│   ├── feature_engine.py           # Feature extraction from raw readings
│   └── tests/
│       └── test_predictions.py
│
├── alerter/                        # Alert Service
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py                     # FastAPI app, alert processing
│   ├── rules.py                    # Alert rules engine
│   └── tests/
│       └── test_alerts.py
│
├── ml_pipeline/                    # ML Training Pipeline (Offline)
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── train_model.py              # Training script
│   ├── generate_training_data.py   # Generate labeled dataset
│   ├── evaluate.py                 # Model evaluation + metrics
│   ├── config.py                   # Hyperparameters, thresholds
│   └── models/                     # Saved model files (versioned)
│       └── model_v1.joblib
│
├── frontend/                       # React Dashboard (Existing + Enhanced)
│   ├── Dockerfile
│   ├── nginx.conf                  # Production static serving
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── index.html
│   ├── public/
│   └── src/
│       ├── App.tsx
│       ├── index.tsx
│       ├── index.css
│       ├── types.ts
│       ├── constants.ts
│       ├── routes.ts
│       ├── api/
│       │   ├── client.ts           # Axios/fetch wrapper
│       │   └── endpoints.ts        # API endpoint definitions
│       ├── hooks/
│       │   ├── useWebSocket.ts     # WebSocket hook for real-time data
│       │   └── useAlerts.ts        # Alert subscription hook
│       ├── components/
│       │   ├── MapComponent.tsx     # (existing) Live train map
│       │   ├── LocoList.tsx         # (existing) Train sidebar
│       │   ├── LocoDetails.tsx      # (existing) Train detail card
│       │   ├── TrainHealthDashboard.tsx  # (existing) Health charts
│       │   ├── AlertPanel.tsx       # NEW: Real-time alert feed
│       │   ├── PredictionBadge.tsx  # NEW: ML prediction display
│       │   ├── SystemStatus.tsx     # NEW: Service health overview
│       │   └── AlertHistory.tsx     # NEW: Historical alert table
│       └── pages/
│           ├── DashboardPage.tsx
│           ├── MapPage.tsx
│           ├── AlertsPage.tsx
│           └── SettingsPage.tsx
│
├── monitoring/                     # Prometheus + Grafana Config
│   ├── prometheus/
│   │   └── prometheus.yml          # Scrape targets config
│   └── grafana/
│       ├── provisioning/
│       │   ├── datasources/
│       │   │   └── prometheus.yml
│       │   └── dashboards/
│       │       └── slcms.json      # Pre-built Grafana dashboard
│       └── grafana.ini
│
├── database/                       # Database Initialization
│   ├── init.sql                    # Schema creation (trains, readings, alerts, etc.)
│   └── seed.sql                    # Initial dummy data
│
├── shared/                         # Shared Utilities (mounted as volume)
│   ├── config.py                   # Common configuration (env vars)
│   └── redis_client.py             # Redis Streams helper functions
│
├── docs/                           # Documentation
│   ├── architecture.md
│   ├── api-reference.md
│   └── deployment-guide.md
│
└── scripts/                        # Utility Scripts
    ├── setup.sh                    # One-command project setup
    ├── retrain-model.sh            # Trigger ML retrain
    └── generate-seed-data.py       # Generate seed CSVs
```

---

## 4. MICROSERVICES BREAKDOWN

### 4.1 Service Registry

| # | Service | Port | Responsibility | Technology |
|---|---------|------|----------------|------------|
| 1 | **API Gateway** | 8000 | Route requests, auth, WebSocket hub | FastAPI + Uvicorn |
| 2 | **Sensor Simulator** | 8001 | Generate fake sensor streams | FastAPI + asyncio |
| 3 | **Health Predictor** | 8002 | ML inference, classify health state | FastAPI + Scikit-learn |
| 4 | **Alert Service** | 8003 | Process predictions → alerts | FastAPI |
| 5 | **Frontend** | 3000 | React SPA (dev: Vite, prod: Nginx) | React + TypeScript |
| 6 | **PostgreSQL** | 5432 | Persistent storage | PostgreSQL 16 + TimescaleDB |
| 7 | **Redis** | 6379 | Message queue (Streams) | Redis 7 |
| 8 | **Prometheus** | 9090 | Metrics collection | Prometheus |
| 9 | **Grafana** | 3001 | Metrics visualization | Grafana |

### 4.2 Service Details

#### Service 1: API Gateway (`gateway/`)
**Purpose:** Single entry point for all client requests. Handles authentication, request routing, and WebSocket connections.

**Key Responsibilities:**
- JWT-based authentication (login, register, token refresh)
- Proxy REST requests to internal microservices
- Manage WebSocket connections for real-time dashboard updates
- Aggregate data from multiple services for composite API responses
- Expose `/metrics` endpoint for Prometheus

**Internal Communication:**
- Calls Simulator, Predictor, and Alert services via HTTP
- Subscribes to Redis Streams for real-time events → pushes to WebSocket clients

---

#### Service 2: Sensor Simulator (`simulator/`)
**Purpose:** Generates realistic fake locomotive sensor data at configurable intervals.

**Key Responsibilities:**
- Generate readings every 2-5 seconds per active train
- Simulate 6 sensor channels: temperature, brake_pressure, vibration, fuel_consumption, speed, gps (lat/lng)
- Run failure scenarios (overheating ramp, sudden brake drop, vibration spike)
- Publish readings to Redis Stream `sensor:readings`
- Also write directly to PostgreSQL for persistence

**Failure Scenarios Implemented:**
| Scenario | Behavior |
|----------|----------|
| Normal Operation | All values within safe ranges with minor noise |
| Engine Overheating | Temperature gradually rises from 70°C to 120°C over 2 minutes |
| Brake Failure | Brake pressure drops from 7 bar to 2 bar over 30 seconds |
| Wheel Vibration Anomaly | Vibration spikes from 3 mm/s to 12 mm/s intermittently |
| Combined Failure | Multiple sensors degrade simultaneously |

---

#### Service 3: Health Predictor (`predictor/`)
**Purpose:** Runs ML model inference on incoming sensor data to classify locomotive health.

**Key Responsibilities:**
- Subscribe to Redis Stream `sensor:readings`
- Extract features from raw sensor readings (rolling averages, rate of change, etc.)
- Run prediction using loaded Scikit-learn model
- Publish predictions to Redis Stream `health:predictions`
- Expose REST endpoint for on-demand prediction
- Hot-reload model when a new version is detected

**Classification Output:**
```
Class 0: Normal Operation
Class 1: Engine Overheating Risk
Class 2: Brake Failure Risk
Class 3: Wheel Vibration Anomaly
```

Each prediction includes a confidence score (0.0–1.0).

---

#### Service 4: Alert Service (`alerter/`)
**Purpose:** Consumes health predictions and generates actionable alerts.

**Key Responsibilities:**
- Subscribe to Redis Stream `health:predictions`
- Apply alert rules (e.g., "if confidence > 0.7 and class != Normal → alert")
- Deduplicate alerts (don't spam for the same ongoing issue)
- Write alerts to PostgreSQL `alerts` table
- Publish high-priority alerts to Redis Stream `alerts:live`
- Expose REST endpoints for alert history, acknowledgment

**Alert Severity Levels:**
| Level | Condition | Action |
|-------|-----------|--------|
| INFO | Prediction confidence 0.5–0.7 | Log only |
| WARNING | Prediction confidence 0.7–0.85 | Dashboard notification |
| CRITICAL | Prediction confidence > 0.85 | Dashboard + persistent alert |

---

### 4.3 Inter-Service Communication

```
Redis Streams (Pub/Sub Pattern):

  Stream: "sensor:readings"
    Producer: Simulator
    Consumers: Predictor, Gateway (for live dashboard)

  Stream: "health:predictions"
    Producer: Predictor
    Consumers: Alert Service, Gateway

  Stream: "alerts:live"
    Producer: Alert Service
    Consumers: Gateway (→ WebSocket → Frontend)
```

**Why Redis Streams instead of Kafka/RabbitMQ:**
- Zero additional infrastructure (Redis is already useful for caching)
- Consumer groups for reliable delivery
- Persistence built-in
- Perfect for college-project scale
- Same conceptual model as Kafka (append-only log, consumer offsets)

---

## 5. DATA FLOW EXPLANATION

### 5.1 Real-Time Data Flow (Happy Path)

```
Step 1: Simulator generates a sensor reading for Train PNR "12345"
        {
          "train_pnr": "12345",
          "timestamp": "2026-03-11T10:30:00Z",
          "temperature": 92.5,
          "brake_pressure": 6.8,
          "vibration": 4.2,
          "fuel_consumption": 12.3,
          "speed": 85.0,
          "latitude": 19.076,
          "longitude": 72.877
        }

Step 2: Simulator publishes to Redis Stream "sensor:readings"
        Simulator also persists to PostgreSQL (locomotive_readings table)

Step 3: Predictor consumes from "sensor:readings"
        Extracts features:
          - temp_rolling_avg_5m: 88.3
          - temp_rate_of_change: +2.1°C/min
          - vibration_std_5m: 0.8
          - brake_pressure_min_5m: 6.5
          - speed_normalized: 0.71

Step 4: Predictor runs model.predict(features)
        Output: { class: 1, label: "Engine Overheating Risk", confidence: 0.82 }

Step 5: Predictor publishes to Redis Stream "health:predictions"

Step 6: Alert Service consumes prediction
        Confidence 0.82 > 0.7 threshold → generates WARNING alert
        Stores alert in PostgreSQL, publishes to "alerts:live"

Step 7: Gateway receives from "alerts:live" via Redis subscription
        Pushes alert to connected WebSocket clients

Step 8: Frontend receives WebSocket message
        Shows toast notification: "⚠️ Train 12345: Engine Overheating Risk (82%)"
        Updates map marker to orange/warning state
        Updates health dashboard if that train is selected
```

### 5.2 Historical Data Flow

```
User opens dashboard for Train "12345" for date "2026-03-10"
  → Frontend calls GET /api/readings?pnr=12345&date=2026-03-10
  → Gateway queries PostgreSQL for historical readings
  → Returns time-series data
  → Frontend renders Chart.js line charts for temperature, vibration, pressure
```

### 5.3 ML Training Data Flow (Offline)

```
Step 1: generate_training_data.py creates labeled CSV from:
        - Simulated normal operation data (label: 0)
        - Simulated failure scenarios (labels: 1, 2, 3)
        - Total: ~50,000 rows

Step 2: train_model.py reads CSV, trains RandomForest classifier
        - 80/20 train/test split
        - Feature engineering (rolling stats, rates of change)
        - Saves model as models/model_v{N}.joblib

Step 3: evaluate.py runs model on test set
        - Computes accuracy, precision, recall, F1 per class
        - If metrics meet threshold → model is "promoted"

Step 4: Promoted model file is mounted to predictor container
        - Predictor detects new model file → hot-reloads
```

---

## 6. DUMMY DATA GENERATION DESIGN

### 6.1 Sensor Specifications

| Sensor | Unit | Normal Range | Warning Range | Critical Range |
|--------|------|-------------|---------------|----------------|
| Engine Temperature | °C | 60–80 | 80–95 | >95 |
| Brake Pressure | bar | 6.0–8.0 | 4.0–6.0 | <4.0 |
| Wheel Vibration | mm/s | 1.0–5.0 | 5.0–8.0 | >8.0 |
| Fuel Consumption | L/hr | 8.0–15.0 | 15.0–20.0 | >20.0 |
| Speed | km/h | 0–130 | 130–160 | >160 |
| GPS Latitude | ° | Indian railway coordinates | — | — |
| GPS Longitude | ° | Indian railway coordinates | — | — |

### 6.2 Data Generation Algorithm

```python
# Pseudocode for generator.py

class SensorGenerator:
    def __init__(self, train_pnr, scenario="normal"):
        self.train_pnr = train_pnr
        self.scenario = scenario
        self.tick = 0  # time step counter
        self.base_temp = random.uniform(65, 75)
        self.base_pressure = random.uniform(6.5, 7.5)
        self.base_vibration = random.uniform(2.0, 4.0)

    def generate_reading(self) -> dict:
        self.tick += 1
        noise = lambda scale: random.gauss(0, scale)

        if self.scenario == "normal":
            temp = self.base_temp + noise(2.0)
            pressure = self.base_pressure + noise(0.3)
            vibration = self.base_vibration + noise(0.5)

        elif self.scenario == "overheat":
            # Temperature ramps up over ~60 ticks (2 minutes @ 2s intervals)
            ramp = min(self.tick * 0.8, 50)  # Max +50°C
            temp = self.base_temp + ramp + noise(1.5)
            pressure = self.base_pressure + noise(0.3)
            vibration = self.base_vibration + noise(0.5) + (ramp * 0.05)

        elif self.scenario == "brake_fail":
            # Pressure drops over ~30 ticks
            drop = min(self.tick * 0.15, 5.0)  # Max -5 bar
            temp = self.base_temp + noise(2.0)
            pressure = max(self.base_pressure - drop + noise(0.2), 1.0)
            vibration = self.base_vibration + noise(0.5)

        elif self.scenario == "vibration_anomaly":
            # Intermittent spikes
            spike = random.choice([0, 0, 0, 6.0, 8.0])  # 40% chance of spike
            temp = self.base_temp + noise(2.0)
            pressure = self.base_pressure + noise(0.3)
            vibration = self.base_vibration + spike + noise(0.5)

        return {
            "train_pnr": self.train_pnr,
            "timestamp": datetime.utcnow().isoformat(),
            "temperature": round(temp, 1),
            "brake_pressure": round(pressure, 2),
            "vibration": round(vibration, 2),
            "fuel_consumption": round(random.uniform(9, 14) + noise(1.0), 1),
            "speed": round(random.uniform(60, 120) + noise(5.0), 1),
            "latitude": self._interpolate_lat(),
            "longitude": self._interpolate_lng(),
        }
```

### 6.3 Scenario Scheduling

The simulator randomly assigns scenarios to trains:

```
- 70% of active trains: Normal operation
- 10% of active trains: Engine overheating (gradual)
- 10% of active trains: Brake failure (gradual)
- 10% of active trains: Vibration anomaly (intermittent)
```

Scenarios rotate every 5–10 minutes to create varied training data.

### 6.4 Training Data Generation (Offline)

For ML training, `generate_training_data.py` creates a labeled CSV:

```csv
temperature,brake_pressure,vibration,fuel_consumption,speed,temp_rolling_avg,temp_rate,vib_std,pressure_min,label
72.3,7.1,3.2,11.5,95.0,71.8,0.1,0.5,6.9,0
98.5,6.8,4.1,13.2,88.0,91.2,2.3,0.6,6.5,1
71.0,2.8,3.5,12.1,92.0,70.5,-0.1,0.4,2.8,2
73.1,7.0,11.5,11.8,90.0,72.8,0.2,3.8,6.8,3
```

Labels: `0=Normal, 1=Overheating, 2=BrakeFailure, 3=VibrationAnomaly`

Target: **50,000 rows** (35K normal, 5K each failure type).

---

## 7. ML MODEL PIPELINE DESIGN

### 7.1 Model Architecture

**Algorithm:** Random Forest Classifier (Scikit-learn)  
**Why:** Interpretable, fast to train, handles tabular data well, no GPU needed, excellent for a college project.

**Alternative for Advanced Version:** Gradient Boosting (XGBoost) or a simple LSTM for time-series awareness.

### 7.2 Feature Engineering

| # | Feature | Description | Computation |
|---|---------|-------------|-------------|
| 1 | `temperature` | Raw temperature reading | Direct |
| 2 | `brake_pressure` | Raw brake pressure | Direct |
| 3 | `vibration` | Raw vibration level | Direct |
| 4 | `fuel_consumption` | Raw fuel consumption | Direct |
| 5 | `speed` | Raw speed | Direct |
| 6 | `temp_rolling_avg_5m` | 5-minute rolling average of temperature | Mean of last 150 readings (at 2s intervals) |
| 7 | `temp_rate_of_change` | Rate of temperature change (°C/min) | Linear regression slope on last 30 readings |
| 8 | `vib_rolling_std_5m` | 5-minute rolling std of vibration | Std of last 150 readings |
| 9 | `pressure_rolling_min_5m` | 5-minute rolling min of pressure | Min of last 150 readings |
| 10 | `speed_normalized` | Speed as fraction of max (160 km/h) | speed / 160 |

### 7.3 Training Script Design

```python
# ml_pipeline/train_model.py (pseudocode)

def train():
    # 1. Load data
    df = pd.read_csv("training_data.csv")

    # 2. Split
    X = df.drop("label", axis=1)
    y = df["label"]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y)

    # 3. Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # 4. Train model
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=15,
        min_samples_split=5,
        class_weight="balanced",  # Handle class imbalance
        random_state=42,
    )
    model.fit(X_train_scaled, y_train)

    # 5. Evaluate
    y_pred = model.predict(X_test_scaled)
    report = classification_report(y_test, y_pred, output_dict=True)
    accuracy = report["accuracy"]

    # 6. Save if good enough
    if accuracy >= 0.90:
        version = get_next_version()
        joblib.dump({"model": model, "scaler": scaler}, f"models/model_v{version}.joblib")
        save_metrics(report, version)
        print(f"Model v{version} saved with accuracy {accuracy:.3f}")
    else:
        print(f"Model below threshold: {accuracy:.3f} < 0.90")
```

### 7.4 Inference Flow (In Predictor Service)

```python
# predictor/main.py (pseudocode)

class PredictionService:
    LABELS = {0: "Normal", 1: "Engine Overheating Risk",
              2: "Brake Failure Risk", 3: "Vibration Anomaly"}

    def __init__(self):
        self.artifact = joblib.load("models/model_latest.joblib")
        self.model = self.artifact["model"]
        self.scaler = self.artifact["scaler"]

    def predict(self, features: dict) -> dict:
        X = self.scaler.transform([list(features.values())])
        prediction = self.model.predict(X)[0]
        probabilities = self.model.predict_proba(X)[0]
        confidence = float(probabilities[prediction])

        return {
            "class": int(prediction),
            "label": self.LABELS[prediction],
            "confidence": round(confidence, 3),
            "probabilities": {
                self.LABELS[i]: round(float(p), 3)
                for i, p in enumerate(probabilities)
            }
        }
```

### 7.5 Model Evaluation Metrics

Track per version: Accuracy, Precision, Recall, F1-score per class, Confusion matrix, Training time, Dataset size.

**Minimum promotion threshold:** 90% accuracy, 85% F1-score per failure class.

---

## 8. DEVOPS CI/CD PIPELINE

### 8.1 Docker Compose (Local Development & Deployment)

```yaml
# docker-compose.yml (design)
services:
  gateway:
    build: ./gateway
    ports: ["8000:8000"]
    depends_on: [postgres, redis]
    environment:
      - DATABASE_URL=postgresql://slcms:slcms@postgres:5432/slcms
      - REDIS_URL=redis://redis:6379
      - JWT_SECRET=${JWT_SECRET}

  simulator:
    build: ./simulator
    ports: ["8001:8001"]
    depends_on: [redis, postgres]

  predictor:
    build: ./predictor
    ports: ["8002:8002"]
    depends_on: [redis]
    volumes:
      - model-storage:/app/models

  alerter:
    build: ./alerter
    ports: ["8003:8003"]
    depends_on: [redis, postgres]

  frontend:
    build: ./frontend
    ports: ["3000:80"]
    depends_on: [gateway]

  postgres:
    image: timescale/timescaledb:latest-pg16
    ports: ["5432:5432"]
    environment:
      - POSTGRES_DB=slcms
      - POSTGRES_USER=slcms
      - POSTGRES_PASSWORD=slcms
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./database/init.sql:/docker-entrypoint-initdb.d/01-init.sql
      - ./database/seed.sql:/docker-entrypoint-initdb.d/02-seed.sql

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  prometheus:
    image: prom/prometheus:latest
    ports: ["9090:9090"]
    volumes:
      - ./monitoring/prometheus/prometheus.yml:/etc/prometheus/prometheus.yml

  grafana:
    image: grafana/grafana:latest
    ports: ["3001:3000"]
    volumes:
      - ./monitoring/grafana/provisioning:/etc/grafana/provisioning
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin

volumes:
  pgdata:
  model-storage:
```

### 8.2 GitHub Actions CI Pipeline

```yaml
# .github/workflows/ci.yml (design)
name: CI Pipeline
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  lint-and-test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        service: [gateway, simulator, predictor, alerter]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      - name: Install dependencies
        run: |
          cd ${{ matrix.service }}
          pip install -r requirements.txt
          pip install pytest flake8
      - name: Lint
        run: cd ${{ matrix.service }} && flake8 . --max-line-length=120
      - name: Test
        run: cd ${{ matrix.service }} && pytest tests/ -v

  frontend-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: cd frontend && npm ci && npm run lint && npm run build

  build-images:
    needs: [lint-and-test, frontend-test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build all Docker images
        run: docker compose build
      - name: Integration test
        run: |
          docker compose up -d
          sleep 15
          curl -f http://localhost:8000/health || exit 1
          docker compose down
```

### 8.3 ML Retrain Pipeline

```yaml
# .github/workflows/ml-retrain.yml (design)
name: ML Model Retrain
on:
  schedule:
    - cron: "0 2 * * 0"  # Weekly Sunday 2AM
  workflow_dispatch:       # Manual trigger

jobs:
  retrain:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      - name: Install ML dependencies
        run: |
          cd ml_pipeline
          pip install -r requirements.txt
      - name: Generate training data
        run: cd ml_pipeline && python generate_training_data.py
      - name: Train model
        run: cd ml_pipeline && python train_model.py
      - name: Evaluate model
        run: cd ml_pipeline && python evaluate.py
      - name: Upload model artifact
        uses: actions/upload-artifact@v4
        with:
          name: ml-model-${{ github.run_number }}
          path: ml_pipeline/models/
      - name: Commit model if improved
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add ml_pipeline/models/
          git diff --staged --quiet || git commit -m "chore: retrain ML model (run #${{ github.run_number }})"
          git push
```

### 8.4 Deployment Pipeline

```yaml
# .github/workflows/deploy.yml (design)
name: Deploy
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build production images
        run: docker compose -f docker-compose.yml build
      - name: Run database migrations
        run: docker compose run --rm gateway alembic upgrade head
      - name: Deploy services
        run: docker compose up -d --remove-orphans
      - name: Health check
        run: |
          sleep 20
          curl -f http://localhost:8000/health
          curl -f http://localhost:3000
```

---

## 9. API ENDPOINTS DESIGN

### 9.1 Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login, returns JWT token | No |
| POST | `/api/auth/refresh` | Refresh JWT token | Yes |
| GET | `/api/auth/me` | Get current user info | Yes |

### 9.2 Trains

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/trains` | List all trains with current status | Yes |
| GET | `/api/trains/{pnr}` | Get single train detail | Yes |
| GET | `/api/trains/locations` | Get all train GPS + health status | Yes |
| GET | `/api/trains/{pnr}/latest` | Get latest reading for train | Yes |

### 9.3 Sensor Readings

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/readings?pnr={pnr}&date={date}` | Historical readings for train+date | Yes |
| GET | `/api/readings/{pnr}/stream` | SSE/WebSocket live readings | Yes |
| GET | `/api/readings/stats?pnr={pnr}` | Aggregated stats (avg, min, max) | Yes |

### 9.4 Health Predictions

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/health/{pnr}` | Latest health prediction for train | Yes |
| GET | `/api/health/{pnr}/history` | Prediction history | Yes |
| POST | `/api/health/predict` | On-demand prediction from raw data | Yes |

### 9.5 Alerts

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/alerts` | List all active alerts | Yes |
| GET | `/api/alerts?pnr={pnr}` | Alerts for specific train | Yes |
| PUT | `/api/alerts/{id}/acknowledge` | Acknowledge alert | Yes |
| GET | `/api/alerts/history` | Historical alerts | Yes |

### 9.6 Simulator Control

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/simulator/start` | Start data simulation | Yes |
| POST | `/api/simulator/stop` | Stop data simulation | Yes |
| GET | `/api/simulator/status` | Simulation status (running/stopped) | Yes |
| POST | `/api/simulator/scenario` | Set failure scenario for a train | Yes |

### 9.7 Admin / Settings

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/settings/thresholds` | Get alert thresholds | Yes |
| PUT | `/api/settings/thresholds` | Update alert thresholds | Yes |
| GET | `/api/model/info` | Current ML model version + metrics | Yes |
| POST | `/api/model/retrain` | Trigger model retraining | Yes (Admin) |

### 9.8 System Health

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/health` | Gateway health check | No |
| GET | `/metrics` | Prometheus metrics | No |

### 9.9 WebSocket

| Endpoint | Description |
|----------|-------------|
| `ws://host:8000/ws/readings/{pnr}` | Live sensor data for specific train |
| `ws://host:8000/ws/alerts` | Live alert feed for all trains |
| `ws://host:8000/ws/locations` | Live train location updates |

---

## 10. DASHBOARD FEATURES

### 10.1 Pages & Components

#### Page 1: Live Map View (Existing — Enhanced)
- **Interactive India map** with all locomotive positions (Leaflet)
- **Color-coded markers:** Green (Normal), Orange (Warning), Red (Critical)
- **Marker popups:** Train name, speed, health status, last prediction
- **Sidebar:** 
  - Train list with search/filter
  - Status summary cards (X running, Y warnings, Z critical)
- **NEW:** Prediction badge on each marker showing ML classification
- **NEW:** Animated route paths showing train direction

#### Page 2: Train Health Dashboard (Existing — Enhanced)
- **4 health metric cards** (Status, Temperature, Vibration, Pressure)
- **3 time-series line charts** (Temperature, Vibration, Pressure over time)
- **Historical readings table** with pagination
- **NEW:** ML prediction panel showing:
  - Current classification (Normal / Overheating Risk / Brake Failure / Vibration Anomaly)
  - Confidence score as progress bar
  - Probability distribution across all 4 classes
  - Prediction history sparkline
- **NEW:** Fuel consumption chart
- **NEW:** Speed chart

#### Page 3: Alerts Dashboard (NEW)
- **Live alert feed** (auto-updating via WebSocket)
- **Alert cards** with severity color coding (Info/Warning/Critical)
- **Alert table** with columns: Time, Train, Severity, Type, Confidence, Status
- **Filters:** By severity, train, date range, acknowledged/active
- **Acknowledge button** to mark alerts as handled
- **Alert statistics:** Alerts per hour, most common failure types, most affected trains

#### Page 4: System Settings (Enhanced)
- **Threshold configuration** (existing)
- **Simulator controls:** Start/Stop, set failure scenarios
- **ML model info:** Current version, accuracy, last trained date
- **Retrain button** to trigger model retraining
- **Service health status** panel (Gateway, Simulator, Predictor, Alerter — up/down)

### 10.2 Real-Time Features
- **WebSocket-driven updates** — no polling needed
- **Toast notifications** for new critical alerts
- **Auto-refresh** of map markers every 2 seconds
- **Live chart updates** (append new data points in real-time)

---

## 11. STEP-BY-STEP DEVELOPMENT ROADMAP

### Phase 0: Project Setup (Days 1–2)
- [ ] Create Git repository with proper `.gitignore`
- [ ] Set up `docker-compose.yml` with PostgreSQL, Redis
- [ ] Create database schema (`database/init.sql`)
- [ ] Set up project folder structure (all service directories)
- [ ] Configure GitHub Actions CI skeleton
- [ ] Migrate existing React frontend into `frontend/` directory
- [ ] Set up shared configuration module

### Phase 1: Backend Migration — API Gateway (Days 3–6)
- [ ] Create FastAPI gateway service with Uvicorn
- [ ] Implement JWT authentication (register, login, token refresh)
- [ ] Migrate train CRUD endpoints from Flask to FastAPI
- [ ] Migrate sensor reading endpoints
- [ ] Migrate threshold/settings endpoints
- [ ] Set up SQLAlchemy 2.0 models with PostgreSQL connection
- [ ] Add Alembic for database migrations
- [ ] Write unit tests for all endpoints
- [ ] Add Prometheus metrics endpoint (`/metrics`)

### Phase 2: Sensor Simulator Service (Days 7–9)
- [ ] Create FastAPI simulator service
- [ ] Implement `SensorGenerator` class with all 4 scenarios
- [ ] Implement scenario scheduling (70/10/10/10 distribution)
- [ ] Connect to Redis Streams — publish readings
- [ ] Also persist readings to PostgreSQL
- [ ] Implement simulator control API (start/stop/scenario)
- [ ] Implement GPS interpolation along predefined routes
- [ ] Write unit tests for generator

### Phase 3: ML Pipeline (Days 10–14)
- [ ] Create `generate_training_data.py` — produce 50K labeled rows
- [ ] Implement feature engineering (rolling stats, rates of change)
- [ ] Create `train_model.py` — Random Forest training
- [ ] Create `evaluate.py` — metrics computation + threshold check
- [ ] Train initial model, save as `model_v1.joblib`
- [ ] Create predictor FastAPI service
- [ ] Implement real-time prediction from Redis Stream
- [ ] Implement model hot-reload on file change
- [ ] Publish predictions to `health:predictions` stream
- [ ] Write tests for feature engineering & predictions

### Phase 4: Alert Service (Days 15–17)
- [ ] Create alert FastAPI service
- [ ] Implement alert rules engine (severity based on confidence)
- [ ] Implement alert deduplication logic
- [ ] Persist alerts to PostgreSQL
- [ ] Publish live alerts to Redis Stream
- [ ] Implement alert REST API (list, filter, acknowledge)
- [ ] Write tests for alert logic

### Phase 5: Real-Time Frontend (Days 18–22)
- [ ] Add WebSocket connection hook (`useWebSocket.ts`)
- [ ] Connect map view to live location WebSocket
- [ ] Add ML prediction badge to train markers
- [ ] Create `AlertPanel.tsx` — live alert feed component
- [ ] Create `AlertsPage.tsx` — full alerts dashboard
- [ ] Enhance health dashboard with prediction display
- [ ] Add probability distribution visualization
- [ ] Add simulator control panel to settings page
- [ ] Add toast notifications for critical alerts
- [ ] Add model info display to settings page

### Phase 6: API Gateway WebSocket Integration (Days 23–24)
- [ ] Implement WebSocket connection manager in gateway
- [ ] Subscribe gateway to Redis Streams (readings, predictions, alerts)
- [ ] Forward real-time events to connected WebSocket clients
- [ ] Implement per-train subscription (only send relevant data)

### Phase 7: DevOps & Monitoring (Days 25–28)
- [ ] Write Dockerfiles for all 5 services
- [ ] Finalize `docker-compose.yml` with all services
- [ ] Configure Prometheus scrape targets for all services
- [ ] Create a Grafana dashboard with key metrics:
  - Request rate per service
  - Prediction latency
  - Alert count over time
  - Sensor data throughput
- [ ] Set up `ci.yml` — lint + test all services on push
- [ ] Set up `ml-retrain.yml` — scheduled model retraining
- [ ] Set up `deploy.yml` — build + deploy pipeline
- [ ] Write `setup.sh` one-command project setup script

### Phase 8: Integration Testing & Polish (Days 29–32)
- [ ] End-to-end test: Simulator → Predictor → Alerter → Dashboard
- [ ] Verify WebSocket updates work in React dashboard
- [ ] Test failure scenarios appear correctly on dashboard
- [ ] Stress test: Run 50 simultaneous trains with mixed scenarios
- [ ] Fix bugs discovered during integration
- [ ] Add loading states, error handling in frontend
- [ ] Write API documentation (`docs/api-reference.md`)

### Phase 9: Documentation & Demo Prep (Days 33–35)
- [ ] Write architecture documentation (`docs/architecture.md`)
- [ ] Write deployment guide (`docs/deployment-guide.md`)
- [ ] Create README.md with project overview, screenshots, setup steps
- [ ] Record/prepare demo script showing:
  1. Start all services with `docker compose up`
  2. Show live map with trains moving
  3. Trigger a failure scenario
  4. Watch prediction appear on dashboard
  5. See alert generated in real-time
  6. Show ML model metrics in Grafana
  7. Trigger manual model retrain
- [ ] Clean up code, remove unused files

---

## TECHNOLOGY STACK SUMMARY

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS | Interactive SPA dashboard |
| **Charts** | Chart.js + react-chartjs-2 | Time-series data visualization |
| **Maps** | Leaflet + react-leaflet | Live train position tracking |
| **API Gateway** | FastAPI + Uvicorn | REST API + WebSocket server |
| **Microservices** | FastAPI | Simulator, Predictor, Alerter |
| **ML Framework** | Scikit-learn (RandomForest) | Failure classification model |
| **ML Serialization** | Joblib | Model persistence |
| **Data Processing** | Pandas, NumPy | Feature engineering, data wrangling |
| **Message Queue** | Redis Streams | Real-time event pub/sub |
| **Database** | PostgreSQL 16 + TimescaleDB | Time-series sensor data storage |
| **ORM** | SQLAlchemy 2.0 + Alembic | Database models + migrations |
| **Auth** | JWT (python-jose + passlib) | Stateless authentication |
| **Containerization** | Docker + Docker Compose | Service isolation + orchestration |
| **CI/CD** | GitHub Actions | Automated build, test, deploy |
| **Monitoring** | Prometheus + Grafana | Metrics collection + dashboards |
| **Testing** | Pytest (Python), Vitest (Frontend) | Automated testing |
| **Linting** | Flake8 (Python), ESLint (TS) | Code quality |

---

## KEY DESIGN DECISIONS

| Decision | Rationale |
|----------|-----------|
| **Redis Streams over Kafka** | Same append-only log semantics, zero infrastructure overhead, built-in consumer groups. Perfect at college-project scale. |
| **PostgreSQL + TimescaleDB over plain Postgres** | TimescaleDB adds hypertable compression and time-series queries with zero code change — just a `CREATE EXTENSION`. |
| **FastAPI over Flask** | Async support (critical for WebSocket + Redis subscriptions), automatic OpenAPI docs, Pydantic validation, better performance. |
| **Random Forest over Deep Learning** | Interpretable, fast to train on CPU, 90%+ accuracy on tabular sensor data, no GPU needed. Can show feature importance for explainability. |
| **Docker Compose over Kubernetes** | K8s is overkill for a demo. Compose gives the same containerized microservice architecture without cluster management complexity. K8s manifests can be added later for "production-grade" documentation. |
| **JWT over Session Cookies** | Stateless auth works naturally with microservices. No shared session store needed. |
| **Monorepo over Multi-repo** | All services in one repo simplifies CI, shared config, and college project submission. |

---

## SCALING NOTES (FOR DOCUMENTATION / VIVA)

While this prototype uses Docker Compose, the architecture is designed to scale:

- **Horizontal scaling:** Each microservice can be replicated behind a load balancer
- **Database scaling:** TimescaleDB supports data retention policies, continuous aggregation, and compression
- **ML scaling:** Model serving can migrate to TensorFlow Serving or Triton for production
- **Queue scaling:** Redis Streams can be replaced with Apache Kafka for millions of messages/sec
- **Orchestration:** Docker Compose → Kubernetes with Helm charts
- **Monitoring:** Prometheus + Grafana is already production-grade

---

*This plan transforms the existing SLCMS demo into a complete, industry-structured predictive maintenance platform while remaining buildable as a college project.*
