# SLCMS Run And Presentation Guide

## 1. What This Project Does

SLCMS stands for **Smart Locomotive Condition Monitoring System**.

It is a synthetic, software-only demonstration of how a railway operator could:

- simulate live locomotive sensor data
- monitor fleet health on a dashboard
- predict likely failures before they happen
- explain why the ML model raised a warning
- display alerts, trends, maps, and maintenance priorities in one system

In simple terms:

> This project shows how predictive maintenance can reduce railway failures by combining simulated IoT telemetry, machine learning, and an operations dashboard.

## 2. Main Idea In One Paragraph

The system generates synthetic locomotive telemetry such as engine temperature, brake pressure, wheel vibration, fuel use, and speed. That data is transformed into engineered features and sent to a machine learning predictor. The predictor estimates failure probability, identifies the most at-risk component, and returns explainability signals. The frontend then presents this information as dashboards, alerts, locomotive detail pages, charts, and a network map so an operator can decide what maintenance action to take.

## 3. Core Modules

### Frontend

- React dashboard for operations monitoring
- fleet overview, telemetry, alerts, analytics, map, ML monitor, maintenance views

### Simulator

- generates synthetic locomotive telemetry
- supports normal and fault-like operating conditions

### Predictor

- runs ML inference using RandomForest and IsolationForest
- returns prediction class, confidence, failure probability, and explanation data

### Alerter

- applies alert rules to predictions and telemetry
- creates warning and critical alert events

### Gateway

- central API entry point
- connects frontend to the backend services

## 4. How To Run The Project

Choose one of these two demo styles depending on how much of the stack you want to show.

### Option A: Quick Frontend Demo

Use this when you need the UI running fast.

```bash
npm install
npm run dev
```

Open:

- `http://localhost:3000/`

What you get:

- the full operations dashboard UI
- synthetic fleet behavior in the browser
- charts, alerts, locomotive detail pages, map, analytics

This is the fastest option for class demo purposes.

### Option B: Full Stack Demo With Docker

Use this when you want to show the architecture, services, and containerized setup.

```bash
docker compose up -d --build
```

Or:

```bash
make up
```

Open:

- frontend: `http://localhost:3000/`
- gateway API: `http://localhost:8000/docs`
- predictor service: `http://localhost:8002/docs`
- prometheus: `http://localhost:9090/`
- grafana: `http://localhost:3001/`

What you get:

- containerized microservices
- database and Redis support
- API docs through FastAPI
- monitoring stack support

## 5. How To Run The ML Part Separately

If a professor asks whether the model is actually trained or just hardcoded, run these commands.

### Generate synthetic historical dataset

```bash
python simulator/generate_historical.py --quick
```

This produces a labeled synthetic dataset for training.

### Train the model

```bash
python predictor/train.py --quick
```

This trains:

- a RandomForest classifier for health prediction
- an IsolationForest model for anomaly detection

Generated outputs include model artifacts and metrics files.

## 6. Recommended Demo Flow

If you are presenting live, this order is the cleanest.

### Step 1: Start with the purpose

Say:

> Railways often perform maintenance after faults occur. This project demonstrates predictive maintenance, where we estimate failures early using simulated telemetry and machine learning.

### Step 2: Show the dashboard

Open the dashboard and explain:

- overall fleet health
- number of active alerts
- top risk locomotives
- failure trends and analytics

### Step 3: Open one locomotive detail page

Show:

- current sensor values
- telemetry history
- component risk bars
- explainability section showing why the model is concerned

### Step 4: Explain the ML monitor page

Point out:

- feature count
- model type
- prediction classes
- explainability approach

### Step 5: Explain the simulator and training pipeline

Say:

> Because this is a college-safe synthetic project, the telemetry is simulated, but the system structure matches a real predictive maintenance pipeline.

## 7. How To Explain It To Professors

Use this structure.

### Problem Statement

> Locomotives can fail due to overheating, braking issues, or vibration-related wear. Reactive maintenance is expensive and risky. We built a predictive monitoring platform to detect these issues earlier.

### Technical Contribution

> The project combines four ideas: simulated telemetry generation, backend microservices, machine learning prediction, and a frontend operations dashboard.

### Why It Is A Valid Academic Project

> Even though the data is synthetic, the architecture, feature engineering, ML workflow, alerting logic, and dashboard design reflect a real industrial system. The project demonstrates software engineering, data engineering, machine learning, and UI/UX integration together.

### What Makes It More Than A Basic Dashboard

> This is not only data visualization. The system generates time-series telemetry, trains models, predicts failures, ranks component risk, explains the prediction, and shows maintenance decisions in an operator-focused UI.

## 8. Simple Explanation For Non-Technical Professors

If the panel is not deeply technical, use this version:

> We created a digital railway control demo. It pretends each locomotive has sensors. The system watches those sensors, predicts when a problem may happen, and shows the control room what action to take before the train fails.

## 9. Technical Explanation For Viva Or Detailed Questions

If they ask for technical depth, use this version:

> The architecture is a multi-tier microservice system. We have a Python/FastAPI Gateway that routes REST and WebSocket traffic. The Simulator generates synthetic telemetry (e.g., speed, temperature) in real-time. Our Predictor service consumes these metrics, applies feature engineering, and uses a Random Forest and Isolation Forest ensemble (via scikit-learn) to classify the machine's health status and anomaly scores. Alert thresholds then flag degrading components, mapping predictions into our React (Vite/Tailwind) frontend for dashboard visual analytics. This simulates an end-to-end IoT continuous monitoring and predictive maintenance pipeline.

> We built a microservice-based predictive maintenance platform. A simulator produces synthetic telemetry streams. A feature engineering layer derives rolling and interaction features. A RandomForest classifier predicts health classes, while IsolationForest flags anomalies. The predictor also returns explainability outputs such as the top contributing features and per-component health scores. The frontend visualizes fleet-wide and per-locomotive insights using dashboards, charts, and maps.

## 10. Questions Professors May Ask

### Why use synthetic data?

Suggested answer:

> Real locomotive telemetry is difficult to access due to safety, privacy, and operational constraints. We used synthetic data so we could demonstrate the full system design safely while preserving the engineering workflow.

### Why is ML needed if thresholds already exist?

Suggested answer:

> Thresholds catch obvious rule violations, but ML helps detect patterns across multiple variables together, such as temperature, vibration, and brake behavior over time.

### Why microservices instead of one backend?

Suggested answer:

> Separate services make the architecture easier to scale, test, and evolve. For example, simulation, prediction, alerting, and gateway logic can be changed independently.

### How is the model explainable?

Suggested answer:

> The predictor returns ranked feature contributions and component-level risk scores, so the operator can see not only the prediction but also the reason behind it.

### What is innovative here?

Suggested answer:

> The innovation is the end-to-end integration: telemetry simulation, predictive maintenance modeling, explainability, and a professional operations dashboard in one reproducible academic demo.

## 11. Best 60-Second Pitch

> SLCMS is a predictive maintenance platform for railway locomotives. It simulates live sensor data, analyzes fleet health, predicts likely failures with machine learning, explains the prediction, and presents everything in an operator dashboard. The project demonstrates how modern rail systems can move from reactive maintenance to preventive and predictive maintenance.

## 12. Best 3-Minute Pitch

> This project addresses the problem of locomotive failures caused by issues such as overheating, brake degradation, and abnormal vibration. We built a synthetic but realistic monitoring platform that simulates sensor streams, processes them through backend services, predicts failure risks using machine learning, and displays the results in a control-center dashboard. The frontend helps operators monitor the fleet, inspect alerts, analyze trends, and review per-locomotive explainability. Even though the data is simulated, the software architecture, ML pipeline, and operational workflow are close to what a real industrial predictive maintenance platform would look like.

## 13. Files To Mention During Presentation

- `README.md` for project overview
- `AUDIT_REPORT.md` for engineering review and fixes
- `simulator/generate_historical.py` for dataset generation
- `predictor/train.py` for training pipeline
- `predictor/main.py` for inference and explainability
- `src/pages/LocomotiveDetailPage.tsx` for per-locomotive explainability view
- `src/pages/MLPipelinePage.tsx` for model monitoring UI

## 14. If You Need A Safe Closing Line

> This project demonstrates a complete predictive maintenance workflow for locomotives using synthetic data, modern web engineering, and explainable machine learning, making it suitable as both a software systems project and an applied AI project.