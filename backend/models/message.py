from pydantic import BaseModel
from datetime import datetime


class MessageCreate(BaseModel):
    ticket_id: str
    sender_type: str  # 'customer' | 'bot' | 'agent'
    sender_name: str
    content: str


class MessageResponse(BaseModel):
    id: str
    ticket_id: str
    sender_type: str
    sender_name: str
    content: str
    created_at: datetime
