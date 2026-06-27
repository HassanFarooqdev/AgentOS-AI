"""CEO / Orchestrator agent (Agent 1). Reads every specialist's insights and
synthesizes the single prioritized **daily action plan** — the core output of
AgentOS (§4, §12). Uses the orchestrator-tier model when available, with a
deterministic prioritizer as fallback.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.agents.llm_router import complete
from app.agents.memory import remember

AGENT = "orchestrator"
SYSTEM = (
    "You are the CEO agent coordinating specialist finance/hustle/goal agents for a "
    "digital entrepreneur. Synthesize their findings into a short motivating summary "
    "(2-3 sentences) for today. Be specific and prioritized."
)

# Higher = more urgent when ordering focus items.
_SEVERITY_RANK = {"critical": 3, "warning": 2, "info": 1}
_TYPE_RANK = {"alert": 3, "recommendation": 2, "report": 1}


def synthesize(db: Session, user_id: str, insights: list[dict], request: str) -> dict:
    """Return a daily-plan dict: {summary, focus_items, avoid_items}."""
    ranked = sorted(
        insights,
        key=lambda i: (
            _SEVERITY_RANK.get(i.get("severity", "info"), 1),
            _TYPE_RANK.get(i.get("type", "report"), 1),
        ),
        reverse=True,
    )

    focus_items: list[dict] = []
    avoid_items: list[str] = []
    for ins in ranked:
        if ins["severity"] == "critical" or ins["type"] == "alert":
            avoid_items.append(_avoid_from(ins))
        if ins["type"] in ("alert", "recommendation") or ins["severity"] != "info":
            focus_items.append({
                "title": ins["title"],
                "why": ins["body"],
                "agent": ins["agent"],
            })
        if len(focus_items) >= 5:
            break

    # Always give the user at least one concrete focus item.
    if not focus_items and ranked:
        top = ranked[0]
        focus_items.append({"title": top["title"], "why": top["body"], "agent": top["agent"]})
    if not focus_items:
        focus_items.append({
            "title": "Add your finances, hustles and goals",
            "why": "Connect a source or add data so the agents can produce a real plan.",
            "agent": AGENT,
        })

    summary = _summary(db, user_id, insights, request, focus_items)
    remember(db, user_id, AGENT, f"Daily plan: {summary}")
    return {"summary": summary, "focus_items": focus_items, "avoid_items": avoid_items or None}


def _avoid_from(ins: dict) -> str:
    return f"{ins['title']} — address before it compounds."


def _summary(db: Session, user_id: str, insights: list[dict], request: str,
             focus: list[dict]) -> str:
    digest = " | ".join(f"[{i['agent']}/{i['severity']}] {i['title']}" for i in insights[:8])
    text = complete(
        db=db, user_id=user_id, agent=AGENT,
        system=SYSTEM, user=f"Request: {request}\nFindings: {digest or 'no data yet'}",
        complexity="high",
    )
    if text:
        return text.strip()
    # Deterministic fallback summary.
    warnings = [i for i in insights if i["severity"] in ("warning", "critical")]
    lead = focus[0]["title"] if focus else "Review your dashboard"
    if warnings:
        return (
            f"{len(warnings)} thing(s) need attention today. Start with: {lead}. "
            "Clear the warnings first, then push your top growth lever."
        )
    return f"Solid standing today. Focus: {lead}. Keep momentum on what's working."


def answer_question(db: Session, user_id: str, insights: list[dict], question: str) -> tuple[str, str]:
    """CEO Q&A ('How am I doing?'). Returns (answer, model_used)."""
    from app.agents.llm_router import pick_model

    digest = "\n".join(f"- [{i['agent']}] {i['title']}: {i['body']}" for i in insights[:12])
    text = complete(
        db=db, user_id=user_id, agent=AGENT, complexity="high",
        system="You are the CEO agent. Answer the user's question using ONLY the findings. "
               "Be honest, concise and actionable.",
        user=f"Question: {question}\n\nCurrent findings:\n{digest or 'No data yet.'}",
    )
    model = pick_model(AGENT, "high")
    if text:
        return text.strip(), model
    if not insights:
        return ("I don't have data yet — add your finances, hustles and goals, then ask again.",
                "rule-based")
    crit = [i for i in insights if i["severity"] in ("warning", "critical")]
    summary = (
        f"You have {len(insights)} active insights"
        + (f", {len(crit)} needing attention. Top issue: {crit[0]['title']}."
           if crit else " and nothing critical — you're on track.")
    )
    return summary, "rule-based"
