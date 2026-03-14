# SLCMS Execution Guide

This project consists of a React frontend, multiple Python microservices, and an AI chatbot powered by NVIDIA LLM.

## Option 1: Development Mode (Recommended for Local Testing)
The frontend is configured to run even if the backend services are not available, using synthetic model data.

### 1. Setup Dependencies
```bash
# Install frontend packages
npm install

# Setup Python environment
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/Mac:
source .venv/bin/activate
pip install -r Requirements.txt

# Install ML/predictor dependencies for local inference
pip install -r predictor/requirements.txt
```

### 2. Initialize Data & ML Models
Before running, you should generate some synthetic data and train the prediction models:
```bash
# Generate 3 days of historical telemetry data
python simulator/generate_historical.py --quick

# Train the ML models (RandomForest + Anomaly Detection)
python predictor/train.py --quick
```

### 3. Start the Frontend
```bash
npm run dev
```
The application will be available at: **http://localhost:3000**

### 4. Start the Flask Backend (for AI Chatbot)
The AI chatbot requires the Flask backend to be running:
```bash
python app.py
```
This starts the Flask server on **http://localhost:5000** which serves the AI assistant endpoint.

### 5. Start the FastAPI Gateway (Optional, for microservices mode)
```bash
cd gateway
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

---

## Option 2: Full Microservices Stack (Requires Docker)
This starts the entire ecosystem: Gateway, Simulator, Predictor, Alerter, Database, and Monitoring.

```bash
# Build and start all containers
docker compose up -d --build
```
The application will be available at: **http://localhost:3000**

---

## AI Chatbot
The Engine AI Assistant supports two modes:
- **Local Mode** — Answers fleet queries (fleet summary, critical engines, compare, etc.) using live telemetry data client-side. No backend needed.
- **Advanced Mode** — Forwards questions to NVIDIA LLM via the backend. Requires the Flask backend (`python app.py`) or the Gateway to be running.

The chatbot has **conversation memory** — it sends chat history (up to 20 turns) to the LLM so it can understand follow-up questions and maintain context across the conversation.

Environment variable (set in `shared/config.py` or via env):
```
NVIDIA_INTEGRATE_API_KEY=<your-api-key>
```

---

## Service Map
| Service       | Port | Command                                           |
|---------------|------|---------------------------------------------------|
| **Frontend**  | 3000 | `npm run dev`                                     |
| **Flask API** | 5000 | `python app.py`                                   |
| **Gateway**   | 8000 | `uvicorn main:app --port 8000` (from gateway/)    |
| **Simulator** | 8001 | Docker or `uvicorn main:app --port 8001`          |
| **Predictor** | 8002 | Docker or `uvicorn main:app --port 8002`          |
| **Alerter**   | 8003 | Docker or `uvicorn main:app --port 8003`          |
| **Grafana**   | 3001 | Docker only                                       |
