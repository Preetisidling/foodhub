# Notification Service

Consumes order lifecycle events from Kafka and creates in-app notifications for users.

## What It Does

- **Kafka Consumer** — Listens to the `order-events` topic and translates events into user-friendly notifications
- **Notification Storage** — Stores notifications in Redis (lightweight, no DB needed) with 7-day TTL
- **Read/Unread Tracking** — Users can mark notifications as read
- **Polling API** — Simple REST endpoint for the frontend to fetch notifications

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Language | Python 3.11 |
| Framework | FastAPI |
| Messaging | aiokafka (async Kafka consumer) |
| Storage | Redis (async via redis-py) |
| Validation | Pydantic v2 |

## API Endpoints

| Method | Endpoint | Header | Description |
|--------|----------|--------|-------------|
| GET | `/api/notifications` | X-User-Id | Get user's notifications (newest first, max 50) |
| POST | `/api/notifications/mark-read` | X-User-Id | Mark notifications as read |
| GET | `/health` | — | Health check |

### Mark-Read Request Body

```json
{
  "ids": ["notification-uuid-1", "notification-uuid-2"]
}
```

## Architecture

```
┌────────────────┐     ┌──────────────────┐     ┌───────────┐
│  Order Service │────▶│  Kafka           │────▶│ Consumer  │
│  (producer)    │     │  order-events    │     │ (aiokafka)│
└────────────────┘     └──────────────────┘     └─────┬─────┘
                                                      │
                                                      ▼
┌────────────────┐                              ┌───────────┐
│  Frontend      │◀────────────────────────────▶│   Redis   │
│  (polls API)   │     GET /api/notifications   │  (storage)│
└────────────────┘                              └───────────┘
```

## Event-to-Notification Mapping

| Kafka Event Type | Notification Title | Message |
|-----------------|-------------------|---------|
| ORDER_PLACED | Order Placed | Your order has been placed successfully! |
| ORDER_CONFIRMED | Order Confirmed | The restaurant has confirmed your order. |
| ORDER_PREPARING | Preparing | Your food is being prepared. |
| ORDER_OUT_FOR_DELIVERY | On Its Way | Your order is out for delivery! |
| ORDER_DELIVERED | Delivered | Your order has been delivered. Enjoy! |
| ORDER_CANCELLED | Cancelled | Your order has been cancelled. |

## Notification Data Model (Redis)

Stored as a JSON list at key `notifications:{userId}`:

```json
{
  "id": "uuid",
  "title": "Order Confirmed",
  "message": "The restaurant has confirmed your order.",
  "order_id": "order-uuid",
  "read": false,
  "created_at": "2026-07-08T10:30:00.000000"
}
```

## Project Structure

```
app/
├── __init__.py
├── main.py                # FastAPI app with lifespan (starts Kafka consumer)
├── config.py              # Pydantic settings (env vars)
├── consumer.py            # Kafka consumer — maps events to notifications
├── notification_store.py  # Redis operations (add, get, mark-read)
└── routes.py              # REST API endpoints
tests/
├── __init__.py
└── test_notification_store.py  # Tests with fakeredis
```

## Configuration

All config via environment variables (prefix: `NOTIFICATION_`):

| Variable | Default | Description |
|----------|---------|-------------|
| `NOTIFICATION_KAFKA_BOOTSTRAP_SERVERS` | localhost:9094 | Kafka broker addresses |
| `NOTIFICATION_KAFKA_TOPIC` | order-events | Topic to consume |
| `NOTIFICATION_KAFKA_GROUP_ID` | notification-service-group | Consumer group |
| `NOTIFICATION_REDIS_URL` | redis://localhost:6379 | Redis connection URL |

## Running

```bash
# Via Docker Compose (from project root)
docker compose up notification-service

# Runs on port 8084
```

## Tests

```bash
cd services/notification-service
pip install -r requirements.txt
pytest tests/ -v
```

Tests use fakeredis (no external dependencies needed). All 3 tests pass.
