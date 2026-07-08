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
