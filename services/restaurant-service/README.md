# Restaurant Service

Manages restaurant profiles and their menus for the FoodHub platform.

## What It Does

- **Restaurant CRUD** — Create, list, update, and delete restaurants
- **Menu Management** — Add categories and items to a restaurant's menu
- **Search & Filter** — Filter restaurants by cuisine type, city, or minimum rating
- **Owner-Based** — Each restaurant is linked to an owner (from User Service)

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Language | Python 3.11 |
| Framework | FastAPI |
| Database | MongoDB 7 (database: `restaurantdb`) |
| Driver | Motor (async MongoDB driver) |
| Validation | Pydantic v2 |

## API Endpoints

### Restaurants
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/restaurants` | Create a restaurant |
| GET | `/api/restaurants` | List restaurants (filterable) |
| GET | `/api/restaurants/{id}` | Get restaurant details |
| PUT | `/api/restaurants/{id}` | Update restaurant |
| DELETE | `/api/restaurants/{id}` | Delete restaurant |

**Query Parameters for listing:**
- `cuisine` — Filter by cuisine type (italian, chinese, indian, mexican, japanese, american, thai, other)
- `city` — Filter by city (case-insensitive regex match)
- `min_rating` — Minimum rating (0-5)

### Menu Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/restaurants/{id}/menu/categories` | Add a menu category |
| POST | `/api/restaurants/{id}/menu/categories/{name}/items` | Add item to category |
| DELETE | `/api/restaurants/{id}/menu/items/{item_id}` | Remove a menu item |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |

## Project Structure

```
app/
├── __init__.py
├── main.py            # FastAPI app, lifespan, router registration
├── config.py          # Pydantic settings (env vars)
├── database.py        # MongoDB connection via Motor
├── models.py          # Pydantic models (Restaurant, MenuItem, etc.)
└── routes/
    ├── restaurants.py # Restaurant CRUD endpoints
    └── menu.py        # Menu category & item endpoints
tests/
├── conftest.py        # Test fixtures (async client, mock DB)
├── test_restaurants.py
└── test_menu.py
```

## Data Model

A restaurant document in MongoDB:

```json
{
  "_id": "uuid",
  "name": "Pizza Place",
  "cuisine": "italian",
  "address": "123 Main St",
  "city": "San Francisco",
  "phone": "555-0100",
  "rating": 4.5,
  "owner_id": "user-uuid",
  "is_active": true,
  "menu": [
    {
      "name": "Pizzas",
      "items": [
        { "id": "uuid", "name": "Margherita", "price": 12.99, "available": true }
      ]
    }
  ]
}
```

## Configuration

All config via environment variables (prefix: `RESTAURANT_`):

| Variable | Default | Description |
|----------|---------|-------------|
| `RESTAURANT_MONGODB_URL` | mongodb://foodhub:foodhub_pass@localhost:27017 | MongoDB connection string |
| `RESTAURANT_DATABASE_NAME` | restaurantdb | Database name |
| `RESTAURANT_KAFKA_BOOTSTRAP_SERVERS` | localhost:9094 | Kafka brokers |
| `RESTAURANT_JWT_SECRET` | (dev key) | JWT validation key |

## Running

```bash
# Via Docker Compose (from project root)
docker compose up restaurant-service

# Runs on port 8082
```

## Tests

```bash
cd services/restaurant-service
pip install -r requirements.txt
pytest tests/ -v
```

Tests use httpx AsyncClient with mocked MongoDB (no external dependencies needed).
