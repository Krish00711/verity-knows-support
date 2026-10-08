from database import supabase
from datetime import datetime, timezone


class TicketService:
    @staticmethod
    def auto_categorize(text: str) -> str:
        text = text.lower()
        if any(w in text for w in ['password', 'login', 'access']):
            return 'account'
        if any(w in text for w in ['bill', 'payment', 'refund', 'charge']):
            return 'billing'
        if any(w in text for w in ['error', 'bug', 'crash', 'not working']):
            return 'technical'
        return 'general'

    @staticmethod
    def create_ticket(
        customer_name: str,
        customer_email: str,
        subject: str,
        category: str,
        initial_message: str = None,
        company_id: str = None,
    ):
        combined_text = subject + " " + (initial_message or "")
        from services.ticket_intelligence import TicketIntelligence
        intel = TicketIntelligence().analyze_ticket(combined_text)

        category = intel.get("category", category or "general")
        priority = intel.get("priority", "medium")

        ticket_data = {
            "customer_name": customer_name,
            "customer_email": customer_email,
            "subject": subject,
            "category": category,
            "status": "open",
            "priority": priority,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        if company_id:
            ticket_data["company_id"] = company_id

        ticket_res = supabase.table('tickets').insert(ticket_data).execute()
        ticket = ticket_res.data[0]

        if initial_message:
            TicketService.add_message(ticket['id'], 'customer', customer_name, initial_message)

        return ticket

    @staticmethod
    def add_message(ticket_id: str, sender_type: str, sender_name: str, content: str):
        msg_data = {
            "ticket_id": ticket_id,
            "sender_type": sender_type,
            "sender_name": sender_name,
            "content": content,
        }
        msg_res = supabase.table('messages').insert(msg_data).execute()
        supabase.table('tickets').update(
            {"updated_at": datetime.now(timezone.utc).isoformat()}
        ).eq("id", ticket_id).execute()
        return msg_res.data[0]

    @staticmethod
    def get_ticket_with_messages(ticket_id: str):
        ticket_res = supabase.table('tickets').select("*").eq("id", ticket_id).execute()
        if not ticket_res.data:
            return None
        ticket = ticket_res.data[0]
        msg_res = supabase.table('messages').select("*").eq("ticket_id", ticket_id).order("created_at").execute()
        ticket['messages'] = msg_res.data
        return ticket
