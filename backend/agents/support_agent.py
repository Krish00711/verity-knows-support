import logging
from mistralai.client import MistralClient
from mistralai.models.chat_completion import ChatMessage
from agents.tool_registry import ToolRegistry
from config import settings

logger = logging.getLogger(__name__)


class SupportAgent:
    """
    RAG-first agent: always retrieves context BEFORE handing off to the LLM.
    This prevents Mistral from skipping search_knowledge on short queries and
    immediately escalating based on its priors.
    """

    def __init__(self, tool_registry: ToolRegistry):
        self.tool_registry = tool_registry
        self.client = MistralClient(api_key=settings.MISTRAL_API_KEY)
        self.model = settings.LLM_MODEL

    def process_message(
        self, user_message: str, history: list, company_id: str | None = None
    ) -> dict:
        # Step 1: unconditionally retrieve context, scoped to company when provided.
        retrieved_docs = self.tool_registry.rag.retrieve(
            user_message, company_id=company_id
        )
        context = self.tool_registry.rag.format_context(retrieved_docs)
        has_context = bool(retrieved_docs)
        sources = len(retrieved_docs) if has_context else 0

        # Step 2: build system prompt with pre-retrieved context injected.
        if has_context:
            system_prompt = (
                "You are Verity, an AI customer support assistant.\n\n"
                "Use ONLY the knowledge base context below to answer the customer's question.\n"
                "Rules:\n"
                "- Answer directly and concisely.\n"
                "- Cite sources using the title shown in the context, e.g. [viscova].\n"
                "- NEVER invent facts, policies, prices, or procedures not in the context.\n"
                "- If the context does not answer the question, reply EXACTLY:\n"
                "  \"I don't have enough information to answer this directly. "
                "I've recorded this for a human agent to follow up.\"\n"
                "  and set needs_escalation in your reasoning.\n"
                "- Do NOT claim that actions (refunds, emails sent, etc.) have occurred "
                "unless a tool explicitly confirmed them.\n\n"
                f"Knowledge base context:\n{context}"
            )
        else:
            system_prompt = (
                "You are Verity, an AI customer support assistant.\n\n"
                "The knowledge base returned no relevant results for the customer's question.\n"
                "Reply politely that you don't have enough information and that "
                "we will escalate to a human agent.\n"
                "Do NOT invent any information."
            )

        # Step 3: build message list.
        messages = [ChatMessage(role="system", content=system_prompt)]
        for msg in history[-6:]:
            if msg.get("role") in ("user", "assistant"):
                messages.append(ChatMessage(role=msg["role"], content=msg["content"]))
        messages.append(ChatMessage(role="user", content=user_message))

        # Build source items from retrieved docs (truncated to 200 chars).
        source_items = [
            {
                "title": doc.get("title", "Unknown"),
                "source_type": doc.get("source_type", "unknown"),
                "excerpt": doc.get("content", "")[:200],
            }
            for doc in retrieved_docs
        ]

        # Step 4: single LLM call — no tools needed (already retrieved).
        try:
            response = self.client.chat(model=self.model, messages=messages)
            answer = response.choices[0].message.content or ""
        except Exception as e:
            logger.error("LLM inference failed: %s", e)
            return {
                "answer": "The support assistant is temporarily unavailable. Please try again.",
                "needs_escalation": True,
                "confidence": 0.0,
                "ticket_created": False,
                "ticket_id": None,
                "sources_used": 0,
                "sources": [],
            }

        # Step 5: determine escalation from answer text.
        escalation_signals = [
            "don't have enough information",
            "escalate to a human",
            "human agent",
            "support team will",
            "agent will follow",
            "cannot help with",
            "recorded this for a human",
            "recorded this for an agent",
            "recorded for a human",
            "follow up with you",
            "could you clarify",
            "please clarify",
            "not mentioned in",
            "no information about",
            "does not contain",
        ]
        answer_lower = answer.lower()
        needs_escalation = not has_context or any(
            phrase in answer_lower for phrase in escalation_signals
        )

        logger.info(
            "SupportAgent result: sources=%d escalation=%s company=%s answer_len=%d",
            sources,
            needs_escalation,
            company_id or "global",
            len(answer),
        )

        return {
            "answer": answer,
            "needs_escalation": needs_escalation,
            "confidence": 1.0 if (has_context and not needs_escalation) else 0.4,
            "ticket_created": False,
            "ticket_id": None,
            "sources_used": sources,
            "sources": source_items,
        }
