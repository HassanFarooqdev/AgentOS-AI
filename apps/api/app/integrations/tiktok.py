"""TikTok API (audit-gated) client (§5). Stub implementing the provider interface — wire
the real HTTP calls in Phase 1/2. Reads TIKTOK_CLIENT_KEY from settings."""
from __future__ import annotations

from typing import Any

from app.core.config import settings
from app.integrations.base import IntegrationProvider


class TiktokProvider(IntegrationProvider):
    name = "tiktok"

    def is_configured(self) -> bool:
        return bool(getattr(settings, "TIKTOK_CLIENT_KEY".lower(), ""))

    def fetch(self, account_ref: str, **kwargs: Any) -> dict:
        if not self.is_configured():
            return {"provider": self.name, "configured": False, "data": {}}
        raise NotImplementedError("TikTok API (audit-gated) fetch not implemented yet")
