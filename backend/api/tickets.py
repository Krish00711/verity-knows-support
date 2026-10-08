from fastapi import APIRouter, HTTPException, Query, Header
from typing import Optional
from database import supabase
from models.ticket import TicketCreate, TicketUpdate
from models.message import MessageCreate, MessageResponse
from services.ticket_service import TicketService
from services.ticket_intelligence import TicketIntelligence
from services.company_service import get_company_for_user
from datetime import datetime, timezone

router = APIRouter()


def _get_agent_company(authorization: Optional[str]) -> Optional[str]:
    """
    Derive company_id from the authenticated agent's JWT via company_members.
    Returns company_id string or None if not determinable (unauthenticated callers).
    Never trusts a client-supplied company_id for authorization.
    """
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.removeprefix("Bearer ").strip()
    try:
        from database import supabase
        user_res = supabase.auth.get_user(token)
        user = user_res.user
        if not user:
            return None
        membership = get_company_for_user(str(user.id))
        return membership["company_id"] if membership else None
    except Exception:
        return None


@router.get("/tickets/{ticket_id}/copilot")
def get_ticket_copilot(ticket_id: str, authorization: Optional[str] = Header(None)):
    company_id = _get_agent_company(authorization)

    ticket = TicketService.get_ticket_with_messages(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    # Enforce: agent may only access tickets belonging to their company
    if company_id and ticket.get("company_id") and ticket["company_id"] != company_id:
        raise HTTPException(status_code=403, detail="Access denied")

    subject = ticket.get("subject") or "Support request"
    conversation_lines = []
    for msg in ticket.get("messages", []):
        role = msg.get("sender_type", "unknown")
        name = msg.get("sender_name", "")
        content = msg.get("content", "")
        conversation_lines.append(f"[{role}] {name}: {content}")
    conversation_text = "\n".join(conversation_lines)
    full_context = f"Subject: {subject}\n\nConversation:\n{conversation_text}"

    intel_svc = TicketIntelligence()
    intel = intel_svc.analyze_ticket(full_context)
    summary = intel.get("summary") or full_context[:120].strip()
    suggested_response = intel_svc.generate_safe_draft(subject, conversation_text)

    return {
        "summary": summary,
        "intent": intel.get("intent", ""),
        "category": intel.get("category", ""),
        "priority": intel.get("priority", ""),
        "suggested_response": suggested_response,
    }


@router.get("/tickets")
def get_tickets(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    authorization: Optional[str] = Header(None),
):
    company_id = _get_agent_company(authorization)

    query = supabase.table('tickets').select("*")
    # Always scope to agent's company when determinable
    if company_id:
        query = query.eq("company_id", company_id)
    if status:
        query = query.eq("status", status)
    if category:
        query = query.eq("category", category)
    if priority:
        query = query.eq("priority", priority)

    res = query.order("created_at", desc=True).execute()
    return res.data


@router.get("/tickets/{ticket_id}")
def get_ticket(ticket_id: str, authorization: Optional[str] = Header(None)):
    company_id = _get_agent_company(authorization)
    ticket = TicketService.get_ticket_with_messages(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if company_id and ticket.get("company_id") and ticket["company_id"] != company_id:
        raise HTTPException(status_code=403, detail="Access denied")
    return ticket


@router.post("/tickets")
def create_ticket(ticket_data: TicketCreate):
    # Customer-facing: company_id comes from the client chat session (not from auth)
    ticket = TicketService.create_ticket(
        customer_name=ticket_data.customer_name,
        customer_email=ticket_data.customer_email,
        subject=ticket_data.subject,
        category=ticket_data.category,
        initial_message=ticket_data.initial_message,
        company_id=ticket_data.company_id,
    )
    return ticket


@router.put("/tickets/{ticket_id}")
def update_ticket(
    ticket_id: str,
    update_data: TicketUpdate,
    authorization: Optional[str] = Header(None),
):
    company_id = _get_agent_company(authorization)

    # Verify ownership before update
    existing = supabase.table('tickets').select("company_id").eq("id", ticket_id).execute()
    if not existing.data:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket_company = existing.data[0].get("company_id")
    if company_id and ticket_company and ticket_company != company_id:
        raise HTTPException(status_code=403, detail="Access denied")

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
def add_ticket_message(
    ticket_id: str,
    message: MessageCreate,
    authorization: Optional[str] = Header(None),
):
    company_id = _get_agent_company(authorization)
    if company_id:
        existing = supabase.table('tickets').select("company_id").eq("id", ticket_id).execute()
        if existing.data:
            ticket_company = existing.data[0].get("company_id")
            if ticket_company and ticket_company != company_id:
                raise HTTPException(status_code=403, detail="Access denied")

    msg = TicketService.add_message(
        ticket_id=ticket_id,
        sender_type=message.sender_type,
        sender_name=message.sender_name,
        content=message.content,
    )
    return msg


@router.get("/tickets/{ticket_id}/messages")
def get_ticket_messages(ticket_id: str, authorization: Optional[str] = Header(None)):
    company_id = _get_agent_company(authorization)
    if company_id:
        existing = supabase.table('tickets').select("company_id").eq("id", ticket_id).execute()
        if existing.data:
            ticket_company = existing.data[0].get("company_id")
            if ticket_company and ticket_company != company_id:
                raise HTTPException(status_code=403, detail="Access denied")

    res = supabase.table('messages').select("*").eq("ticket_id", ticket_id).order("created_at").execute()
    return res.data
