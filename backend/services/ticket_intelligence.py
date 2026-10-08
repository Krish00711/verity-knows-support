import json
import logging
from typing import Any

from mistralai.client import MistralClient
from mistralai.models.chat_completion import ChatMessage

from config import settings

logger = logging.getLogger(__name__)

_CATEGORY_GUIDE = """\
Category definitions (choose the MOST specific match):
  billing  — any mention of charges, payments, refunds, invoices, subscriptions,
              duplicate charges, billing errors, pricing questions, subscription cancellation
  account  — login, password reset, account access, 2FA, locked account, email change
  technical — bugs, errors, crashes, feature not working, integration issues, API problems
  general  — anything that doesn't clearly fit the above

Priority definitions:
  high   — blocking / financial impact / account locked / urgent
  medium — inconvenient but not blocking
  low    — informational / feature request / minor
"""


# Billing signals: words/phrases that unambiguously indicate a financial/billing issue.
# Kept intentionally narrow — only override when the evidence is clear-cut.
_BILLING_SIGNALS = frozenset([
    "charged", "charged twice", "duplicate charge", "charged again",
    "refund", "invoice", "billing", "billed", "payment failed",
    "payment issue", "subscription charge", "subscription fee",
    "transaction", "overcharged", "double charged", "money",
    "credit card", "debit card", "paypal",
])

_ACCOUNT_SIGNALS = frozenset([
    "login", "log in", "sign in", "password", "reset password",
    "locked out", "account access", "cannot access", "2fa",
    "two-factor", "forgot password", "account locked",
])


def _semantic_category_guard(ticket_text: str, llm_category: str) -> str:
    """
    Conservative post-LLM safety check.
    Only overrides 'technical' or 'general' when the ticket text contains
    clear, unambiguous signals for 'billing' or 'account'.
    Never overrides an already-correct billing or account classification.
    """
    if llm_category in ("billing", "account"):
        # LLM was already specific — trust it.
        return llm_category

    text_lower = ticket_text.lower()

    # Check billing signals first (highest financial impact).
    billing_hits = sum(1 for sig in _BILLING_SIGNALS if sig in text_lower)
    if billing_hits >= 1:
        logger.debug(
            "Category guard: overriding '%s' → 'billing' (%d billing signals found)",
            llm_category, billing_hits,
        )
        return "billing"

    # Check account signals.
    account_hits = sum(1 for sig in _ACCOUNT_SIGNALS if sig in text_lower)
    if account_hits >= 1:
        logger.debug(
            "Category guard: overriding '%s' → 'account' (%d account signals found)",
            llm_category, account_hits,
        )
        return "account"

    return llm_category


class TicketIntelligence:
    def __init__(self):
        self.client = MistralClient(api_key=settings.MISTRAL_API_KEY)
        self.model = settings.LLM_MODEL

    def analyze_ticket(self, ticket_text: str) -> dict[str, Any]:
        """
        Classify and summarise a ticket using the LLM.
        Returns a safe dict with category, priority, summary, intent.
        Never raises — falls back to safe defaults on any failure.
        """
        prompt = f"""{_CATEGORY_GUIDE}

Ticket content:
\"\"\"
{ticket_text}
\"\"\"

Return ONLY valid JSON — no markdown, no extra keys:
{{
  "category": "billing|account|technical|general",
  "priority": "low|medium|high",
  "summary": "One concise sentence describing what the customer needs.",
  "intent": "The primary action the customer wants taken."
}}"""

        try:
            resp = self.client.chat(
                model=self.model,
                messages=[ChatMessage(role="user", content=prompt)],
            )
            raw = resp.choices[0].message.content or ""
            # Strip any accidental markdown fences
            raw = raw.strip()
            if raw.startswith("```"):
                raw = raw.split("```")[1]
                if raw.startswith("json"):
                    raw = raw[4:]
            data = json.loads(raw.strip())
            # Validate category is one of the known values
            if data.get("category") not in ("billing", "account", "technical", "general"):
                data["category"] = "general"
            if data.get("priority") not in ("low", "medium", "high"):
                data["priority"] = "medium"
            if not isinstance(data.get("summary"), str) or not data["summary"].strip():
                data["summary"] = ticket_text[:120].strip()
            # Apply conservative semantic guard: correct obvious category contradictions.
            data["category"] = _semantic_category_guard(ticket_text, data["category"])
            return data
        except Exception as e:
            logger.error("TicketIntelligence.analyze_ticket failed: %s", e)
            # Keyword-based fallback so billing tickets don't land in general
            text_lower = ticket_text.lower()
            if any(w in text_lower for w in ("charge", "refund", "billing", "payment",
                                              "invoice", "subscription", "duplicate")):
                category = "billing"
                priority = "high"
            elif any(w in text_lower for w in ("password", "login", "access", "locked",
                                               "account", "sign in", "2fa")):
                category = "account"
                priority = "medium"
            elif any(w in text_lower for w in ("error", "bug", "crash", "broken",
                                               "not working", "issue")):
                category = "technical"
                priority = "medium"
            else:
                category = "general"
                priority = "medium"

            return {
                "category": category,
                "priority": priority,
                "summary": ticket_text[:120].strip(),
                "intent": "Support required",
            }

    def generate_safe_draft(self, ticket_subject: str, conversation: str) -> str:
        """
        Generate a safe, professional DRAFT agent reply.
        Strictly prohibited from claiming any completed action or inventing SLAs.
        """
        prompt = f"""You are a support agent drafting a reply to a customer ticket.

Ticket subject: {ticket_subject}

Conversation so far:
{conversation or "(no messages yet)"}

STRICT RULES for the draft:
1. Be professional, empathetic, and concise.
2. DO NOT claim that any action has been completed
   (no "refund processed", "payment reversed", "issue resolved", "account changed").
3. DO NOT invent SLAs, timelines, or guarantees (no "within 24 hours", "within 5-7 days").
4. DO NOT include template placeholders like [Your Name], [Company], [Job Title].
5. DO NOT claim you have reviewed, checked, or confirmed any system data.
6. Ask for any additional information needed to investigate.
7. Acknowledge the issue and state that the team will review.
8. Sign off as "Verity Support Team".

Return ONLY the draft message text. No extra commentary."""

        try:
            resp = self.client.chat(
                model=self.model,
                messages=[ChatMessage(role="user", content=prompt)],
            )
            draft = (resp.choices[0].message.content or "").strip()
            # Safety check: refuse output that contains common unsafe phrases
            unsafe = [
                "[your", "[company", "[job title", "[name",
                "refund has been processed", "refund approved", "payment reversed",
                "account has been updated", "issue has been resolved",
            ]
            for u in unsafe:
                if u.lower() in draft.lower():
                    logger.warning("Copilot draft contained unsafe phrase '%s'; falling back.", u)
                    return self._safe_fallback(ticket_subject)
            return draft
        except Exception as e:
            logger.error("generate_safe_draft failed: %s", e)
            return self._safe_fallback(ticket_subject)

    @staticmethod
    def _safe_fallback(subject: str) -> str:
        return (
            f"Hi,\n\nThank you for reaching out about: \"{subject}\".\n\n"
            "We've received your request and our team will review the details. "
            "If we need any additional information to assist you, we'll follow up "
            "using your contact details on file.\n\nThank you for your patience.\n\n"
            "Verity Support Team"
        )
