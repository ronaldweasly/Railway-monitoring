"""Sensor Simulator Service — generates fake locomotive sensor streams."""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import asyncio
import random
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from prometheus_fastapi_instrumentator import Instrumentator

from shared.config import settings
from shared.redis_client import publish_to_stream, close_redis
from generator import SensorGenerator
from scenarios import assign_random_scenario, get_all_scenarios
from routes import get_route, interpolate_position, TRAIN_ROUTES


# --- State ---
generators: dict[str, SensorGenerator] = {}
simulation_running = False
simulation_task: asyncio.Task | None = None
active_trains: list[str] = list(TRAIN_ROUTES.keys())


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await close_redis()


app = FastAPI(title="SLCMS Simulator", version="2.0.0", lifespan=lifespan)
Instrumentator().instrument(app).expose(app)


# --- Schemas ---
class SimulatorControl(BaseModel):
    interval: float = Field(default=3.0, ge=0.5, le=30.0, description="Seconds between readings")
    fleet_size: int = Field(default=120, ge=50, le=200, description="Number of simulated locomotives")


class ScenarioSet(BaseModel):
    train_pnr: str
    scenario: str = Field(pattern="^(normal|overheat|brake_fail|vibration_anomaly|axle_overheat|fuel_efficiency_loss)$")


# --- Simulation Loop ---
async def simulation_loop(interval: float = 3.0):
    """Main loop: generate readings for all active trains and publish to Redis."""
    global simulation_running
    simulation_running = True

    # Initialize generators with random scenarios
    for pnr in active_trains:
        if pnr not in generators:
            scenario = assign_random_scenario()
            generators[pnr] = SensorGenerator(pnr, scenario)

    tick_count = 0
    while simulation_running:
        tick_count += 1

        # Every 150 ticks (~5 min at 2s), rotate some scenarios
        if tick_count % 150 == 0:
            for pnr in random.sample(active_trains, min(5, len(active_trains))):
                new_scenario = assign_random_scenario()
                generators[pnr].set_scenario(new_scenario)

        for pnr in active_trains:
            gen = generators.get(pnr)
            if not gen:
                continue

            reading = gen.generate_reading()

            # Add GPS from route
            route = get_route(pnr)
            route_idx = random.uniform(0, len(route) - 1)
            lat, lng = interpolate_position(route, route_idx)
            reading["latitude"] = round(lat, 4)
            reading["longitude"] = round(lng, 4)

            # Publish to Redis Stream
            try:
                await publish_to_stream(settings.STREAM_SENSOR_READINGS, reading)
            except Exception:
                pass  # Redis may be unavailable during startup

        await asyncio.sleep(interval)


# --- Endpoints ---
@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "simulator", "running": simulation_running}


@app.post("/start")
async def start_simulation(control: SimulatorControl = SimulatorControl()):
    global active_trains, simulation_task, simulation_running
    if simulation_running:
        return {"status": "already_running"}

    active_trains = list(TRAIN_ROUTES.keys())[:control.fleet_size]
    simulation_task = asyncio.create_task(simulation_loop(control.interval))
    return {
        "status": "started",
        "interval": control.interval,
        "trains": len(active_trains),
        "fleet_size": control.fleet_size,
    }


@app.post("/stop")
async def stop_simulation():
    global simulation_running, simulation_task
    simulation_running = False
    if simulation_task:
        simulation_task.cancel()
        simulation_task = None
    return {"status": "stopped"}


@app.get("/status")
async def get_status():
    scenarios = {pnr: gen.scenario for pnr, gen in generators.items()}
    return {
        "running": simulation_running,
        "active_trains": len(active_trains),
        "configured_fleet_size": len(active_trains),
        "scenarios": scenarios,
    }


@app.post("/scenario")
async def set_scenario(data: ScenarioSet):
    if data.train_pnr not in generators:
        generators[data.train_pnr] = SensorGenerator(data.train_pnr, data.scenario)
    else:
        generators[data.train_pnr].set_scenario(data.scenario)
    return {"status": "ok", "train_pnr": data.train_pnr, "scenario": data.scenario}


@app.get("/scenarios")
async def list_scenarios():
    return get_all_scenarios()


@app.post("/generate-one/{pnr}")
async def generate_single_reading(pnr: str):
    """Generate a single reading for a train (for testing)."""
    if pnr not in generators:
        generators[pnr] = SensorGenerator(pnr, "normal")

    reading = generators[pnr].generate_reading()
    route = get_route(pnr)
    route_idx = random.uniform(0, len(route) - 1)
    lat, lng = interpolate_position(route, route_idx)
    reading["latitude"] = round(lat, 4)
    reading["longitude"] = round(lng, 4)

    try:
        await publish_to_stream(settings.STREAM_SENSOR_READINGS, reading)
    except Exception:
        pass

    return reading
