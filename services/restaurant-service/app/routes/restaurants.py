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
