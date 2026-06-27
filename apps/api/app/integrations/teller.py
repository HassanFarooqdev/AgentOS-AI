"""Teller bank data (free dev: 100 connections) client (§5). Stub implementing the provider interface — wire
the real HTTP calls in Phase 1/2. Reads TELLER_APPLICATION_ID from settings."""
from __future__ import annotations

from typing import Any

from app.core.config import settings
from app.integrations.base import IntegrationProvider


class TellerProvider(IntegrationProvider):
    name = "teller"

    def is_configured(self) -> bool:
        return bool(getattr(settings, "TELLER_APPLICATION_ID".lower(), ""))

    def fetch(self, account_ref: str, **kwargs: Any) -> dict:
        if not self.is_configured():
            return {"provider": self.name, "configured": False, "data": {}}
        raise NotImplementedError("Teller bank data (free dev: 100 connections) fetch not implemented yet")
