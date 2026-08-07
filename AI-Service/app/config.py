"""
CardioVision AI - Configuration
"""

from _pytest import outcomes

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    model_config = SettingsConfigDict(env_file=".env", extra="allow")
    
    MODEL_DIR: str = "./ml_models"
    LOG_LEVEL: str = "info"
    WORKERS: int = 2

    # No password in the default - DATABASE_URL must be provided via env/.env.
    DATABASE_URL: str = "postgresql://postgres@localhost:5432/cardiovision"

    # Comma-separated list of allowed origins for CORS.
    CORS_ORIGINS: str = "http://localhost:3000"

    GROQ_API_KEY: str = model_config.model_dump().get("GROQ_API_KEY")


settings = Settings()
