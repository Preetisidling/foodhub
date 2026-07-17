import json
import logging
from redis.asyncio import Redis
from app.config import settings
from app.notification_store import NotificationStore

logger = logging.getLogger(__name__)

EVENT_MESSAGES = {
    "ORDER_PLACED": ("Order Placed", "Your order has been placed successfully!"),
    "ORDER_CONFIRMED": ("Order Confirmed", "The restaurant has confirmed your order."),
    "ORDER_PREPARING": ("Preparing", "Your food is being prepared."),
    "ORDER_OUT_FOR_DELIVERY": ("On Its Way", "Your order is out for delivery!"),
    "ORDER_DELIVERED": ("Delivered", "Your order has been delivered. Enjoy!"),
    "ORDER_CANCELLED": ("Cancelled", "Your order has been cancelled."),
}


async def start_consumer(redis: Redis, store: NotificationStore):
    pubsub = redis.pubsub()
    await pubsub.subscribe(settings.order_events_channel)
    logger.info("Subscribed to Redis channel: %s", settings.order_events_channel)

    try:
        async for message in pubsub.listen():
            if message["type"] != "message":
                continue
            try:
                event = json.loads(message["data"])
                event_type = event.get("eventType", "")
                user_id = event.get("userId", "")
                order_id = event.get("orderId", "")

                if event_type in EVENT_MESSAGES and user_id:
                    title, msg = EVENT_MESSAGES[event_type]
                    await store.add_notification(user_id, title, msg, order_id)
                    logger.info("Notification created: %s for user %s", title, user_id)
            except Exception as e:
                logger.error("Error processing message: %s", e)
    finally:
        await pubsub.unsubscribe(settings.order_events_channel)
        await pubsub.close()
