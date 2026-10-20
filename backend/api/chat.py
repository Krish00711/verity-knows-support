from fastapi import APIRouter, Request
from models.chat import ChatRequest, ChatResponse, FeedbackRequest
from services.ticket_service import TicketService

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
def handle_chat(req: Request, chat_req: ChatRequest):
    rag_service = req.app.state.rag_service

    from agents.tool_registry import ToolRegistry
    from agents.support_agent import SupportAgent

    registry = ToolRegistry(rag_service)
    agent = SupportAgent(registry)

    history_dicts = [msg.model_dump() for msg in chat_req.conversation_history]
    result = agent.process_message(
        chat_req.message,
        history_dicts,
        company_id=chat_req.company_id,
    )

    return ChatResponse(
        answer=result["answer"],
        ticket_created=result.get("ticket_created", False),
        ticket_id=result.get("ticket_id"),
        sources_used=result.get("sources_used", 0),
        confidence=result.get("confidence", 1.0),
        needs_escalation=result.get("needs_escalation", False),
        sources=result.get("sources", []),
    )


@router.post("/chat/feedback")
def chat_feedback(feedback_req: FeedbackRequest):
    if not feedback_req.helpful:
        ticket = TicketService.create_ticket(
            customer_name="Unknown",
            customer_email=feedback_req.customer_email,
            subject="Negative feedback",
            category="general",
            initial_message=feedback_req.message,
        )
        return {"ticket_id": ticket["id"]}
    return {"message": "Thank you for feedback"}
