from fastapi import APIRouter, Query, Header
from database import supabase
from datetime import datetime, timezone, timedelta
from typing import Optional
from services.company_service import get_company_for_user

router = APIRouter()


def _get_agent_company(authorization: Optional[str]) -> Optional[str]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.removeprefix("Bearer ").strip()
    try:
        user_res = supabase.auth.get_user(token)
        user = user_res.user
        if not user:
            return None
        membership = get_company_for_user(str(user.id))
        return membership["company_id"] if membership else None
    except Exception:
        return None


@router.get("/analytics")
def get_analytics(
    company_id: Optional[str] = Query(None),
    authorization: Optional[str] = Header(None),
    days: int = Query(default=30, ge=7, le=90),
):
    agent_company = _get_agent_company(authorization)
    effective_company = agent_company or company_id

    query = supabase.table('tickets').select("*")
    if effective_company:
        query = query.eq("company_id", effective_company)
    tickets_res = query.execute()
    tickets = tickets_res.data

    total_tickets = len(tickets)
    open_tickets = sum(1 for t in tickets if t.get("status") == "open")
    today_str = datetime.now(timezone.utc).date().isoformat()
    resolved_today = sum(
        1 for t in tickets
        if t.get("status") == "resolved" and t.get("updated_at", "").startswith(today_str)
    )
    in_progress = sum(1 for t in tickets if t.get("status") == "in_progress")

    tickets_by_category: dict = {}
    tickets_by_status: dict = {}
    tickets_by_priority: dict = {}

    for t in tickets:
        cat = t.get("category", "unknown")
        tickets_by_category[cat] = tickets_by_category.get(cat, 0) + 1
        stat = t.get("status", "unknown")
        tickets_by_status[stat] = tickets_by_status.get(stat, 0) + 1
        pri = t.get("priority", "unknown")
        tickets_by_priority[pri] = tickets_by_priority.get(pri, 0) + 1

    tickets_over_time = []
    base_date = datetime.now(timezone.utc).date()
    for i in range(days - 1, -1, -1):
        target_date = base_date - timedelta(days=i)
        target_str = target_date.isoformat()
        day_str = target_date.strftime("%a")
        total_for_day = sum(1 for t in tickets if t.get("created_at", "").startswith(target_str))
        resolved_for_day = sum(
            1 for t in tickets
            if t.get("status") == "resolved" and t.get("updated_at", "").startswith(target_str)
        )
        tickets_over_time.append({"date": day_str, "total": total_for_day, "resolved": resolved_for_day})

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
        "recent_tickets": recent_tickets,
        "tickets_over_time": tickets_over_time,
    }
