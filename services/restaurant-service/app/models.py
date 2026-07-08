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
