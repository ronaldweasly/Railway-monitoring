"""Redis Streams helper for pub/sub communication between services."""

import json
import redis.asyncio as aioredis
from shared.config import settings


_redis_pool: aioredis.Redis | None = None


async def get_redis() -> aioredis.Redis:
    """Get or create async Redis connection."""
    global _redis_pool
    if _redis_pool is None:
        _redis_pool = aioredis.from_url(
            settings.REDIS_URL,
            decode_responses=True,
        )
    return _redis_pool


async def publish_to_stream(stream: str, data: dict) -> str:
    """Publish a message to a Redis Stream."""
    r = await get_redis()
    msg_id = await r.xadd(stream, {"payload": json.dumps(data)})
    return msg_id


async def consume_stream(
    stream: str,
    group: str,
    consumer: str,
    count: int = 10,
    block: int = 1000,
) -> list[dict]:
    """Consume messages from a Redis Stream using consumer groups."""
    r = await get_redis()

    # Create consumer group if it doesn't exist
    try:
        await r.xgroup_create(stream, group, id="0", mkstream=True)
    except aioredis.ResponseError as e:
        if "BUSYGROUP" not in str(e):
            raise

    messages = await r.xreadgroup(
        groupname=group,
        consumername=consumer,
        streams={stream: ">"},
        count=count,
        block=block,
    )

    results = []
    for _stream_name, entries in messages:
        for msg_id, fields in entries:
            payload = json.loads(fields.get("payload", "{}"))
            payload["_msg_id"] = msg_id
            results.append(payload)
            # Acknowledge the message
            await r.xack(stream, group, msg_id)

    return results


async def close_redis():
    """Close the Redis connection pool."""
    global _redis_pool
    if _redis_pool:
        await _redis_pool.close()
        _redis_pool = None
