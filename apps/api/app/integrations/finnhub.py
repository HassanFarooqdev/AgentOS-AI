"""Finnhub stocks (free 60 cpm) client (§5). Stub implementing the provider interface — wire
the real HTTP calls in Phase 1/2. Reads FINNHUB_API_KEY from settings."""
from __future__ import annotations

from typing import Any

from app.core.config import settings
from app.integrations.base import IntegrationProvider


class FinnhubProvider(IntegrationProvider):
    name = "finnhub"

    def is_configured(self) -> bool:
        return bool(getattr(settings, "FINNHUB_API_KEY".lower(), ""))

    def fetch(self, account_ref: str, **kwargs: Any) -> dict:
        if not self.is_configured():
            return {"provider": self.name, "configured": False, "data": {}}
        raise NotImplementedError("Finnhub stocks (free 60 cpm) fetch not implemented yet")
