from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Supabase
    SUPABASE_URL: str
    SUPABASE_SERVICE_ROLE_KEY: str

    # Mistral
    MISTRAL_API_KEY: str

    # AWS S3
    AWS_REGION: str = "eu-north-1"
    AWS_S3_BUCKET: str = "verity-knowledge-base-wewinit07"
    AWS_DEMO_TOKEN: str = ""

    # App Config
    FRONTEND_URL: str = "http://localhost:5173"
    CHROMA_PERSIST_DIR: str = "./chroma_store"
    CHROMA_COLLECTION: str = "verity_knowledge_v2"
    EMBEDDING_MODEL: str = "mistral-embed"
    LLM_MODEL: str = "open-mistral-nemo"
    RERANKER_MODEL: str = "cross-encoder/ms-marco-MiniLM-L-6-v2"
    MAX_RETRIEVAL_DOCS: int = 5
    RAG_CHUNK_SIZE: int = 700
    RAG_CHUNK_OVERLAP: int = 100
    RAG_SEMANTIC_CANDIDATES: int = 12
    RAG_BM25_CANDIDATES: int = 12
    RAG_RERANK_CANDIDATES: int = 5
    RRF_K: int = 60
    CONFIDENCE_THRESHOLD: float = 0.75

    class Config:
        env_file = ".env"


settings = Settings()
