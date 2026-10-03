from fastapi import APIRouter, Request
from models.chat import ChatRequest, ChatResponse, FeedbackRequest
from services.ticket_service import TicketService

router = APIRouter()

@router.post("/chat", response_model=ChatResponse)
def handle_chat(req: Request, chat_req: ChatRequest):
    rag_service = req.app.state.rag_service
    llm_service = req.app.state.llm_service
    
    retrieved_docs = rag_service.retrieve(chat_req.message)
    context = rag_service.format_context(retrieved_docs)
    
    result = llm_service.generate_response(
        user_message=chat_req.message,
        context=context,
        conversation_history=[msg.model_dump() for msg in chat_req.conversation_history]
    )
    
    ticket_created = False
    ticket_id = None
    
    if result.get("needs_escalation"):
        classified_category = llm_service.classify_category(chat_req.message)
        subject_trunc = chat_req.message[:60] + ("..." if len(chat_req.message) > 60 else "")
        ticket = TicketService.create_ticket(
            customer_name=chat_req.customer_name,
            customer_email=chat_req.customer_email,
            subject=subject_trunc,
            category=classified_category,
            initial_message=chat_req.message
        )
        ticket_id = ticket["id"]
        TicketService.add_message(
            ticket_id=ticket_id,
            sender_type="bot",
            sender_name="Verity AI",
            content=result["answer"]
        )
        ticket_created = True
        
    return ChatResponse(
        answer=result["answer"],
        ticket_created=ticket_created,
        ticket_id=ticket_id,
        sources_used=len(retrieved_docs),
        confidence=result["confidence"]
    )

@router.post("/chat/feedback")
def chat_feedback(feedback_req: FeedbackRequest):
    if not feedback_req.helpful:
        ticket = TicketService.create_ticket(
            customer_name="Unknown", 
            customer_email=feedback_req.customer_email,
            subject="Negative feedback",
            category="general",
            initial_message=feedback_req.message
        )
        return {"ticket_id": ticket["id"]}
    return {"message": "Thank you for feedback"}
