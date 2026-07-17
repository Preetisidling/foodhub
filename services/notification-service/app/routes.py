from fastapi import APIRouter, Header
from pydantic import BaseModel
from app.notification_store import NotificationStore

router = APIRouter(prefix="/api/notifications", tags=["notifications"])

store_instance: NotificationStore = None


def set_store(store: NotificationStore):
    global store_instance
    store_instance = store


class MarkReadRequest(BaseModel):
    ids: list[str]


@router.get("")
async def get_notifications(x_user_id: str = Header()):
    notifications = await store_instance.get_notifications(x_user_id)
    return notifications


@router.post("/mark-read")
async def mark_read(request: MarkReadRequest, x_user_id: str = Header()):
    await store_instance.mark_read(x_user_id, request.ids)
    return {"status": "ok"}
