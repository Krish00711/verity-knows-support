from fastapi import APIRouter, Request, UploadFile, File, Form, HTTPException, Header, Query
from database import supabase
from pydantic import BaseModel
from datetime import datetime, timezone
from io import BytesIO
from typing import Optional
from services.company_service import get_company_for_user


class UploadRequest(BaseModel):
    title: str
    content: str
    source_type: str
    company_id: Optional[str] = None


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


@router.get("/knowledge")
def get_articles(
    company_id: Optional[str] = Query(None),
    authorization: Optional[str] = Header(None),
):
    # For authenticated agents, derive company from their membership
    agent_company = _get_agent_company(authorization)
    effective_company = agent_company or company_id

    query = supabase.table('knowledge_articles').select("*").order("created_at", desc=True)
    if effective_company:
        query = query.eq("company_id", effective_company)
    res = query.execute()
    return res.data


@router.post("/knowledge/upload")
def upload_article(req: Request, upload_req: UploadRequest, authorization: Optional[str] = Header(None)):
    agent_company = _get_agent_company(authorization)
    company_id = agent_company or upload_req.company_id

    article_data = {
        "title": upload_req.title,
        "content": upload_req.content,
        "source_type": upload_req.source_type,
        "status": "processing",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    if company_id:
        article_data["company_id"] = company_id

    res = supabase.table('knowledge_articles').insert(article_data).execute()
    article = res.data[0]

    req.app.state.rag_service.index_article(
        article_id=article['id'],
        title=article['title'],
        content=article['content'],
        source_type=article['source_type'],
        created_at=article.get('created_at'),
        updated_at=article.get('updated_at'),
        company_id=company_id,
    )

    updated_res = supabase.table('knowledge_articles').update(
        {"status": "indexed"}
    ).eq("id", article['id']).execute()
    return updated_res.data[0]


@router.post("/knowledge/upload-file")
async def upload_file(
    req: Request,
    file: UploadFile = File(...),
    title: str = Form(...),
    source_type: str = Form("manual"),
    company_id: str = Form(None),
    authorization: Optional[str] = Header(None),
):
    agent_company = _get_agent_company(authorization)
    effective_company = agent_company or company_id

    filename = file.filename or ""
    if not filename:
        raise HTTPException(status_code=400, detail="No file selected.")

    extension = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
    if extension not in {"pdf", "txt", "md"}:
        raise HTTPException(status_code=400, detail="Only PDF, TXT, and Markdown files are supported.")

    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    try:
        if extension == "pdf":
            from pypdf import PdfReader
            reader = PdfReader(BytesIO(raw))
            content = "\n".join(page.extract_text() or "" for page in reader.pages).strip()
        else:
            content = raw.decode("utf-8").strip()
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not read the file: {exc}")

    if not content:
        raise HTTPException(status_code=400, detail="No readable text was found in the uploaded file.")

    clean_title = title.strip() or filename.rsplit(".", 1)[0]
    article_data = {
        "title": clean_title,
        "content": content,
        "source_type": source_type,
        "status": "processing",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    if effective_company:
        article_data["company_id"] = effective_company

    res = supabase.table("knowledge_articles").insert(article_data).execute()
    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to create knowledge article.")

    article = res.data[0]
    try:
        req.app.state.rag_service.index_article(
            article_id=article["id"],
            title=article["title"],
            content=article["content"],
            source_type=article["source_type"],
            created_at=article.get("created_at"),
            updated_at=article.get("updated_at"),
            company_id=effective_company,
        )
        updated_res = supabase.table("knowledge_articles").update(
            {"status": "indexed"}
        ).eq("id", article["id"]).execute()
        return updated_res.data[0]
    except Exception as exc:
        supabase.table("knowledge_articles").update(
            {"status": "failed"}
        ).eq("id", article["id"]).execute()
        raise HTTPException(status_code=500, detail=f"Knowledge indexing failed: {exc}")


@router.put("/knowledge/{article_id}")
def update_article(
    req: Request,
    article_id: str,
    upload_req: UploadRequest,
    authorization: Optional[str] = Header(None),
):
    agent_company = _get_agent_company(authorization)

    # Verify ownership
    existing = supabase.table("knowledge_articles").select("company_id").eq("id", article_id).execute()
    if not existing.data:
        raise HTTPException(status_code=404, detail="Knowledge article not found")
    article_company = existing.data[0].get("company_id")
    if agent_company and article_company and article_company != agent_company:
        raise HTTPException(status_code=403, detail="Access denied")

    effective_company = agent_company or article_company or upload_req.company_id

    updated = supabase.table("knowledge_articles").update({
        "title": upload_req.title,
        "content": upload_req.content,
        "source_type": upload_req.source_type,
        "status": "processing",
    }).eq("id", article_id).execute()

    if not updated.data:
        raise HTTPException(status_code=404, detail="Knowledge article not found")

    article = updated.data[0]
    req.app.state.rag_service.index_article(
        article_id=article["id"],
        title=article["title"],
        content=article["content"],
        source_type=article["source_type"],
        created_at=article.get("created_at"),
        updated_at=article.get("updated_at"),
        company_id=effective_company,
    )
    result = supabase.table("knowledge_articles").update(
        {"status": "indexed"}
    ).eq("id", article_id).execute()
    return result.data[0]


@router.post("/knowledge/reindex")
def reindex_all(req: Request):
    count = req.app.state.rag_service.index_all_from_supabase()
    return {"message": f"Reindexed {count} chunks"}


@router.delete("/knowledge/{article_id}")
def delete_article(
    req: Request,
    article_id: str,
    authorization: Optional[str] = Header(None),
):
    agent_company = _get_agent_company(authorization)
    if agent_company:
        existing = supabase.table("knowledge_articles").select("company_id").eq("id", article_id).execute()
        if existing.data:
            article_company = existing.data[0].get("company_id")
            if article_company and article_company != agent_company:
                raise HTTPException(status_code=403, detail="Access denied")

    req.app.state.rag_service.delete_article(article_id)
    supabase.table('knowledge_articles').delete().eq("id", article_id).execute()
    return {"message": "Article deleted"}


@router.get("/knowledge/search")
def search_knowledge(
    req: Request,
    q: str,
    company_id: Optional[str] = Query(None),
):
    results = req.app.state.rag_service.retrieve(q, company_id=company_id)
    return results
