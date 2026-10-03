from pydantic import BaseModel
from datetime import datetime


class KnowledgeArticleResponse(BaseModel):
    id: str
    title: str
    content: str
    source_type: str
    status: str
    created_at: datetime
