from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    redis_url: str = "redis://localhost:6379"
    order_events_channel: str = "order-events"
    service_port: int = 8084

    class Config:
        env_prefix = "NOTIFICATION_"


settings = Settings()
