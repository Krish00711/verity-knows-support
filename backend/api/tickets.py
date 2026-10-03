from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from database import supabase
from models.ticket import TicketCreate, TicketUpdate, TicketResponse
from models.message import MessageCreate, MessageResponse
from services.ticket_service import TicketService
from datetime import datetime, timezone

router = APIRouter()

@router.get("/tickets")
def get_tickets(status: Optional[str] = Query(None), category: Optional[str] = Query(None), priority: Optional[str] = Query(None)):
    query = supabase.table('tickets').select("*")
    if status:
        query = query.eq("status", status)
    if category:
        query = query.eq("category", category)
    if priority:
        query = query.eq("priority", priority)
    
    res = query.order("created_at", desc=True).execute()
    return res.data

@router.get("/tickets/{ticket_id}")
def get_ticket(ticket_id: str):
    ticket = TicketService.get_ticket_with_messages(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.post("/tickets")
def create_ticket(ticket_data: TicketCreate):
    ticket = TicketService.create_ticket(
        customer_name=ticket_data.customer_name,
        customer_email=ticket_data.customer_email,
        subject=ticket_data.subject,
        category=ticket_data.category,
        initial_message=ticket_data.initial_message
    )
    return ticket

@router.put("/tickets/{ticket_id}")
def update_ticket(ticket_id: str, update_data: TicketUpdate):
    update_dict = {}
    if update_data.status is not None:
        update_dict["status"] = update_data.status
    if update_data.priority is not None:
        update_dict["priority"] = update_data.priority
    if update_data.assigned_to is not None:
        update_dict["assigned_to"] = update_data.assigned_to
        
    if not update_dict:
        res = supabase.table('tickets').select("*").eq("id", ticket_id).execute()
        return res.data[0] if res.data else None
    
    update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
    res = supabase.table('tickets').update(update_dict).eq("id", ticket_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return res.data[0]

@router.post("/tickets/{ticket_id}/messages")
def add_ticket_message(ticket_id: str, message: MessageCreate):
    msg = TicketService.add_message(
        ticket_id=ticket_id,
        sender_type=message.sender_type,
        sender_name=message.sender_name,
        content=message.content
    )
    return msg

@router.get("/tickets/{ticket_id}/messages")
def get_ticket_messages(ticket_id: str):
    res = supabase.table('messages').select("*").eq("ticket_id", ticket_id).order("created_at").execute()
    return res.data
