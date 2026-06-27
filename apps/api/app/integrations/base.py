"""Provider interface for external integrations (§5). Concrete clients
(YouTube/Teller/Finnhub/CoinGecko/TikTok) implement this so they're swappable."""
from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any


class IntegrationProvider(ABC):
    name: str

    @abstractmethod
    def is_configured(self) -> bool:
        """True when the required API keys/credentials are present."""

    @abstractmethod
    def fetch(self, account_ref: str, **kwargs: Any) -> dict:
        """Pull normalized data for a connected account."""
