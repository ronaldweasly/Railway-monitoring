@echo off
REM ========================================
REM SLCMS — Quick Setup Script (Windows)
REM Predictive Locomotive Health Monitoring
REM ========================================

echo ========================================
echo  SLCMS — Setup ^& Launch
echo  Predictive Locomotive Health Monitoring
echo ========================================

echo [1/4] Building frontend...
where npm >nul 2>nul
if %ERRORLEVEL% equ 0 (
    call npm install --silent 2>nul
    call npm run build 2>nul
) else (
    echo   npm not found — frontend will run in dev mode
)

echo [2/4] Training ML model (first time only)...
if not exist "ml_pipeline\models\model_v1.joblib" (
    where python >nul 2>nul
    if %ERRORLEVEL% equ 0 (
        pip install -q -r ml_pipeline\requirements.txt 2>nul
        python ml_pipeline\generate_training_data.py
        python ml_pipeline\train_model.py
        echo   Model trained successfully
    ) else (
        echo   Python not found — model will use rule-based fallback
    )
) else (
    echo   Model already exists, skipping training
)

REM Check if Docker is available and running
echo [3/4] Checking Docker...
where docker >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo   Docker not installed — starting in LOCAL mode
    goto :local_mode
)

docker info >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo   Docker Desktop is not running — starting in LOCAL mode
    goto :local_mode
)

echo   Docker is running — starting containers...
docker compose up -d --build
if %ERRORLEVEL% neq 0 (
    echo   Docker Compose failed — falling back to LOCAL mode
    goto :local_mode
)

echo [4/4] Waiting for services to become healthy...
timeout /t 10 /nobreak >nul

echo.
echo ========================================
echo  SLCMS is running! (Docker mode)
echo ========================================
echo.
echo  Services:
echo    Frontend .......... http://localhost:3000
echo    Gateway API ....... http://localhost:8000/docs
echo    Simulator ......... http://localhost:8001/docs
echo    Predictor ......... http://localhost:8002/docs
echo    Alerter ........... http://localhost:8003/docs
echo    Grafana ........... http://localhost:3001  (admin/admin)
echo    Prometheus ........ http://localhost:9090
echo.
echo  Default login: admin / admin123
echo.
echo  To stop: docker compose down
echo  To view logs: docker compose logs -f
echo ========================================
goto :eof

:local_mode
echo [3/4] Starting in LOCAL mode (Flask + Vite)...

REM Install Python deps if needed
pip install -q flask flask-sqlalchemy flask-login werkzeug 2>nul

echo [4/4] Starting servers...
echo   Starting Flask backend on :5000 ...
start /B "Flask" cmd /c "set FLASK_APP=app.py && flask run --host 0.0.0.0 --port 5000"
timeout /t 2 /nobreak >nul

echo   Starting Vite dev server on :3000 ...
start /B "Vite" cmd /c "npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo  SLCMS is running! (Local mode)
echo ========================================
echo.
echo  Services:
echo    Frontend (Vite) ... http://localhost:3000
echo    Flask Backend ..... http://localhost:5000
echo.
echo  Note: Microservices (Gateway, Simulator, Predictor,
echo  Alerter) require Docker. Start Docker Desktop and
echo  re-run this script for the full platform.
echo.
echo  Default login: admin / admin123
echo ========================================
