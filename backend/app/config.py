"""
应用配置 — pydantic-settings 从环境变量 / .env 加载
"""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # — 数据库 — (本地开发用 SQLite，生产用 PostgreSQL)
    DATABASE_URL: str = "sqlite:///./ilearn.db"

    # — ChromaDB —
    CHROMA_HOST: str = "localhost"
    CHROMA_PORT: int = 8001

    # — Redis —
    REDIS_URL: str = "redis://localhost:6379"
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"

    # — JWT —
    JWT_SECRET: str = "dev-secret-change-me"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # — LLM —
    LLM_API_KEY: Optional[str] = None
    LLM_BASE_URL: str = "https://api.openai.com/v1"
    LLM_MODEL: str = "gpt-4o"
    LLM_PROVIDER: str = "openai"

    # — Lean —
    LEAN_API_URL: str = "http://localhost:8003"
    LEAN_MOCK: bool = True
    LEAN_TIMEOUT: int = 30

    # — RAG —
    EMBEDDING_MODEL: str = "paraphrase-multilingual-mpnet-base-v2"
    RAG_TOP_K_LECTURES: int = 5
    RAG_TOP_K_NOTES: int = 3
    RAG_SIM_THRESHOLD_LECTURES: float = 0.6
    RAG_SIM_THRESHOLD_NOTES: float = 0.5
    RAG_MAX_CONTEXT_TOKENS: int = 3000

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
