# FoodHub Plan 4: Notification Service

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Notification Service — a Python app that consumes Kafka `order-events` topic and stores/manages notifications. Uses Redis for deduplication.

**Architecture:** A Kafka consumer (aiokafka) listens to `order-events`. On each event, it creates an in-app notification stored in Redis (lightweight, no DB needed). Exposes a simple endpoint for the frontend to poll notifications.

**Tech Stack:** Python 3.11, FastAPI, aiokafka, Redis (aioredis via redis-py async)

## Global Constraints

- Python 3.11
- Kafka consumer group: `notification-service-group`
- Topic: `order-events`
- Redis for notification storage (key: `notifications:{userId}`, list of JSON notifications)
- Notification TTL: 7 days
- No external email sending (log-based for demo)

---

### Task 1: Notification Service — Kafka Consumer + Redis Storage

**Files:**
- Create: `services/notification-service/requirements.txt`
- Create: `services/notification-service/app/__init__.py`
- Create: `services/notification-service/app/main.py`
- Create: `services/notification-service/app/config.py`
- Create: `services/notification-service/app/consumer.py`
- Create: `services/notification-service/app/notification_store.py`
- Create: `services/notification-service/app/routes.py`
- Create: `services/notification-service/tests/__init__.py`
- Create: `services/notification-service/tests/test_notification_store.py`
- Create: `services/notification-service/Dockerfile`
- Create: `services/notification-service/.dockerignore`

**Interfaces:**
- Consumes: Kafka topic `order-events`, Redis on `foodhub-network:6379`
- Produces:
  - `GET /api/notifications` (header: X-User-Id) → list of notifications
  - `POST /api/notifications/mark-read` (header: X-User-Id, body: {ids: []}) → 200
  - Kafka consumer running in background on app startup

- [ ] **Step 1: Create requirements.txt**

```
fastapi==0.104.1
uvicorn[standard]==0.24.0
aiokafka==0.10.0
redis[hiredis]==5.0.1
pydantic==2.5.3
pydantic-settings==2.1.0
httpx==0.25.2
pytest==7.4.4
pytest-asyncio==0.23.3
fakeredis[json]==2.21.0
```

- [ ] **Step 2: Create config.py**

`services/notification-service/app/config.py`:

```python
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    kafka_bootstrap_servers: str = "localhost:9094"
    kafka_topic: str = "order-events"
    kafka_group_id: str = "notification-service-group"
    redis_url: str = "redis://localhost:6379"
    service_port: int = 8084

    class Config:
        env_prefix = "NOTIFICATION_"


settings = Settings()
```

- [ ] **Step 3: Create notification_store.py**

`services/notification-service/app/notification_store.py`:

```python
import json
import uuid
from datetime import datetime
from redis.asyncio import Redis
from app.config import settings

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
            "created_at": datetime.utcnow().isoformat(),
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
```

- [ ] **Step 4: Write failing test for NotificationStore**

`services/notification-service/tests/test_notification_store.py`:

```python
import pytest
import pytest_asyncio
import fakeredis.aioredis
from app.notification_store import NotificationStore


@pytest_asyncio.fixture
async def store():
    redis = fakeredis.aioredis.FakeRedis()
    return NotificationStore(redis)


@pytest.mark.asyncio
async def test_add_and_get_notification(store):
    await store.add_notification("user-1", "Order Placed", "Your order was placed", "order-1")
    notifications = await store.get_notifications("user-1")

    assert len(notifications) == 1
    assert notifications[0]["title"] == "Order Placed"
    assert notifications[0]["order_id"] == "order-1"
    assert notifications[0]["read"] is False


@pytest.mark.asyncio
async def test_mark_read(store):
    await store.add_notification("user-1", "Title", "Msg", "order-1")
    notifications = await store.get_notifications("user-1")
    notif_id = notifications[0]["id"]

    await store.mark_read("user-1", [notif_id])
    updated = await store.get_notifications("user-1")

    assert updated[0]["read"] is True


@pytest.mark.asyncio
async def test_multiple_notifications_ordered_newest_first(store):
    await store.add_notification("user-1", "First", "Msg1", "order-1")
    await store.add_notification("user-1", "Second", "Msg2", "order-2")
    notifications = await store.get_notifications("user-1")

    assert len(notifications) == 2
    assert notifications[0]["title"] == "Second"
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
cd services/notification-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest tests/ -v
```

Expected: All 3 tests PASS.

- [ ] **Step 6: Create consumer.py**

`services/notification-service/app/consumer.py`:

```python
import asyncio
import json
import logging
from aiokafka import AIOKafkaConsumer
from app.config import settings
from app.notification_store import NotificationStore

logger = logging.getLogger(__name__)

EVENT_MESSAGES = {
    "ORDER_PLACED": ("Order Placed", "Your order has been placed successfully!"),
    "ORDER_CONFIRMED": ("Order Confirmed", "The restaurant has confirmed your order."),
    "ORDER_PREPARING": ("Preparing", "Your food is being prepared."),
    "ORDER_OUT_FOR_DELIVERY": ("On Its Way", "Your order is out for delivery!"),
    "ORDER_DELIVERED": ("Delivered", "Your order has been delivered. Enjoy!"),
    "ORDER_CANCELLED": ("Cancelled", "Your order has been cancelled."),
}


async def start_consumer(store: NotificationStore):
    consumer = AIOKafkaConsumer(
        settings.kafka_topic,
        bootstrap_servers=settings.kafka_bootstrap_servers,
        group_id=settings.kafka_group_id,
        value_deserializer=lambda m: json.loads(m.decode("utf-8")),
        auto_offset_reset="earliest",
    )
    await consumer.start()
    logger.info("Kafka consumer started on topic: %s", settings.kafka_topic)

    try:
        async for msg in consumer:
            try:
                event = msg.value
                event_type = event.get("eventType", "")
                user_id = event.get("userId", "")
                order_id = event.get("orderId", "")

                if event_type in EVENT_MESSAGES and user_id:
                    title, message = EVENT_MESSAGES[event_type]
                    await store.add_notification(user_id, title, message, order_id)
                    logger.info("Notification created: %s for user %s", title, user_id)
            except Exception as e:
                logger.error("Error processing message: %s", e)
    finally:
        await consumer.stop()
```

- [ ] **Step 7: Create routes.py**

`services/notification-service/app/routes.py`:

```python
from fastapi import APIRouter, Header
from pydantic import BaseModel
from app.notification_store import NotificationStore

router = APIRouter(prefix="/api/notifications", tags=["notifications"])

store_instance: NotificationStore = None


def set_store(store: NotificationStore):
    global store_instance
    store_instance = store


class MarkReadRequest(BaseModel):
    ids: list[str]


@router.get("")
async def get_notifications(x_user_id: str = Header()):
    notifications = await store_instance.get_notifications(x_user_id)
    return notifications


@router.post("/mark-read")
async def mark_read(request: MarkReadRequest, x_user_id: str = Header()):
    await store_instance.mark_read(x_user_id, request.ids)
    return {"status": "ok"}
```

- [ ] **Step 8: Create main.py**

`services/notification-service/app/main.py`:

```python
import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI
from redis.asyncio import from_url
from app.config import settings
from app.consumer import start_consumer
from app.notification_store import NotificationStore
from app.routes import router, set_store


@asynccontextmanager
async def lifespan(app: FastAPI):
    redis = from_url(settings.redis_url)
    store = NotificationStore(redis)
    set_store(store)

    consumer_task = asyncio.create_task(start_consumer(store))
    yield
    consumer_task.cancel()
    await redis.close()


app = FastAPI(title="FoodHub Notification Service", lifespan=lifespan)
app.include_router(router)


@app.get("/health")
async def health():
    return {"status": "UP"}
```

- [ ] **Step 9: Create Dockerfile**

`services/notification-service/Dockerfile`:

```dockerfile
FROM python:3.11-slim AS base
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

FROM base AS production
COPY . .
EXPOSE 8084
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8084"]
```

`services/notification-service/.dockerignore`:

```
__pycache__/
.venv/
venv/
.pytest_cache/
*.pyc
```

`services/notification-service/app/__init__.py`: empty file.
`services/notification-service/tests/__init__.py`: empty file.

- [ ] **Step 10: Add to docker-compose.yml**

```yaml
  notification-service:
    build:
      context: ./services/notification-service
      dockerfile: Dockerfile
    container_name: foodhub-notification-service
    environment:
      NOTIFICATION_KAFKA_BOOTSTRAP_SERVERS: kafka:9092
      NOTIFICATION_KAFKA_TOPIC: order-events
      NOTIFICATION_REDIS_URL: redis://redis:6379
    ports:
      - "8084:8084"
    depends_on:
      kafka:
        condition: service_healthy
      redis:
        condition: service_healthy
    healthcheck:
      test: ["CMD-SHELL", "curl -f http://localhost:8084/health || exit 1"]
      interval: 15s
      timeout: 5s
      retries: 5
    networks:
      - foodhub-network
```

- [ ] **Step 11: Commit**

```bash
git add .
git commit -m "feat(notification-service): Kafka consumer, Redis notification storage, API endpoints"
```

---
