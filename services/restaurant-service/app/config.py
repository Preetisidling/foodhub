from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    mongodb_url: str = "mongodb://foodhub:foodhub_pass@localhost:27017"
    database_name: str = "restaurantdb"
    kafka_bootstrap_servers: str = "localhost:9094"
    jwt_secret: str = "my-super-secret-key-that-is-at-least-256-bits-long-for-hs256"
    service_port: int = 8082

    class Config:
        env_prefix = "RESTAURANT_"


settings = Settings()
