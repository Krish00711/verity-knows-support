import logging
from typing import Optional, Any
from database import supabase

logger = logging.getLogger(__name__)

class EventService:
    @staticmethod
    def log_event(
        event_type: str, 
        ticket_id: Optional[str] = None, 
        customer_id: Optional[str] = None,
        actor_type: str = "system",
        metadata: dict[str, Any] = None
    ) -> None:
        try:
            payload = {
                "event_type": event_type,
                "actor_type": actor_type,
                "metadata": metadata or {}
            }
            if ticket_id:
                payload["ticket_id"] = ticket_id
            if customer_id:
                payload["customer_id"] = customer_id
                
            # Fire & Forget safely bridging non-existent tables gracefully
            supabase.table('support_events').insert(payload).execute()
        except Exception as e:
            logger.debug(f"Event logs bypassed (migration required): {e}")
