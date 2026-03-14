#!/bin/bash
# ========================================
# SLCMS — Quick Setup Script
# Predictive Locomotive Health Monitoring
# ========================================
set -e

echo "========================================"
echo " SLCMS — Setup & Launch"
echo " Predictive Locomotive Health Monitoring"
echo "========================================"

echo "[1/4] Building frontend..."
if command -v npm &> /dev/null; then
    npm install --silent 2>/dev/null || true
    npm run build 2>/dev/null || echo "  Frontend build skipped (will use dev mode)"
else
    echo "  npm not found — frontend will run in dev mode"
fi

echo "[2/4] Training ML model (first time only)..."
if [ ! -f "ml_pipeline/models/model_v1.joblib" ]; then
    if command -v python3 &> /dev/null; then
        pip install -q -r ml_pipeline/requirements.txt 2>/dev/null || true
        python3 ml_pipeline/generate_training_data.py
        python3 ml_pipeline/train_model.py
        echo "  Model trained successfully"
    else
        echo "  Python not found — model will use rule-based fallback"
    fi
else
    echo "  Model already exists, skipping training"
fi

# Check Docker
echo "[3/4] Checking Docker..."
DOCKER_OK=false
if command -v docker &> /dev/null; then
    if docker info &> /dev/null; then
        DOCKER_OK=true
    fi
fi

if [ "$DOCKER_OK" = true ]; then
    echo "  Docker is running — starting containers..."
    docker compose up -d --build

    echo "[4/4] Waiting for services to become healthy..."
    sleep 10

    echo ""
    echo "========================================"
    echo " SLCMS is running! (Docker mode)"
    echo "========================================"
    echo ""
    echo " Services:"
    echo "   Frontend .......... http://localhost:3000"
    echo "   Gateway API ....... http://localhost:8000/docs"
    echo "   Simulator ......... http://localhost:8001/docs"
    echo "   Predictor ......... http://localhost:8002/docs"
    echo "   Alerter ........... http://localhost:8003/docs"
    echo "   Grafana ........... http://localhost:3001  (admin/admin)"
    echo "   Prometheus ........ http://localhost:9090"
    echo ""
    echo " Default login: admin / admin123"
    echo ""
    echo " To stop: docker compose down"
    echo " To view logs: docker compose logs -f"
    echo "========================================"
else
    echo "  Docker not available — starting in LOCAL mode"

    echo "[3/4] Starting in LOCAL mode (Flask + Vite)..."
    pip install -q flask flask-sqlalchemy flask-login werkzeug 2>/dev/null || true

    echo "[4/4] Starting servers..."
    echo "  Starting Flask backend on :5000..."
    FLASK_APP=app.py flask run --host 0.0.0.0 --port 5000 &
    FLASK_PID=$!
    sleep 2

    echo "  Starting Vite dev server on :3000..."
    npm run dev &
    VITE_PID=$!
    sleep 3

    echo ""
    echo "========================================"
    echo " SLCMS is running! (Local mode)"
    echo "========================================"
    echo ""
    echo " Services:"
    echo "   Frontend (Vite) ... http://localhost:3000"
    echo "   Flask Backend ..... http://localhost:5000"
    echo ""
    echo " Note: Microservices require Docker."
    echo " Start Docker and re-run for the full platform."
    echo ""
    echo " Default login: admin / admin123"
    echo " To stop: kill $FLASK_PID $VITE_PID"
    echo "========================================"
    wait
fi
