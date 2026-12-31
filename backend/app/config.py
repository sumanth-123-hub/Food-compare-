import os
from functools import lru_cache


class Settings:
    def __init__(self) -> None:
        self.app_name: str = os.getenv("APP_NAME", "FoodCompare API")
        self.app_version: str = os.getenv("APP_VERSION", "1.0.0")
        self.database_url: str = os.getenv("DATABASE_URL", "sqlite:///./food_compare.db")
        raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
        self.cors_origins: list[str] = [o.strip() for o in raw_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
