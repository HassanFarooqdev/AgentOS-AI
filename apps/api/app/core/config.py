"""Application settings — loaded from environment / .env (see repo-root .env.example)."""
from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", case_sensitive=False)

    # ── Core ──
    app_name: str = "AgentOS AI"
    node_env: str = "development"
    app_url: str = "http://localhost:3000"
    api_url: str = "http://localhost:8000"

    # ── Database ──
    # Defaults to a zero-config local SQLite DB so the project runs out of the box.
    # In production set DATABASE_URL to your Supabase/Neon Postgres URL.
    database_url: str = "sqlite:///./agentos.db"

    # ── Auth ──
    jwt_secret: str = "change_me_to_a_long_random_string"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7  # 7 days

    # ── LLM providers (optional — agents fall back to rule-based reasoning if absent) ──
    google_api_key: str = ""
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    deepseek_api_key: str = ""
    default_worker_model: str = "gemini-2.5-flash-lite"
    default_orchestrator_model: str = "claude-haiku-4-5"
    llm_daily_action_cap_free: int = 10

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")

    @property
    def llm_enabled(self) -> bool:
        """True when at least one real provider key is configured."""
        return any(
            [self.google_api_key, self.openai_api_key, self.anthropic_api_key, self.deepseek_api_key]
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
