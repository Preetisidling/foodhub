import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI
from redis.asyncio import from_url
from app.config import settings
from app.consumer import start_consumer
from app.notification_store import NotificationStore
from app.routes import router, set_store


@asynccontextmanager
async def lifespan(app: FastAPI):
    redis = from_url(settings.redis_url)
    store = NotificationStore(redis)
    set_store(store)

    consumer_task = asyncio.create_task(start_consumer(redis, store))
    yield
    consumer_task.cancel()
    await redis.close()


app = FastAPI(title="FoodHub Notification Service", lifespan=lifespan)
app.include_router(router)


@app.get("/health")
async def health():
    return {"status": "UP"}
