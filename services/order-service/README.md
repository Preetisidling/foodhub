# Order Service

Handles shopping cart management, order placement, and order lifecycle tracking for the FoodHub platform.

## What It Does

- **Cart Management** — Add/remove items, view cart, clear cart (stored in Redis with 24-hour TTL)
- **Order Placement** — Converts cart contents into a persisted order, clears the cart
- **Order Status Tracking** — Tracks orders through: PLACED → CONFIRMED → PREPARING → OUT_FOR_DELIVERY → DELIVERED (or CANCELLED)
- **Event Publishing** — Publishes lifecycle events to Kafka on every state transition

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Language | Java 17 |
| Framework | Spring Boot 3.2 |
| Database | PostgreSQL 15 (database: `orderdb`) |
| Cache | Redis 7 (cart storage) |
| Messaging | Apache Kafka (topic: `order-events`) |
| ORM | Spring Data JPA / Hibernate |

## API Endpoints

### Cart (Redis-backed, ephemeral)
| Method | Endpoint | Header | Description |
|--------|----------|--------|-------------|
| POST | `/api/cart/items` | X-User-Id | Add item to cart |
| GET | `/api/cart` | X-User-Id | Get current cart |
| DELETE | `/api/cart/items/{itemId}` | X-User-Id | Remove item from cart |
| DELETE | `/api/cart` | X-User-Id | Clear entire cart |

### Orders (PostgreSQL-backed, persistent)
| Method | Endpoint | Header | Description |
|--------|----------|--------|-------------|
| POST | `/api/orders` | X-User-Id | Place order from cart |
| PATCH | `/api/orders/{id}/status` | — | Update order status |
| GET | `/api/orders/{id}` | — | Get order details |
| GET | `/api/orders` | X-User-Id | Get user's order history |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/actuator/health` | Health check |

## Architecture

```
┌─────────────┐     ┌───────────┐     ┌────────────┐
│   Client    │────▶│ Cart API  │────▶│   Redis    │
└─────────────┘     └───────────┘     └────────────┘
       │
       ▼
┌─────────────┐     ┌───────────┐     ┌────────────┐
│ Place Order │────▶│ OrderSvc  │────▶│ PostgreSQL │
└─────────────┘     └─────┬─────┘     └────────────┘
                          │
                          ▼
                    ┌───────────┐
                    │   Kafka   │  topic: order-events
                    └───────────┘
```

## Kafka Events

Published to `order-events` topic on every status change:

```json
{
  "eventId": "uuid",
  "eventType": "ORDER_PLACED",
  "orderId": "uuid",
  "userId": "user-1",
  "restaurantId": "rest-1",
  "items": [{ "itemId": "...", "itemName": "Pizza", "quantity": 2, "price": 12.0 }],
  "totalAmount": 24.0,
  "status": "PLACED",
  "timestamp": "2026-07-08T10:30:00"
}
```

Event types: `ORDER_PLACED`, `ORDER_CONFIRMED`, `ORDER_PREPARING`, `ORDER_OUT_FOR_DELIVERY`, `ORDER_DELIVERED`, `ORDER_CANCELLED`

## Project Structure

```
src/main/java/com/foodhub/orderservice/
├── config/
│   └── RedisConfig.java           # Redis template with JSON serialization
├── controller/
│   ├── CartController.java        # Cart REST endpoints
│   └── OrderController.java       # Order REST endpoints
├── dto/
│   ├── CartItem.java              # Cart item with validation
│   ├── CartRequest.java           # Add-to-cart request
│   ├── CartResponse.java          # Cart with items + total
│   ├── OrderEvent.java            # Kafka event payload
│   ├── OrderResponse.java         # Order API response
│   └── OrderStatusUpdate.java     # Status change request
├── entity/
│   ├── Order.java                 # JPA entity (orders table)
│   ├── OrderItem.java             # JPA entity (order_items table)
│   └── OrderStatus.java           # Status enum
├── repository/
│   └── OrderRepository.java       # JPA repository
├── service/
│   ├── CartService.java           # Redis hash operations for cart
│   ├── OrderService.java          # Order placement & status management
│   └── OrderEventProducer.java    # Kafka publisher
└── OrderServiceApplication.java
```

## Configuration

All config via environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_HOST` | localhost | PostgreSQL host |
| `DB_PORT` | 5432 | PostgreSQL port |
| `DB_USER` | foodhub | Database username |
| `DB_PASSWORD` | foodhub_pass | Database password |
| `REDIS_HOST` | localhost | Redis host |
| `REDIS_PORT` | 6379 | Redis port |
| `KAFKA_BOOTSTRAP_SERVERS` | localhost:9094 | Kafka broker addresses |

## Running

```bash
# Via Docker Compose (from project root)
docker compose up order-service

# Runs on port 8083
```

## Tests

```bash
cd services/order-service
mvn test -Dspring.profiles.active=test
```

Tests use Mockito for Redis/Kafka (unit tests) and H2 for JPA (no external dependencies needed).
