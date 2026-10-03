from fastapi import APIRouter, Request
from database import supabase
from pydantic import BaseModel
from datetime import datetime, timezone

class UploadRequest(BaseModel):
    title: str
    content: str
    source_type: str

router = APIRouter()

@router.get("/knowledge")
def get_articles():
    res = supabase.table('knowledge_articles').select("*").order("created_at", desc=True).execute()
    return res.data

@router.post("/knowledge/upload")
def upload_article(req: Request, upload_req: UploadRequest):
    article_data = {
        "title": upload_req.title,
        "content": upload_req.content,
        "source_type": upload_req.source_type,
        "status": "processing",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    res = supabase.table('knowledge_articles').insert(article_data).execute()
    article = res.data[0]
    
    req.app.state.rag_service.index_article(
        article_id=article['id'],
        title=article['title'],
        content=article['content'],
        source_type=article['source_type']
    )
    
    updated_res = supabase.table('knowledge_articles').update({"status": "indexed"}).eq("id", article['id']).execute()
    return updated_res.data[0]

@router.post("/knowledge/reindex")
def reindex_all(req: Request):
    count = req.app.state.rag_service.index_all_from_supabase()
    return {"message": f"Reindexed {count} chunks"}

@router.delete("/knowledge/{article_id}")
def delete_article(req: Request, article_id: str):
    req.app.state.rag_service.delete_article(article_id)
    supabase.table('knowledge_articles').delete().eq("id", article_id).execute()
    return {"message": "Article deleted"}

@router.get("/knowledge/search")
def search_knowledge(req: Request, q: str):
    results = req.app.state.rag_service.retrieve(q)
    return results
