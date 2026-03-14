"""WebSocket connection manager for real-time updates."""

import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from shared.redis_client import get_redis
from shared.config import settings

ws_router = APIRouter()


class ConnectionManager:
    """Manages WebSocket connections and broadcasts messages."""

    def __init__(self):
        # General connections (all alerts)
        self.alert_connections: list[WebSocket] = []
        # Per-train connections for readings
        self.reading_connections: dict[str, list[WebSocket]] = {}
        # Location update connections
        self.location_connections: list[WebSocket] = []

    async def connect_alerts(self, ws: WebSocket):
        await ws.accept()
        self.alert_connections.append(ws)

    async def connect_readings(self, ws: WebSocket, pnr: str):
        await ws.accept()
        if pnr not in self.reading_connections:
            self.reading_connections[pnr] = []
        self.reading_connections[pnr].append(ws)

    async def connect_locations(self, ws: WebSocket):
        await ws.accept()
        self.location_connections.append(ws)

    def disconnect_alerts(self, ws: WebSocket):
        if ws in self.alert_connections:
            self.alert_connections.remove(ws)

    def disconnect_readings(self, ws: WebSocket, pnr: str):
        if pnr in self.reading_connections and ws in self.reading_connections[pnr]:
            self.reading_connections[pnr].remove(ws)

    def disconnect_locations(self, ws: WebSocket):
        if ws in self.location_connections:
            self.location_connections.remove(ws)

    async def broadcast_alert(self, data: dict):
        for ws in self.alert_connections[:]:
            try:
                await ws.send_json(data)
            except Exception:
                self.alert_connections.remove(ws)

    async def broadcast_reading(self, pnr: str, data: dict):
        for ws in self.reading_connections.get(pnr, [])[:]:
            try:
                await ws.send_json(data)
            except Exception:
                self.reading_connections[pnr].remove(ws)

    async def broadcast_locations(self, data: dict):
        for ws in self.location_connections[:]:
            try:
                await ws.send_json(data)
            except Exception:
                self.location_connections.remove(ws)


manager = ConnectionManager()


# Background task: subscribe to Redis streams and forward to WebSocket clients
async def redis_listener():
    """Listen to Redis streams and forward messages to WebSocket clients."""
    r = await get_redis()

    # Create consumer groups
    for stream in [settings.STREAM_ALERTS_LIVE, settings.STREAM_SENSOR_READINGS]:
        try:
            await r.xgroup_create(stream, "ws_group", id="0", mkstream=True)
        except Exception:
            pass

    while True:
        try:
            messages = await r.xreadgroup(
                groupname="ws_group",
                consumername="ws_consumer",
                streams={
                    settings.STREAM_ALERTS_LIVE: ">",
                    settings.STREAM_SENSOR_READINGS: ">",
                },
                count=20,
                block=1000,
            )

            for stream_name, entries in messages:
                for msg_id, fields in entries:
                    payload = json.loads(fields.get("payload", "{}"))

                    if stream_name == settings.STREAM_ALERTS_LIVE:
                        await manager.broadcast_alert(payload)
                    elif stream_name == settings.STREAM_SENSOR_READINGS:
                        pnr = payload.get("train_pnr")
                        if pnr:
                            await manager.broadcast_reading(pnr, payload)
                        await manager.broadcast_locations(payload)

                    await r.xack(stream_name, "ws_group", msg_id)

        except Exception:
            await asyncio.sleep(2)


@ws_router.websocket("/ws/alerts")
async def ws_alerts(ws: WebSocket):
    await manager.connect_alerts(ws)
    try:
        while True:
            await ws.receive_text()  # Keep connection alive
    except WebSocketDisconnect:
        manager.disconnect_alerts(ws)


@ws_router.websocket("/ws/readings/{pnr}")
async def ws_readings(ws: WebSocket, pnr: str):
    await manager.connect_readings(ws, pnr)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        manager.disconnect_readings(ws, pnr)


@ws_router.websocket("/ws/locations")
async def ws_locations(ws: WebSocket):
    await manager.connect_locations(ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        manager.disconnect_locations(ws)
