from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class TicketCreate(BaseModel):
    customer_name: str
    customer_email: str
    subject: str
    category: str = "general"
    priority: str = "medium"
    initial_message: Optional[str] = None
    company_id: Optional[str] = None


class TicketUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    assigned_to: Optional[str] = None


class TicketResponse(BaseModel):
    id: str
    customer_name: str
    customer_email: str
    subject: str
    category: str
    status: str
    priority: str
    assigned_to: Optional[str]
    company_id: Optional[str]
    created_at: datetime
    updated_at: datetime
