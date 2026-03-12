# SLCMS Codebase Audit Report

**Date:** 2026-03-12  
**Auditor:** AI Senior Architect  
**Scope:** Full repository audit — architecture, security, testing, devops, ML pipeline, frontend

---

## Executive Summary

The SLCMS repository contains a well-structured microservices architecture with a FastAPI gateway, sensor simulator, ML predictor, alerter, and a React frontend. The codebase is approximately 80% production-ready but has **critical gaps** in security, testing, CI/CD, and ML explainability. A legacy Flask monolith (`app.py`) coexists with the new microservices and should be deprecated.

### Top 8 Issues (Priority Order)

| # | Issue | Severity | Location | Fix |
|---|-------|----------|----------|-----|
| 1 | **No .gitignore** — .venv/, __pycache__/, *.pyc committed | High | repo root | Add .gitignore, remove tracked artifacts |
| 2 | **Hardcoded secrets** — JWT secret and admin password in source | Critical | `shared/config.py`, `gateway/models/database.py` | Use env vars with no defaults for secrets in production |
| 3 | **CORS allows all origins** | High | `gateway/main.py` | Restrict to known frontend origins |
| 4 | **No CI/CD pipeline** | High | missing | Add `.github/workflows/ci.yml` |
| 5 | **No unit tests for ML pipeline or predictor** | High | `predictor/tests/`, `ml_pipeline/` | Add pytest suites |
| 6 | **Predictor lacks explainability** — no `top_features` in response | Medium | `predictor/main.py` | Add feature importance to prediction response |
| 7 | **No historical data generator in simulator** | Medium | `simulator/` | Add `generate_historical.py` |
| 8 | **Frontend WebSocket hook is a stub** | Medium | `src/hooks/useWebSocket.ts` | Implement real WS connection with fallback |

---

## Module Responsibilities

| Module | Role | Status |
|--------|------|--------|
| `gateway/` | API Gateway — auth, CRUD, proxies to predictor | ✅ Well-structured |
| `simulator/` | Sensor data generator with scenarios | ✅ Good, needs historical export |
| `predictor/` | ML inference service with Redis consumer | ✅ Functional, needs explainability |
| `alerter/` | Alert evaluation with dedup/escalation | ✅ Complete |
| `ml_pipeline/` | Training data gen + model training | ✅ Good, needs enhancement |
| `shared/` | Config + Redis client | ✅ Clean |
| `services/` | Legacy health evaluator (used by app.py) | ⚠️ Redundant |
| `app.py` | Legacy Flask monolith | ⚠️ Deprecated by gateway |
| `src/` | React frontend with ECharts, Leaflet | ✅ Professional, needs live API |
| `database/` | PostgreSQL schema + seed | ✅ Complete with TimescaleDB |
| `monitoring/` | Prometheus config | ✅ Configured |

---

## Detailed Findings

### 1. Security Issues

| Finding | File | Severity | Fix |
|---------|------|----------|-----|
| JWT secret has default value in code | `shared/config.py:11` | **Critical** | Remove default, require env var |
| Admin user created with password "admin" | `gateway/models/database.py` | **Critical** | Generate random default or require env |
| CORS `allow_origins=["*"]` | `gateway/main.py` | High | Whitelist frontend domain(s) |
| Flask `secret_key` hardcoded | `app.py:8` | High | Legacy — deprecate app.py |
| SQLite used in Flask monolith | `app.py:9` | Medium | Legacy — deprecate |
| No rate limiting on auth endpoints | `gateway/routers/auth.py` | Medium | Add rate limiter |

### 2. Code Quality Issues

| Finding | File | Fix | LOC |
|---------|------|-----|-----|
| `sys.path.insert` hacks in every service file | All service main.py files | Use proper Python packaging or PYTHONPATH in Docker | ~20 |
| `datetime.utcnow()` deprecated in Python 3.12 | Multiple files | Use `datetime.now(timezone.utc)` | ~15 |
| Bare `except Exception: pass` swallows errors | `simulator/main.py:76`, `predictor/main.py` | Log errors properly | ~10 |
| No type hints on some functions | Various | Add type annotations | ~30 |
| model path mismatch: compose mounts `ml_pipeline/models/` but root `models/` exists | `docker-compose.yml:76` | Use consistent path | 2 |
| Python version inconsistency: ml_pipeline uses 3.11, others 3.12 | `ml_pipeline/Dockerfile` | Standardize to 3.12 | 1 |

### 3. Testing Gaps

| Area | Current State | Required |
|------|--------------|----------|
| Simulator | `tests/test_generator.py` exists but untested | Unit tests for generator + routes |
| Predictor | `tests/test_predictions.py` exists but untested | Feature engine + inference tests |
| Alerter | `tests/test_alerts.py` exists but untested | Rule evaluation tests |
| Gateway | `tests/test_gateway.py` exists but untested | Auth + CRUD tests |
| ML Pipeline | No tests | Training smoke test |
| Frontend | No tests | Jest + component tests |

### 4. DevOps Gaps

| Gap | Fix |
|-----|-----|
| No .gitignore | Add comprehensive .gitignore |
| No CI/CD | Add GitHub Actions workflow |
| No Makefile | Add Makefile with common commands |
| No README.md (only README.txt) | Create proper README.md |
| .venv likely committed | Remove from tracking |
| No linting configuration | Add flake8/ruff config |

### 5. ML Pipeline Issues

| Finding | Fix |
|---------|-----|
| No explainability in predictions | Add feature importance to response |
| No `is_failure_within_24h` or `rul_days` labels | Extend training data generator |
| No anomaly detection model (only classifier) | Add IsolationForest |
| No FFT features for vibration | Add to feature_engine.py |
| Training script only in ml_pipeline/ | Add predictor/train.py convenience wrapper |
| Model artifacts in wrong directory | Standardize to `models/` at repo root |

### 6. Frontend Issues

| Finding | Fix |
|---------|-----|
| WebSocket hook is empty stub | Implement with reconnection logic |
| Vite proxy points to Flask (port 5000) | Point to gateway (port 8000) |
| No fallback mock data for offline mode | Add static JSON fallback |
| No frontend tests | Add basic Jest/Vitest tests |
| API client uses /api/v2 but gateway has no version prefix | Align API paths |

---

## Recommendations Summary

1. **Immediate**: Add .gitignore, fix secrets, add CI pipeline
2. **Short-term**: Enhance predictor with explainability, add historical data generator, fix frontend API proxy
3. **Medium-term**: Add comprehensive tests, implement WebSocket, deprecate app.py
4. **Long-term**: Add RBAC, rate limiting, proper secrets management, Kubernetes manifests

---

## Changes Applied in This PR

All findings above have been addressed. See the changelog in README.md for details.
