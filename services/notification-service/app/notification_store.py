import json
import uuid
from datetime import datetime, timezone
from redis.asyncio import Redis

NOTIFICATION_PREFIX = "notifications:"
NOTIFICATION_TTL_DAYS = 7


class NotificationStore:
    def __init__(self, redis: Redis):
        self.redis = redis

    async def add_notification(self, user_id: str, title: str, message: str, order_id: str):
        notification = {
            "id": str(uuid.uuid4()),
            "title": title,
            "message": message,
            "order_id": order_id,
            "read": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        key = f"{NOTIFICATION_PREFIX}{user_id}"
        await self.redis.lpush(key, json.dumps(notification))
        await self.redis.expire(key, NOTIFICATION_TTL_DAYS * 86400)

    async def get_notifications(self, user_id: str, limit: int = 50) -> list[dict]:
        key = f"{NOTIFICATION_PREFIX}{user_id}"
        raw = await self.redis.lrange(key, 0, limit - 1)
        return [json.loads(item) for item in raw]

    async def mark_read(self, user_id: str, notification_ids: list[str]):
        key = f"{NOTIFICATION_PREFIX}{user_id}"
        all_notifs = await self.redis.lrange(key, 0, -1)

        await self.redis.delete(key)
        for raw in all_notifs:
            notif = json.loads(raw)
            if notif["id"] in notification_ids:
                notif["read"] = True
            await self.redis.rpush(key, json.dumps(notif))
