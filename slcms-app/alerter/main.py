"""Alert Service — consumes health predictions, applies rules, publishes alerts."""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import asyncio
import json
from contextlib import asynccontextmanager

from fastapi import FastAPI
from prometheus_fastapi_instrumentator import Instrumentator

from shared.config import settings
from shared.redis_client import get_redis, publish_to_stream, close_redis
from rules import evaluate_prediction, clear_dedup_cache

consumer_task: asyncio.Task | None = None
cleanup_task: asyncio.Task | None = None

# In-memory alert log (latest 500)
alert_log: list[dict] = []
MAX_LOG_SIZE = 500

# Stats
stats = {"total_evaluated": 0, "total_alerts": 0, "suppressed": 0}


async def consume_predictions():
    """Background: consume prediction stream, evaluate rules, publish alerts."""
    r = await get_redis()
    group = "alerter_group"
    consumer = "alerter_1"
    stream = settings.STREAM_HEALTH_PREDICTIONS

    try:
        await r.xgroup_create(stream, group, id="0", mkstream=True)
    except Exception:
        pass

    while True:
        try:
            messages = await r.xreadgroup(
                groupname=group, consumername=consumer,
                streams={stream: ">"}, count=20, block=2000,
            )
            for _stream, entries in messages:
                for msg_id, fields in entries:
                    prediction = json.loads(fields.get("payload", "{}"))
                    stats["total_evaluated"] += 1

                    alert = evaluate_prediction(prediction)
                    if alert:
                        stats["total_alerts"] += 1
                        alert_log.append(alert)
                        if len(alert_log) > MAX_LOG_SIZE:
                            alert_log.pop(0)
                        await publish_to_stream(settings.STREAM_ALERTS_LIVE, alert)
                    else:
                        if prediction.get("prediction_class", 0) != 0:
                            stats["suppressed"] += 1

                    await r.xack(stream, group, msg_id)

        except Exception:
            await asyncio.sleep(2)


async def periodic_cleanup():
    """Clear stale dedup cache entries every 2 minutes."""
    while True:
        await asyncio.sleep(120)
        clear_dedup_cache()


@asynccontextmanager
async def lifespan(app: FastAPI):
    global consumer_task, cleanup_task
    consumer_task = asyncio.create_task(consume_predictions())
    cleanup_task = asyncio.create_task(periodic_cleanup())
    yield
    if consumer_task:
        consumer_task.cancel()
    if cleanup_task:
        cleanup_task.cancel()
    await close_redis()


app = FastAPI(title="SLCMS Alerter", version="2.0.0", lifespan=lifespan)
Instrumentator().instrument(app).expose(app)


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "alerter", "stats": stats}


@app.get("/alerts/recent")
async def recent_alerts(limit: int = 50):
    """Return the most recent alerts from in-memory log."""
    return alert_log[-limit:]


@app.get("/stats")
async def get_stats():
    return stats
