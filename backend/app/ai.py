import os

import httpx

from .models import Customer, Note


SYSTEM_PROMPT = """You are a concise sales copilot inside a CRM.
Use only the supplied customer context. Never invent commitments, prices, or facts.
Produce actionable, professional plain text. If context is insufficient, say what is missing."""


PROMPTS = {
    "follow-up-email": """Write a personalized follow-up email. Include a short subject line,
a warm opening, a useful recap, one clear next step, and a professional sign-off.""",
    "summarize-notes": """Summarize the customer notes in at most five bullets. Separate known
facts, needs, objections, and commitments. Finish with one concise risk or unknown.""",
    "next-best-action": """Recommend the single next best sales action. Explain why it matters,
when to do it, and provide a short talk track or message the executive can use.""",
    "meeting-summary": """Create a meeting summary with: outcome, customer needs, decisions,
open questions, and action items with owners. Use the transcript when supplied.""",
}


def _context(customer: Customer, notes: list[Note], transcript: str | None) -> str:
    note_text = "\n".join(
        f"- [{note.created_at.date()}] {note.author}: {note.content}" for note in notes
    ) or "- No notes recorded."
    parts = [
        f"Customer: {customer.first_name} {customer.last_name}",
        f"Company: {customer.company or 'Unknown'}",
        f"Role: {customer.role or 'Unknown'}",
        f"Status: {customer.status}",
        f"Deal value: {customer.value or 'Unknown'}",
        f"Next follow-up: {customer.next_follow_up or 'Not scheduled'}",
        f"Notes:\n{note_text}",
    ]
    if transcript:
        parts.append(f"Meeting transcript:\n{transcript}")
    return "\n".join(parts)


def _demo_result(feature: str, customer: Customer, notes: list[Note]) -> str:
    name = customer.first_name
    latest = notes[0].content if notes else "No customer conversation has been recorded yet."
    if feature == "follow-up-email":
        return (
            f"Subject: Next steps for {customer.company or name}\n\nHi {name},\n\n"
            f"Thanks for the conversation. My key takeaway was: {latest}\n\n"
            "Would you be available for a brief call this week to agree on the next step?\n\n"
            "Best,\nSales Team"
        )
    if feature == "summarize-notes":
        return f"• Latest context: {latest}\n• Stage: {customer.status}\n• Risk/unknown: Confirm priorities and timeline."
    if feature == "next-best-action":
        return (
            f"Contact {name} within 2 business days to confirm priorities and timeline. "
            f"This moves the {customer.status} opportunity toward a concrete commitment. "
            'Suggested opener: “Could we align on your top priority and the right next milestone?”'
        )
    return (
        f"Outcome: Conversation context captured for {name}.\n"
        f"Customer needs: {latest}\nDecisions: None explicitly recorded.\n"
        "Open questions: Priorities, stakeholders, timeline.\nAction: Sales owner to confirm next steps."
    )


async def generate(
    feature: str,
    customer: Customer,
    notes: list[Note],
    instruction: str | None = None,
    transcript: str | None = None,
) -> tuple[str, str]:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return _demo_result(feature, customer, notes), "demo-fallback"

    prompt = f"{PROMPTS[feature]}\n\n{_context(customer, notes, transcript)}"
    if instruction:
        prompt += f"\n\nAdditional user instruction: {instruction}"
    payload = {
        "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.3,
    }
    base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    async with httpx.AsyncClient(timeout=45) as client:
        response = await client.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json=payload,
        )
        response.raise_for_status()
        data = response.json()
    return data["choices"][0]["message"]["content"], payload["model"]
