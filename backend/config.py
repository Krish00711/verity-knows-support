from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Supabase
    SUPABASE_URL: str
    SUPABASE_SERVICE_ROLE_KEY: str

    # Mistral
    MISTRAL_API_KEY: str

    # App Config
    FRONTEND_URL: str = "http://localhost:5173"
    CHROMA_PERSIST_DIR: str = "./chroma_store"
    EMBEDDING_MODEL: str = "mistral-embed"
    LLM_MODEL: str = "open-mistral-nemo"
    MAX_RETRIEVAL_DOCS: int = 5
    CONFIDENCE_THRESHOLD: float = 0.75

    class Config:
        env_file = ".env"


settings = Settings()
