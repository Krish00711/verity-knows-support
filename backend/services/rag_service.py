from langchain_mistralai import MistralAIEmbeddings
from langchain_chroma import Chroma
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain.schema import Document
from database import supabase
from config import settings
import os

class RAGService:
    def __init__(self):
        self.embeddings = MistralAIEmbeddings(
            api_key=settings.MISTRAL_API_KEY,
            model=settings.EMBEDDING_MODEL
        )
        self.chroma = Chroma(
            collection_name="verity_knowledge",
            embedding_function=self.embeddings,
            persist_directory=settings.CHROMA_PERSIST_DIR
        )
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=500,
            chunk_overlap=50
        )

    def index_article(self, article_id: str, title: str, content: str, source_type: str) -> int:
        chunks = self.text_splitter.split_text(content)
        docs = []
        for chunk in chunks:
            docs.append(Document(
                page_content=chunk,
                metadata={
                    "article_id": article_id,
                    "title": title,
                    "source_type": source_type
                }
            ))
            
        if docs:
            self.chroma.add_documents(docs)
        return len(docs)

    def index_all_from_supabase(self) -> int:
        res = supabase.table('knowledge_articles').select("*").eq("status", "indexed").execute()
        articles = res.data
        total_chunks = 0
        for article in articles:
            chunks_created = self.index_article(
                article_id=article['id'],
                title=article['title'],
                content=article['content'],
                source_type=article['source_type']
            )
            total_chunks += chunks_created
        return total_chunks

    def retrieve(self, query: str, k: int = None) -> list:
        if k is None:
            k = settings.MAX_RETRIEVAL_DOCS
            
        try:
            if self.chroma._collection.count() == 0:
                return []
        except Exception:
            return []

        results = self.chroma.similarity_search_with_score(query, k=k)
        retrieved = []
        for doc, score in results:
            retrieved.append({
                "content": doc.page_content,
                "title": doc.metadata.get("title", "Unknown"),
                "source_type": doc.metadata.get("source_type", "Unknown"),
                "score": float(score)
            })
        return retrieved

    def format_context(self, retrieved_docs: list) -> str:
        formatted = []
        for doc in retrieved_docs:
            formatted.append(f"[Source: {doc.get('title')}]\n{doc.get('content')}\n---")
        return "\n".join(formatted)

    def delete_article(self, article_id: str):
        try:
            # Langchain chroma delete requires IDs, but to delete by metadata in chromadb collection:
            self.chroma._collection.delete(where={"article_id": article_id})
        except Exception:
            pass
