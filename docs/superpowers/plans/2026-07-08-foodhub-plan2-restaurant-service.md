# FoodHub Plan 2: Restaurant Service

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Restaurant Service — a Python FastAPI app with MongoDB for restaurant and menu management (CRUD, search, filtering).

**Architecture:** FastAPI service with Motor (async MongoDB driver). Restaurants contain nested menu categories and items. Search by cuisine, location, and rating. Publishes to `restaurant-events` Kafka topic when menu availability changes.

**Tech Stack:** Python 3.11, FastAPI 0.104+, Motor (async MongoDB), Pydantic v2, Apache Kafka (aiokafka)

## Global Constraints

- Python 3.11, FastAPI 0.104+
- MongoDB 7 via Motor async driver
- Pydantic v2 for validation and serialization
- All config via environment variables (pydantic-settings)
- Docker multi-stage build
- Tests with pytest + httpx (async)

---

### Task 1: Restaurant Service — Project Setup + Models

**Files:**
- Create: `services/restaurant-service/requirements.txt`
- Create: `services/restaurant-service/app/__init__.py`
- Create: `services/restaurant-service/app/main.py`
- Create: `services/restaurant-service/app/config.py`
- Create: `services/restaurant-service/app/models.py`
- Create: `services/restaurant-service/app/database.py`
- Create: `services/restaurant-service/Dockerfile`
- Create: `services/restaurant-service/.dockerignore`

**Interfaces:**
- Consumes: MongoDB on `foodhub-network:27017`
- Produces:
  - Pydantic models: `Restaurant`, `MenuItem`, `MenuCategory`
  - `get_database()` async dependency returning Motor database handle
  - FastAPI app running on port 8082

- [ ] **Step 1: Create requirements.txt**

```
fastapi==0.104.1
uvicorn[standard]==0.24.0
motor==3.3.2
pydantic==2.5.3
pydantic-settings==2.1.0
aiokafka==0.10.0
python-jose[cryptography]==3.3.0
httpx==0.25.2
pytest==7.4.4
pytest-asyncio==0.23.3
```

- [ ] **Step 2: Create config.py**

`services/restaurant-service/app/config.py`:

```python
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    mongodb_url: str = "mongodb://foodhub:foodhub_pass@localhost:27017"
    database_name: str = "restaurantdb"
    kafka_bootstrap_servers: str = "localhost:9094"
    jwt_secret: str = "my-super-secret-key-that-is-at-least-256-bits-long-for-hs256"
    service_port: int = 8082

    class Config:
        env_prefix = "RESTAURANT_"


settings = Settings()
```

- [ ] **Step 3: Create models.py**

`services/restaurant-service/app/models.py`:

```python
from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class CuisineType(str, Enum):
    ITALIAN = "italian"
    CHINESE = "chinese"
    INDIAN = "indian"
    MEXICAN = "mexican"
    JAPANESE = "japanese"
    AMERICAN = "american"
    THAI = "thai"
    OTHER = "other"


class MenuItem(BaseModel):
    id: str = Field(default_factory=lambda: str(__import__("uuid").uuid4()))
    name: str
    description: str = ""
    price: float = Field(gt=0)
    available: bool = True
    image_url: str = ""


class MenuCategory(BaseModel):
    name: str
    items: list[MenuItem] = []


class RestaurantBase(BaseModel):
    name: str
    description: str = ""
    cuisine: CuisineType
    address: str
    city: str
    phone: str
    rating: float = Field(default=0.0, ge=0, le=5)
    opening_hours: str = ""
    image_url: str = ""
    owner_id: str


class RestaurantCreate(RestaurantBase):
    pass


class RestaurantUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    cuisine: Optional[CuisineType] = None
    address: Optional[str] = None
    city: Optional[str] = None
    phone: Optional[str] = None
    opening_hours: Optional[str] = None
    image_url: Optional[str] = None


class RestaurantInDB(RestaurantBase):
    id: str = Field(alias="_id")
    menu: list[MenuCategory] = []
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True


class RestaurantResponse(BaseModel):
    id: str
    name: str
    description: str
    cuisine: CuisineType
    address: str
    city: str
    phone: str
    rating: float
    opening_hours: str
    image_url: str
    owner_id: str
    menu: list[MenuCategory]
    is_active: bool
    created_at: datetime
    updated_at: datetime
```

- [ ] **Step 4: Create database.py**

`services/restaurant-service/app/database.py`:

```python
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.config import settings

client: AsyncIOMotorClient = None


async def connect_db():
    global client
    client = AsyncIOMotorClient(settings.mongodb_url)


async def close_db():
    global client
    if client:
        client.close()


def get_database() -> AsyncIOMotorDatabase:
    return client[settings.database_name]
```

- [ ] **Step 5: Create main.py**

`services/restaurant-service/app/main.py`:

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.database import connect_db, close_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    yield
    await close_db()


app = FastAPI(title="FoodHub Restaurant Service", lifespan=lifespan)


@app.get("/health")
async def health():
    return {"status": "UP"}
```

- [ ] **Step 6: Create Dockerfile**

`services/restaurant-service/Dockerfile`:

```dockerfile
FROM python:3.11-slim AS base
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

FROM base AS production
COPY . .
EXPOSE 8082
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8082"]
```

`services/restaurant-service/.dockerignore`:

```
__pycache__/
.venv/
venv/
.pytest_cache/
*.pyc
```

- [ ] **Step 7: Create `__init__.py`**

`services/restaurant-service/app/__init__.py`: empty file.

- [ ] **Step 8: Verify it runs locally**

```bash
cd services/restaurant-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8082 &
curl http://localhost:8082/health
kill %1
```

Expected: `{"status":"UP"}`

- [ ] **Step 9: Commit**

```bash
git add services/restaurant-service/
git commit -m "feat(restaurant-service): project setup with FastAPI, models, and MongoDB connection"
```

---

### Task 2: Restaurant Service — CRUD Routes + Tests

**Files:**
- Create: `services/restaurant-service/app/routes/__init__.py`
- Create: `services/restaurant-service/app/routes/restaurants.py`
- Create: `services/restaurant-service/app/routes/menu.py`
- Create: `services/restaurant-service/tests/__init__.py`
- Create: `services/restaurant-service/tests/conftest.py`
- Create: `services/restaurant-service/tests/test_restaurants.py`
- Create: `services/restaurant-service/tests/test_menu.py`

**Interfaces:**
- Consumes: `RestaurantCreate`, `RestaurantUpdate`, `MenuItem`, `MenuCategory`, `get_database()`
- Produces:
  - `POST /api/restaurants` → RestaurantResponse
  - `GET /api/restaurants` → list[RestaurantResponse] (with query params: cuisine, city, min_rating)
  - `GET /api/restaurants/{id}` → RestaurantResponse
  - `PUT /api/restaurants/{id}` → RestaurantResponse
  - `DELETE /api/restaurants/{id}` → 204
  - `POST /api/restaurants/{id}/menu/categories` → MenuCategory
  - `POST /api/restaurants/{id}/menu/categories/{name}/items` → MenuItem
  - `PUT /api/restaurants/{id}/menu/items/{item_id}` → MenuItem
  - `DELETE /api/restaurants/{id}/menu/items/{item_id}` → 204

- [ ] **Step 1: Write failing tests**

`services/restaurant-service/tests/conftest.py`:

```python
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from mongomock_motor import AsyncMongoMockClient
from app.main import app
from app import database


@pytest_asyncio.fixture
async def client():
    mock_client = AsyncMongoMockClient()
    database.client = mock_client

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
```

Add `mongomock-motor==0.0.21` to `requirements.txt`.

`services/restaurant-service/tests/test_restaurants.py`:

```python
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_restaurant(client: AsyncClient):
    payload = {
        "name": "Pizza Palace",
        "description": "Best pizza in town",
        "cuisine": "italian",
        "address": "123 Main St",
        "city": "New York",
        "phone": "555-0100",
        "owner_id": "owner-uuid-1"
    }
    response = await client.post("/api/restaurants", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Pizza Palace"
    assert data["cuisine"] == "italian"
    assert "id" in data


@pytest.mark.asyncio
async def test_get_restaurants_filter_by_cuisine(client: AsyncClient):
    for name, cuisine in [("Italian Place", "italian"), ("Chinese Place", "chinese")]:
        await client.post("/api/restaurants", json={
            "name": name, "cuisine": cuisine, "address": "Addr",
            "city": "NYC", "phone": "555", "owner_id": "owner1"
        })

    response = await client.get("/api/restaurants", params={"cuisine": "italian"})
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["cuisine"] == "italian"


@pytest.mark.asyncio
async def test_get_restaurant_by_id(client: AsyncClient):
    create_resp = await client.post("/api/restaurants", json={
        "name": "Test Restaurant", "cuisine": "indian", "address": "Addr",
        "city": "Mumbai", "phone": "555", "owner_id": "owner1"
    })
    restaurant_id = create_resp.json()["id"]

    response = await client.get(f"/api/restaurants/{restaurant_id}")
    assert response.status_code == 200
    assert response.json()["name"] == "Test Restaurant"


@pytest.mark.asyncio
async def test_get_nonexistent_restaurant_returns_404(client: AsyncClient):
    response = await client.get("/api/restaurants/nonexistent-id")
    assert response.status_code == 404
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd services/restaurant-service
source .venv/bin/activate
pytest tests/test_restaurants.py -v
```

Expected: FAIL — routes don't exist.

- [ ] **Step 3: Implement restaurant routes**

`services/restaurant-service/app/routes/__init__.py`: empty file.

`services/restaurant-service/app/routes/restaurants.py`:

```python
from datetime import datetime
from uuid import uuid4
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from app.database import get_database
from app.models import (
    RestaurantCreate, RestaurantUpdate, RestaurantResponse, CuisineType
)

router = APIRouter(prefix="/api/restaurants", tags=["restaurants"])


@router.post("", status_code=201, response_model=RestaurantResponse)
async def create_restaurant(restaurant: RestaurantCreate):
    db = get_database()
    doc = restaurant.model_dump()
    doc["_id"] = str(uuid4())
    doc["menu"] = []
    doc["is_active"] = True
    doc["created_at"] = datetime.utcnow()
    doc["updated_at"] = datetime.utcnow()
    await db.restaurants.insert_one(doc)
    doc["id"] = doc.pop("_id")
    return doc


@router.get("", response_model=list[RestaurantResponse])
async def list_restaurants(
    cuisine: Optional[CuisineType] = None,
    city: Optional[str] = None,
    min_rating: Optional[float] = Query(None, ge=0, le=5),
):
    db = get_database()
    query = {"is_active": True}
    if cuisine:
        query["cuisine"] = cuisine.value
    if city:
        query["city"] = {"$regex": city, "$options": "i"}
    if min_rating is not None:
        query["rating"] = {"$gte": min_rating}

    cursor = db.restaurants.find(query)
    results = []
    async for doc in cursor:
        doc["id"] = doc.pop("_id")
        results.append(doc)
    return results


@router.get("/{restaurant_id}", response_model=RestaurantResponse)
async def get_restaurant(restaurant_id: str):
    db = get_database()
    doc = await db.restaurants.find_one({"_id": restaurant_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    doc["id"] = doc.pop("_id")
    return doc


@router.put("/{restaurant_id}", response_model=RestaurantResponse)
async def update_restaurant(restaurant_id: str, update: RestaurantUpdate):
    db = get_database()
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()

    result = await db.restaurants.find_one_and_update(
        {"_id": restaurant_id},
        {"$set": update_data},
        return_document=True,
    )
    if not result:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    result["id"] = result.pop("_id")
    return result


@router.delete("/{restaurant_id}", status_code=204)
async def delete_restaurant(restaurant_id: str):
    db = get_database()
    result = await db.restaurants.delete_one({"_id": restaurant_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Restaurant not found")
```

- [ ] **Step 4: Register routes in main.py**

Update `services/restaurant-service/app/main.py`:

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.database import connect_db, close_db
from app.routes.restaurants import router as restaurants_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    yield
    await close_db()


app = FastAPI(title="FoodHub Restaurant Service", lifespan=lifespan)
app.include_router(restaurants_router)


@app.get("/health")
async def health():
    return {"status": "UP"}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
pytest tests/test_restaurants.py -v
```

Expected: All 4 tests PASS.

- [ ] **Step 6: Write menu tests and implement menu routes**

`services/restaurant-service/tests/test_menu.py`:

```python
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_add_menu_category(client: AsyncClient):
    create_resp = await client.post("/api/restaurants", json={
        "name": "Test", "cuisine": "italian", "address": "A",
        "city": "NYC", "phone": "555", "owner_id": "owner1"
    })
    rid = create_resp.json()["id"]

    response = await client.post(
        f"/api/restaurants/{rid}/menu/categories",
        json={"name": "Appetizers"}
    )
    assert response.status_code == 201
    assert response.json()["name"] == "Appetizers"


@pytest.mark.asyncio
async def test_add_menu_item(client: AsyncClient):
    create_resp = await client.post("/api/restaurants", json={
        "name": "Test", "cuisine": "italian", "address": "A",
        "city": "NYC", "phone": "555", "owner_id": "owner1"
    })
    rid = create_resp.json()["id"]

    await client.post(f"/api/restaurants/{rid}/menu/categories", json={"name": "Mains"})

    response = await client.post(
        f"/api/restaurants/{rid}/menu/categories/Mains/items",
        json={"name": "Pasta", "price": 14.99, "description": "Fresh pasta"}
    )
    assert response.status_code == 201
    assert response.json()["name"] == "Pasta"
    assert response.json()["price"] == 14.99
```

`services/restaurant-service/app/routes/menu.py`:

```python
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.database import get_database
from app.models import MenuItem

router = APIRouter(prefix="/api/restaurants/{restaurant_id}/menu", tags=["menu"])


class CategoryCreate(BaseModel):
    name: str


@router.post("/categories", status_code=201)
async def add_category(restaurant_id: str, category: CategoryCreate):
    db = get_database()
    result = await db.restaurants.find_one_and_update(
        {"_id": restaurant_id},
        {"$push": {"menu": {"name": category.name, "items": []}}},
        return_document=True,
    )
    if not result:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return {"name": category.name, "items": []}


@router.post("/categories/{category_name}/items", status_code=201)
async def add_menu_item(restaurant_id: str, category_name: str, item: MenuItem):
    db = get_database()
    result = await db.restaurants.update_one(
        {"_id": restaurant_id, "menu.name": category_name},
        {"$push": {"menu.$.items": item.model_dump()}},
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Restaurant or category not found")
    return item.model_dump()


@router.delete("/items/{item_id}", status_code=204)
async def delete_menu_item(restaurant_id: str, item_id: str):
    db = get_database()
    result = await db.restaurants.update_one(
        {"_id": restaurant_id},
        {"$pull": {"menu.$[].items": {"id": item_id}}},
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
```

Add menu router to `main.py`:

```python
from app.routes.menu import router as menu_router
app.include_router(menu_router)
```

- [ ] **Step 7: Run all tests**

```bash
pytest tests/ -v
```

Expected: All tests PASS.

- [ ] **Step 8: Add restaurant-service to docker-compose.yml**

```yaml
  restaurant-service:
    build:
      context: ./services/restaurant-service
      dockerfile: Dockerfile
    container_name: foodhub-restaurant-service
    environment:
      RESTAURANT_MONGODB_URL: mongodb://foodhub:foodhub_pass@mongodb:27017
      RESTAURANT_DATABASE_NAME: restaurantdb
      RESTAURANT_KAFKA_BOOTSTRAP_SERVERS: kafka:9092
      RESTAURANT_JWT_SECRET: my-super-secret-key-that-is-at-least-256-bits-long-for-hs256
    ports:
      - "8082:8082"
    depends_on:
      mongodb:
        condition: service_healthy
    healthcheck:
      test: ["CMD-SHELL", "curl -f http://localhost:8082/health || exit 1"]
      interval: 15s
      timeout: 5s
      retries: 5
    networks:
      - foodhub-network
```

- [ ] **Step 9: Commit**

```bash
git add .
git commit -m "feat(restaurant-service): CRUD routes, menu management, tests, Docker integration"
```

---
