import hashlib
import logging
import re
from time import perf_counter
from typing import Any, Iterable

from langchain_chroma import Chroma
from langchain.schema import Document
from langchain_mistralai import MistralAIEmbeddings
from langchain_text_splitters import (
    MarkdownHeaderTextSplitter,
    RecursiveCharacterTextSplitter,
)
from rank_bm25 import BM25Okapi

from config import settings
from database import supabase

logger = logging.getLogger(__name__)


def _tokens(text: str) -> list[str]:
    return re.findall(r"\b\w+\b", text.lower())


class RAGService:
    """Structure-aware, hybrid retrieval over the knowledge article source of truth."""

    def __init__(
        self,
        *,
        embeddings: Any | None = None,
        reranker: Any | None = None,
        chroma: Any | None = None,
    ):
        self.embeddings = embeddings or MistralAIEmbeddings(
            api_key=settings.MISTRAL_API_KEY,
            model=settings.EMBEDDING_MODEL,
        )
        self.chroma = chroma or Chroma(
            collection_name=settings.CHROMA_COLLECTION,
            embedding_function=self.embeddings,
            persist_directory=settings.CHROMA_PERSIST_DIR,
        )
        self.markdown_splitter = MarkdownHeaderTextSplitter(
            headers_to_split_on=[
                ("#", "h1"),
                ("##", "h2"),
                ("###", "h3"),
                ("####", "h4"),
            ],
            strip_headers=False,
        )
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.RAG_CHUNK_SIZE,
            chunk_overlap=settings.RAG_CHUNK_OVERLAP,
            separators=["\n\n", "\n", ". ", " ", ""],
        )
        self._reranker = reranker
        self._bm25: BM25Okapi | None = None
        self._lexical_documents: dict[str, dict[str, Any]] = {}
        self.last_retrieval_metrics: dict[str, float | int] = {}

    @staticmethod
    def _metadata(
        article_id: str,
        title: str,
        source_type: str,
        section_headers: list[str],
        created_at: Any,
        updated_at: Any,
        chunk_id: str,
        content_hash: str,
        company_id: str | None = None,
    ) -> dict[str, Any]:
        return {
            "article_id": article_id,
            "title": title,
            "source_type": source_type,
            "section_headers": " > ".join(section_headers),
            "created_at": str(created_at or ""),
            "updated_at": str(updated_at or ""),
            "chunk_id": chunk_id,
            "content_hash": content_hash,
            "company_id": str(company_id) if company_id else "",
        }

    def split_article(
        self,
        article_id: str,
        title: str,
        content: str,
        source_type: str,
        created_at: Any = None,
        updated_at: Any = None,
        company_id: str | None = None,
    ) -> list[Document]:
        """Split Markdown by hierarchy first, then split oversized sections."""
        if not content or not content.strip():
            return []

        try:
            sections = self.markdown_splitter.split_text(content)
        except ValueError:
            sections = [Document(page_content=content, metadata={})]

        documents: list[Document] = []
        for section in sections:
            section_headers = [
                str(value)
                for key, value in section.metadata.items()
                if key.startswith("h") and value
            ]
            for chunk_index, chunk in enumerate(
                self.text_splitter.split_text(section.page_content)
            ):
                normalized = chunk.strip()
                if not normalized:
                    continue
                content_hash = hashlib.sha256(normalized.encode("utf-8")).hexdigest()
                chunk_id = hashlib.sha256(
                    f"{article_id}:{chunk_index}:{content_hash}".encode("utf-8")
                ).hexdigest()
                metadata = self._metadata(
                    article_id,
                    title,
                    source_type,
                    section_headers,
                    created_at,
                    updated_at,
                    chunk_id,
                    content_hash,
                    company_id=company_id,
                )
                documents.append(Document(page_content=normalized, metadata=metadata))
        return documents

    def _replace_article_documents(self, article_id: str, docs: list[Document]) -> None:
        self.delete_article(article_id, rebuild_bm25=False)
        if docs:
            self.chroma.add_documents(
                docs,
                ids=[doc.metadata["chunk_id"] for doc in docs],
            )
        for doc in docs:
            self._lexical_documents[doc.metadata["chunk_id"]] = {
                "content": doc.page_content,
                **doc.metadata,
            }
        self._rebuild_bm25()

    def index_article(
        self,
        article_id: str,
        title: str,
        content: str,
        source_type: str,
        created_at: Any = None,
        updated_at: Any = None,
        company_id: str | None = None,
    ) -> int:
        docs = self.split_article(
            article_id,
            title,
            content,
            source_type,
            created_at,
            updated_at,
            company_id=company_id,
        )
        self._replace_article_documents(article_id, docs)
        return len(docs)

    def _rebuild_bm25(self) -> None:
        if not self._lexical_documents:
            self._bm25 = None
            return
        corpus = [
            _tokens(f"{doc['title']} {doc['section_headers']} {doc['content']}")
            for doc in self._lexical_documents.values()
        ]
        self._bm25 = BM25Okapi(corpus)

    def index_all_from_supabase(self) -> int:
        response = (
            supabase.table("knowledge_articles")
            .select("*")
            .eq("status", "indexed")
            .execute()
        )
        articles = response.data or []
        expected_ids: set[str] = set()
        active_chunk_ids: set[str] = set()
        total_chunks = 0
        for article in articles:
            article_id = str(article["id"])
            expected_ids.add(article_id)
            docs = self.split_article(
                article_id=article_id,
                title=article["title"],
                content=article.get("content", ""),
                source_type=article["source_type"],
                created_at=article.get("created_at"),
                updated_at=article.get("updated_at"),
                company_id=article.get("company_id"),
            )
            for doc in docs:
                active_chunk_ids.add(doc.metadata["chunk_id"])
            self._replace_article_documents(article_id, docs)
            total_chunks += len(docs)

        stored = self.chroma.get(include=["metadatas"])
        stale_ids = [
            chunk_id
            for chunk_id, metadata in zip(
                stored.get("ids", []), stored.get("metadatas", [])
            )
            if not metadata
            or str(metadata.get("article_id")) not in expected_ids
            or chunk_id not in active_chunk_ids
        ]
        if stale_ids:
            self.chroma.delete(ids=stale_ids)
            for chunk_id in stale_ids:
                self._lexical_documents.pop(chunk_id, None)
            self._rebuild_bm25()
        return total_chunks

    def _semantic_candidates(
        self, query: str, count: int, company_id: str | None = None
    ) -> list[dict[str, Any]]:
        try:
            where_filter = None
            if company_id:
                where_filter = {"company_id": company_id}
            results = self.chroma.similarity_search_with_score(
                query, k=count, filter=where_filter
            )
        except Exception:
            logger.exception("Semantic retrieval failed")
            return []
        candidates = [
            {
                "content": doc.page_content,
                **doc.metadata,
                "semantic_score": float(score),
            }
            for doc, score in results
        ]
        if company_id:
            candidates = [
                c for c in candidates
                if str(c.get("company_id", "")) == str(company_id)
            ]
        return candidates

    def _lexical_candidates(
        self, query: str, count: int, company_id: str | None = None
    ) -> list[dict[str, Any]]:
        if not self._bm25:
            return []
        documents = list(self._lexical_documents.values())
        # Company filter applied BEFORE scoring
        if company_id:
            documents = [d for d in documents if str(d.get("company_id", "")) == str(company_id)]
        if not documents:
            return []
        # Build a fresh BM25 over the filtered subset
        corpus = [
            _tokens(f"{d['title']} {d.get('section_headers', '')} {d['content']}")
            for d in documents
        ]
        bm25 = BM25Okapi(corpus)
        scores = bm25.get_scores(_tokens(query))
        ranked = sorted(
            zip(documents, scores),
            key=lambda item: (-float(item[1]), item[0]["chunk_id"]),
        )
        query_tokens = set(_tokens(query))
        return [
            {**doc, "bm25_score": float(score)}
            for doc, score in ranked[:count]
            if any(t in _tokens(f"{doc['title']} {doc.get('section_headers', '')} {doc['content']}") for t in query_tokens)
        ]

    def _get_reranker(self) -> Any | None:
        if self._reranker is not None:
            return self._reranker
        try:
            from sentence_transformers import CrossEncoder
            self._reranker = CrossEncoder(settings.RERANKER_MODEL)
        except Exception:
            logger.exception("CrossEncoder initialization failed; using RRF order")
            self._reranker = False
        return self._reranker or None

    def _rerank(self, query: str, candidates: list[dict[str, Any]]) -> list[dict[str, Any]]:
        reranker = self._get_reranker()
        if not reranker or not candidates:
            return candidates[: settings.RAG_RERANK_CANDIDATES]
        pairs = [(query, candidate["content"]) for candidate in candidates]
        scores = reranker.predict(pairs)
        return [
            candidate
            for _, candidate in sorted(
                zip(scores, candidates),
                key=lambda item: (-float(item[0]), item[1]["chunk_id"]),
            )
        ][: settings.RAG_RERANK_CANDIDATES]

    def retrieve(
        self, query: str, k: int | None = None, company_id: str | None = None
    ) -> list[dict[str, Any]]:
        final_count = k or settings.MAX_RETRIEVAL_DOCS
        started = perf_counter()
        semantic_started = perf_counter()
        semantic = self._semantic_candidates(
            query, settings.RAG_SEMANTIC_CANDIDATES, company_id=company_id
        )
        semantic_latency_ms = (perf_counter() - semantic_started) * 1000
        lexical_started = perf_counter()
        lexical = self._lexical_candidates(
            query, settings.RAG_BM25_CANDIDATES, company_id=company_id
        )
        lexical_latency_ms = (perf_counter() - lexical_started) * 1000

        ranked: dict[str, dict[str, Any]] = {}
        for source_rank, candidates in enumerate((semantic, lexical)):
            for rank, candidate in enumerate(candidates, start=1):
                chunk_id = candidate["chunk_id"]
                ranked.setdefault(chunk_id, candidate)
                ranked[chunk_id]["rrf_score"] = ranked[chunk_id].get(
                    "rrf_score", 0.0
                ) + 1.0 / (settings.RRF_K + rank)
                ranked[chunk_id]["retrieval_rank"] = min(
                    ranked[chunk_id].get("retrieval_rank", rank), rank
                )

        merged = sorted(
            ranked.values(),
            key=lambda item: (-item["rrf_score"], item["chunk_id"]),
        )
        if company_id:
            merged = [
                doc for doc in merged
                if str(doc.get("company_id", "")) == str(company_id)
            ]
        rerank_started = perf_counter()
        reranked = merged[: settings.RAG_RERANK_CANDIDATES]
        rerank_latency_ms = (perf_counter() - rerank_started) * 1000
        self.last_retrieval_metrics = {
            "semantic_candidates": len(semantic),
            "bm25_candidates": len(lexical),
            "rrf_candidates": len(merged),
            "semantic_latency_ms": semantic_latency_ms,
            "bm25_latency_ms": lexical_latency_ms,
            "rerank_latency_ms": rerank_latency_ms,
            "retrieval_latency_ms": (perf_counter() - started) * 1000,
        }
        return [
            {
                "content": doc["content"],
                "title": doc.get("title", "Unknown"),
                "source_type": doc.get("source_type", "Unknown"),
                "section_headers": doc.get("section_headers", ""),
                "article_id": doc.get("article_id"),
                "chunk_id": doc.get("chunk_id"),
                "content_hash": doc.get("content_hash"),
                "company_id": doc.get("company_id"),
                "score": float(doc.get("rrf_score", 0.0)),
            }
            for doc in reranked[:final_count]
        ]

    def format_context(self, retrieved_docs: Iterable[dict[str, Any]]) -> str:
        formatted = []
        for doc in retrieved_docs:
            section = f" | Section: {doc['section_headers']}" if doc.get("section_headers") else ""
            formatted.append(
                f"[Source: {doc.get('title', 'Unknown')}{section} | "
                f"article_id: {doc.get('article_id')}]\n{doc.get('content', '')}\n---"
            )
        return "\n".join(formatted)

    def delete_article(self, article_id: str, rebuild_bm25: bool = True) -> None:
        self.chroma._collection.delete(where={"article_id": article_id})
        self._lexical_documents = {
            chunk_id: doc
            for chunk_id, doc in self._lexical_documents.items()
            if str(doc.get("article_id")) != str(article_id)
        }
        if rebuild_bm25:
            self._rebuild_bm25()
