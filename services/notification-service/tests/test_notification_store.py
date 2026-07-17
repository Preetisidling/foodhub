import pytest
import pytest_asyncio
import fakeredis.aioredis
from app.notification_store import NotificationStore


@pytest_asyncio.fixture
async def store():
    redis = fakeredis.aioredis.FakeRedis()
    return NotificationStore(redis)


@pytest.mark.asyncio
async def test_add_and_get_notification(store):
    await store.add_notification("user-1", "Order Placed", "Your order was placed", "order-1")
    notifications = await store.get_notifications("user-1")

    assert len(notifications) == 1
    assert notifications[0]["title"] == "Order Placed"
    assert notifications[0]["order_id"] == "order-1"
    assert notifications[0]["read"] is False


@pytest.mark.asyncio
async def test_mark_read(store):
    await store.add_notification("user-1", "Title", "Msg", "order-1")
    notifications = await store.get_notifications("user-1")
    notif_id = notifications[0]["id"]

    await store.mark_read("user-1", [notif_id])
    updated = await store.get_notifications("user-1")

    assert updated[0]["read"] is True


@pytest.mark.asyncio
async def test_multiple_notifications_ordered_newest_first(store):
    await store.add_notification("user-1", "First", "Msg1", "order-1")
    await store.add_notification("user-1", "Second", "Msg2", "order-2")
    notifications = await store.get_notifications("user-1")

    assert len(notifications) == 2
    assert notifications[0]["title"] == "Second"
