from fastapi import APIRouter
from database import supabase
from datetime import datetime, timezone

router = APIRouter()

@router.get("/analytics")
def get_analytics():
    tickets_res = supabase.table('tickets').select("*").execute()
    tickets = tickets_res.data
    
    total_tickets = len(tickets)
    open_tickets = sum(1 for t in tickets if t.get("status") == "open")
    
    today_str = datetime.now(timezone.utc).date().isoformat()
    resolved_today = sum(1 for t in tickets if t.get("status") == "resolved" and t.get("updated_at", "").startswith(today_str))
    
    in_progress = sum(1 for t in tickets if t.get("status") == "in_progress")
    
    tickets_by_category = {}
    tickets_by_status = {}
    tickets_by_priority = {}
    
    for t in tickets:
        cat = t.get("category", "unknown")
        tickets_by_category[cat] = tickets_by_category.get(cat, 0) + 1
        
        stat = t.get("status", "unknown")
        tickets_by_status[stat] = tickets_by_status.get(stat, 0) + 1
        
        pri = t.get("priority", "unknown")
        tickets_by_priority[pri] = tickets_by_priority.get(pri, 0) + 1
        
    sorted_tickets = sorted(tickets, key=lambda x: x.get("created_at", ""), reverse=True)
    recent_tickets = sorted_tickets[:5]
    
    return {
        "total_tickets": total_tickets,
        "open_tickets": open_tickets,
        "resolved_today": resolved_today,
        "in_progress": in_progress,
        "tickets_by_category": tickets_by_category,
        "tickets_by_status": tickets_by_status,
        "tickets_by_priority": tickets_by_priority,
        "recent_tickets": recent_tickets
    }
