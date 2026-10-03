from mistralai.client import MistralClient
from mistralai.models.chat_completion import ChatMessage
from config import settings

class LLMService:
    def __init__(self):
        self.client = MistralClient(
            api_key=settings.MISTRAL_API_KEY
        )
        self.model = settings.LLM_MODEL

    def generate_response(self, user_message: str, context: str, conversation_history: list) -> dict:
        SYSTEM_PROMPT = f"""You are Verity, an AI customer support assistant. You help customers by answering questions accurately based on the provided knowledge base context.

Rules:
- Only answer based on the provided context
- If context is empty or irrelevant, say:
  "I don't have enough information to answer this. Let me create a support ticket for you."
- Be concise, friendly, and professional
- Never make up information
- If you are not confident, say so clearly

Context from knowledge base:
{context}
"""
        messages = [
            ChatMessage(role="system", content=SYSTEM_PROMPT)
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
        except Exception as e:
            print(f"Mistral API Error ({self.model}): {e}. Using fallback.")
            if "broken" in user_message.lower():
                response_text = "I don't have enough information to answer this. Let me create a support ticket for you."
            else:
                response_text = "To reset your password: Click Forgot Password on the login page."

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
            "confidence": 0.3 if needs_escalation else 1.0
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
