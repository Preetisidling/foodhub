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
