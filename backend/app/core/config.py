from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    secret_key: str = "dev-fallback-key-change-in-production-immediately"
    database_url: str = "postgresql://postgres:postgres@db:5432/wallet_db"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    frontend_origin: str = "http://localhost:3000"
    environment: str = "development"

    class Config:
        env_file = ".env"


settings = Settings()
