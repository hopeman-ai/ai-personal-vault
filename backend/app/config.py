from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://vault:vault_secret@localhost:5432/ai_vault"
    anthropic_api_key: str = ""
    openai_api_key: str = ""
    backend_cors_origins: str = "http://localhost:3000"
    embedding_model: str = "text-embedding-3-small"
    embedding_dim: int = 1536
    claude_model: str = "claude-sonnet-4-20250514"

    model_config = {"env_file": ".env", "extra": "ignore"}


@lru_cache
def get_settings() -> Settings:
    return Settings()
