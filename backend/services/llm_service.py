import logging

from mistralai.client import MistralClient
from mistralai.models.chat_completion import ChatMessage
from config import settings

logger = logging.getLogger(__name__)


class LLMService:
    def __init__(self):
        self.client = MistralClient(
            api_key=settings.MISTRAL_API_KEY
        )
        self.model = settings.LLM_MODEL

    def generate_response(self, user_message: str, context: str, conversation_history: list) -> dict:
        refusal = "I don't have enough information to answer this. Let me create a support ticket for you."
        if not context.strip():
            return {
                "answer": refusal,
                "needs_escalation": True,
                "confidence": 0.0,
            }

        system_prompt = f"""You are Verity, an AI customer support assistant. Answer only from the retrieved knowledge base context.

Rules:
- Use only facts explicitly supported by the context.
- If the context does not answer the question, say exactly:
  "{refusal}"
- Never invent policies, procedures, prices, dates, limits, or company facts.
- Cite the source title shown in the context in square brackets, such as [Refund Policy].
- Never invent a source title, section, article ID, or citation.
- Be concise, friendly, and professional

Context from knowledge base:
{context}
"""
        messages = [
            ChatMessage(role="system", content=system_prompt)
        ]
        
        recent_history = conversation_history[-6:]
        for msg in recent_history:
            messages.append(ChatMessage(role=msg.get("role"), content=msg.get("content")))
            
        messages.append(ChatMessage(role="user", content=user_message))

        try:
            chat_response = self.client.chat(
                model=self.model,
                messages=messages
            )
            response_text = chat_response.choices[0].message.content
        except Exception:
            logger.exception("Mistral API request failed for model %s", self.model)
            response_text = "The support assistant is temporarily unavailable. Please try again or create a support ticket."

        escalation_phrases = [
            "don't have enough information",
            "create a support ticket",
            "cannot help",
            "not sure"
        ]
        text_lower = response_text.lower()
        needs_escalation = any(phrase in text_lower for phrase in escalation_phrases)

        return {
            "answer": response_text,
            "needs_escalation": needs_escalation,
            "confidence": 0.3 if needs_escalation else 1.0,
        }

    def classify_category(self, text: str) -> str:
        text_lower = text.lower()
        if any(w in text_lower for w in ['password', 'login', 'access', 'sign in', 'locked']):
            return 'account'
        if any(w in text_lower for w in ['bill', 'payment', 'refund', 'charge', 'invoice', 'price']):
            return 'billing'
        if any(w in text_lower for w in ['error', 'bug', 'crash', 'broken', 'not working', 'issue', 'problem']):
            return 'technical'
        return 'general'
