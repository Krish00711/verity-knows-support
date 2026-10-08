from types import SimpleNamespace

from langchain.schema import Document

from services.rag_service import RAGService


class FakeCollection:
    def __init__(self, owner):
        self.owner = owner

    def delete(self, where=None, ids=None):
        if where:
            article_id = str(where["article_id"])
            self.owner.documents = [
                doc for doc in self.owner.documents
                if str(doc.metadata.get("article_id")) != article_id
            ]
        elif ids:
            self.owner.documents = [
                doc for doc in self.owner.documents
                if doc.metadata.get("chunk_id") not in ids
            ]

    def count(self):
        return len(self.owner.documents)


class FakeChroma:
    def __init__(self, documents=None):
        self.documents = documents or []
        self._collection = FakeCollection(self)

    def add_documents(self, documents, ids):
        self.documents.extend(documents)

    def similarity_search_with_score(self, query, k):
        terms = set(query.lower().split())
        scored = [
            (
                doc,
                -sum(term in doc.page_content.lower() for term in terms),
            )
            for doc in self.documents
        ]
        return sorted(scored, key=lambda item: item[1])[:k]

    def get(self, include=None):
        return {
            "ids": [doc.metadata["chunk_id"] for doc in self.documents],
            "metadatas": [doc.metadata for doc in self.documents],
        }


class FakeReranker:
    def __init__(self):
        self.calls = 0

    def predict(self, pairs):
        self.calls += 1
        return [float(len(content)) for _, content in pairs]


def make_service(reranker=None):
    return RAGService(
        embeddings=object(),
        chroma=FakeChroma(),
        reranker=reranker,
    )


def test_markdown_and_plain_text_preserve_metadata():
    service = make_service()
    markdown_docs = service.split_article(
        "article-1",
        "Refund Policy",
        "# Refund Policy\n## Eligibility\nRefunds are available within 30 days.",
        "manual",
        "created",
        "updated",
    )
    plain_docs = service.split_article(
        "article-2",
        "Password Reset",
        "Reset your password from the login page.",
        "faq",
    )

    assert markdown_docs[0].metadata["article_id"] == "article-1"
    assert "Refund Policy" in markdown_docs[0].metadata["section_headers"]
    assert markdown_docs[0].metadata["content_hash"]
    assert plain_docs[0].page_content == "Reset your password from the login page."
    assert plain_docs[0].metadata["title"] == "Password Reset"


def test_bm25_exact_keyword_retrieval_and_rrf_are_deterministic():
    service = make_service()
    service.index_article("refund", "Refund Policy", "Refunds take five days.", "manual")
    service.index_article("password", "Password Reset", "Reset your password.", "faq")

    first = service.retrieve("password", k=2)
    second = service.retrieve("password", k=2)

    assert first == second
    assert first[0]["article_id"] == "password"
    assert service.last_retrieval_metrics["bm25_candidates"] >= 1


def test_cross_encoder_is_reused_and_reranks_candidates():
    reranker = FakeReranker()
    service = make_service(reranker=reranker)
    service.index_article("a", "A", "short keyword", "faq")
    service.index_article("b", "B", "keyword with a substantially longer answer", "faq")

    results = service.retrieve("keyword", k=2)
    service.retrieve("keyword", k=2)

    assert reranker.calls == 2
    assert results[0]["article_id"] == "b"


def test_context_citations_are_derived_from_retrieved_metadata():
    service = make_service()
    context = service.format_context(
        [{
            "title": "Refund Policy",
            "section_headers": "Refund Policy > Eligibility",
            "article_id": "real-id",
            "content": "Refunds are available within 30 days.",
        }]
    )

    assert "[Source: Refund Policy | Section: Refund Policy > Eligibility | article_id: real-id]" in context
    assert "Invented Policy" not in context
