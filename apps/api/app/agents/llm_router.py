"""Central LLM routing + cost control (§12, §13).

Cheap "worker" models for high-volume specialist agents; a stronger
"orchestrator" model only where reasoning matters. Every call is metered into
`ai_usage`. If no provider key is configured the router runs in OFFLINE mode and
returns ``None`` so callers fall back to deterministic, data-driven reasoning —
which keeps the whole project runnable with zero external dependencies.
"""
from __future__ import annotations

import logging

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import AIUsage

log = logging.getLogger("agentos.llm")

MODEL_TIERS = {
    "worker": settings.default_worker_model,        # e.g. gemini-2.5-flash-lite
    "worker_alt": "gpt-5-nano",
    "worker_cheap": "deepseek-v4-flash",
    "orchestrator": settings.default_orchestrator_model,  # e.g. claude-haiku-4-5
}

# Rough public pricing ($ per 1M tokens) for the ai_usage cost estimate (§13).
_PRICE = {
    "gemini-2.5-flash-lite": (0.10, 0.40),
    "gpt-5-nano": (0.05, 0.40),
    "deepseek-v4-flash": (0.14, 0.28),
    "claude-haiku-4-5": (1.00, 5.00),
}


def pick_model(agent: str, complexity: str = "low") -> str:
    """Route to a model tier. Orchestrator/high-complexity get the stronger model."""
    if agent == "orchestrator" or complexity == "high":
        return MODEL_TIERS["orchestrator"]
    return MODEL_TIERS["worker"]


def _estimate_cost(model: str, in_tok: int, out_tok: int) -> float:
    pin, pout = _PRICE.get(model, (0.10, 0.40))
    return round((in_tok / 1_000_000) * pin + (out_tok / 1_000_000) * pout, 6)


def record_usage(
    db: Session, user_id: str, agent: str, model: str, in_tok: int, out_tok: int
) -> None:
    db.add(
        AIUsage(
            user_id=user_id,
            agent=agent,
            model=model,
            input_tokens=in_tok,
            output_tokens=out_tok,
            cost_usd=_estimate_cost(model, in_tok, out_tok),
        )
    )
    db.commit()


def complete(
    *,
    db: Session,
    user_id: str,
    agent: str,
    system: str,
    user: str,
    complexity: str = "low",
    max_tokens: int = 600,
) -> str | None:
    """Run a completion via the routed provider. Returns text, or None if offline.

    Provider is inferred from the chosen model id. Usage is metered regardless.
    """
    model = pick_model(agent, complexity)
    if not settings.llm_enabled:
        return None  # OFFLINE: caller uses rule-based fallback.

    try:
        text, in_tok, out_tok = _dispatch(model, system, user, max_tokens)
    except Exception as exc:  # noqa: BLE001  never let an LLM error break a request
        log.warning("LLM call failed (%s); falling back to rule-based. %s", model, exc)
        return None

    record_usage(db, user_id, agent, model, in_tok, out_tok)
    return text


def _dispatch(model: str, system: str, user: str, max_tokens: int) -> tuple[str, int, int]:
    """Call the right provider based on the model id family."""
    approx_in = (len(system) + len(user)) // 4

    if model.startswith("claude") and settings.anthropic_api_key:
        r = httpx.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": settings.anthropic_api_key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": model,
                "max_tokens": max_tokens,
                "system": system,
                "messages": [{"role": "user", "content": user}],
            },
            timeout=60,
        )
        r.raise_for_status()
        data = r.json()
        text = "".join(b.get("text", "") for b in data.get("content", []))
        usage = data.get("usage", {})
        return text, usage.get("input_tokens", approx_in), usage.get("output_tokens", len(text) // 4)

    if model.startswith("gpt") and settings.openai_api_key:
        return _openai_compatible(
            "https://api.openai.com/v1/chat/completions",
            settings.openai_api_key, model, system, user, max_tokens, approx_in,
        )

    if model.startswith("deepseek") and settings.deepseek_api_key:
        return _openai_compatible(
            "https://api.deepseek.com/v1/chat/completions",
            settings.deepseek_api_key, model, system, user, max_tokens, approx_in,
        )

    if model.startswith("gemini") and settings.google_api_key:
        r = httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            params={"key": settings.google_api_key},
            json={
                "systemInstruction": {"parts": [{"text": system}]},
                "contents": [{"role": "user", "parts": [{"text": user}]}],
                "generationConfig": {"maxOutputTokens": max_tokens},
            },
            timeout=60,
        )
        r.raise_for_status()
        data = r.json()
        text = data["candidates"][0]["content"]["parts"][0]["text"]
        meta = data.get("usageMetadata", {})
        return (
            text,
            meta.get("promptTokenCount", approx_in),
            meta.get("candidatesTokenCount", len(text) // 4),
        )

    # Configured model has no matching key — behave as offline.
    raise RuntimeError(f"no provider key for model {model}")


def _openai_compatible(
    url: str, key: str, model: str, system: str, user: str, max_tokens: int, approx_in: int
) -> tuple[str, int, int]:
    r = httpx.post(
        url,
        headers={"Authorization": f"Bearer {key}", "content-type": "application/json"},
        json={
            "model": model,
            "max_tokens": max_tokens,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
        },
        timeout=60,
    )
    r.raise_for_status()
    data = r.json()
    text = data["choices"][0]["message"]["content"]
    usage = data.get("usage", {})
    return text, usage.get("prompt_tokens", approx_in), usage.get("completion_tokens", len(text) // 4)
