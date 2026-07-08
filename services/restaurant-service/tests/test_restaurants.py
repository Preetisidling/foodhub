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
