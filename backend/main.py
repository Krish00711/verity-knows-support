from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from config import settings
from api import chat, tickets, knowledge, analytics, companies, aws


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Verity backend starting...")
    try:
        from services.rag_service import RAGService
        from services.llm_service import LLMService

        app.state.rag_service = RAGService()
        app.state.llm_service = LLMService()

        print("Indexing knowledge base into Chroma...")
        count = app.state.rag_service.index_all_from_supabase()
        print(f"Indexed {count} chunks into Chroma")
    except Exception as e:
        print(f"Warning: Could not index KB: {e}")
    yield
    print("Verity backend shutting down...")


app = FastAPI(
    title="Verity API",
    description="AI-Based Customer Support & Ticketing System",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://verity-knows-support.vercel.app",
        settings.FRONTEND_URL,
        "http://localhost:5173",
        "http://localhost:3000",
        "http://localhost:3001",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(chat.router,      prefix="/api", tags=["Chat"])
app.include_router(tickets.router,   prefix="/api", tags=["Tickets"])
app.include_router(knowledge.router, prefix="/api", tags=["Knowledge"])
app.include_router(analytics.router, prefix="/api", tags=["Analytics"])
app.include_router(companies.router, prefix="/api", tags=["Companies"])
app.include_router(aws.router, prefix="/api", tags=["AWS"])


@app.get("/")
async def root():
    return {
        "service": "Verity API",
        "status": "running",
        "version": "1.0.0"
    }


@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "service": "Verity Backend"
    }


@app.get("/api/health")
async def api_health():
    return await health()
