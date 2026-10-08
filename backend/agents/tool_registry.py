import logging
from typing import Any
from pydantic import BaseModel, Field

from database import supabase
from services.rag_service import RAGService

logger = logging.getLogger(__name__)

class KnowledgeSearchInput(BaseModel):
    query: str = Field(description="The user's question to search against the knowledge base.")

class CreateTicketInput(BaseModel):
    subject: str = Field(description="Summarized subject of the ticket.")
    customer_email: str = Field(description="Customer's email address if known, else 'unknown@verity.ai'")
    customer_name: str = Field(description="Customer's full name if known, else 'Unknown'")

class ToolRegistry:
    def __init__(self, rag_service: RAGService):
        self.rag = rag_service
        self.tools_schema = [
            {
                "type": "function",
                "function": {
                    "name": "search_knowledge",
                    "description": "Searches the official Verity knowledge base for policies, steps, or guides.",
                    "parameters": KnowledgeSearchInput.schema()
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "create_ticket",
                    "description": "Escalates an issue to a human agent by creating a support ticket.",
                    "parameters": CreateTicketInput.schema()
                }
            }
        ]

    def execute_tool(self, name: str, arguments: dict[str, Any]) -> str:
        logger.info(f"Executing tool {name} with args {arguments}")
        if name == "search_knowledge":
            results = self.rag.retrieve(arguments["query"])
            if not results:
                return "No relevant knowledge found."
            return self.rag.format_context(results)
            
        elif name == "create_ticket":
            # Just signals the agent that escalation is processed
            return f"Ticket created for {arguments.get('subject')}."
            
        return f"Unknown tool: {name}"
