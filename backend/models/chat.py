from pydantic import BaseModel
from typing import Optional, List


class ChatMessage(BaseModel):
    role: str        # 'user' | 'assistant'
    content: str


class SourceItem(BaseModel):
    title: str
    source_type: str
    excerpt: str


class ChatRequest(BaseModel):
    message: str
    customer_name: str
    customer_email: Optional[str] = None
    company_id: Optional[str] = None
    conversation_history: list[ChatMessage] = []


class ChatResponse(BaseModel):
    answer: str
    ticket_created: bool = False
    ticket_id: Optional[str] = None
    sources_used: int = 0
    confidence: float = 1.0
    needs_escalation: bool = False
    sources: List[SourceItem] = []


class FeedbackRequest(BaseModel):
    message: str
    response: str
    helpful: bool
    customer_email: str
