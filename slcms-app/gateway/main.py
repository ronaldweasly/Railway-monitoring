"""Gateway service — FastAPI application entry point."""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from prometheus_fastapi_instrumentator import Instrumentator

from models.database import engine, Base, async_session, create_default_user
from routers import auth, trains, readings, health, alerts, ai
from websocket.manager import ws_router
from shared.redis_client import close_redis


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables + default user
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await create_default_user()
    yield
    # Shutdown
    await close_redis()
    await engine.dispose()


app = FastAPI(
    title="SLCMS Gateway",
    description="Smart Locomotive Condition Monitoring System — API Gateway",
    version="2.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Prometheus metrics
Instrumentator().instrument(app).expose(app)

# Routers
app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(trains.router, prefix="/trains", tags=["Trains"])
app.include_router(readings.router, prefix="/readings", tags=["Readings"])
app.include_router(health.router, prefix="/health", tags=["Health Predictions"])
app.include_router(alerts.router, prefix="/alerts", tags=["Alerts"])
app.include_router(ai.router, prefix="/ai", tags=["Advanced AI"])
app.include_router(ws_router, tags=["WebSocket"])


@app.get("/health", tags=["System"])
async def health_check():
    return {"status": "ok", "service": "gateway"}
