from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.database import connect_db, close_db
from app.routes.restaurants import router as restaurants_router
from app.routes.menu import router as menu_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    yield
    await close_db()


app = FastAPI(title="FoodHub Restaurant Service", lifespan=lifespan)
app.include_router(restaurants_router)
app.include_router(menu_router)


@app.get("/health")
async def health():
    return {"status": "UP"}
