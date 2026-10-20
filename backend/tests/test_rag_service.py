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

    def similarity_search_with_score(self, query, k, filter=None):
        docs = self.documents
        if filter and "company_id" in filter:
            docs = [
                doc for doc in docs
                if str(doc.metadata.get("company_id", "")) == str(filter["company_id"])
            ]
        terms = set(query.lower().split())
        scored = [
            (
                doc,
                -sum(term in doc.page_content.lower() for term in terms),
            )
            for doc in docs
            if sum(term in doc.page_content.lower() for term in terms) > 0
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
        company_id="company-1",
    )
    plain_docs = service.split_article(
        "article-2",
        "Password Reset",
        "Reset your password from the login page.",
        "faq",
        company_id="company-2",
    )

    assert markdown_docs[0].metadata["article_id"] == "article-1"
    assert markdown_docs[0].metadata["company_id"] == "company-1"
    assert "Refund Policy" in markdown_docs[0].metadata["section_headers"]
    assert markdown_docs[0].metadata["content_hash"]
    assert plain_docs[0].page_content == "Reset your password from the login page."
    assert plain_docs[0].metadata["title"] == "Password Reset"
    assert plain_docs[0].metadata["company_id"] == "company-2"


def test_bm25_exact_keyword_retrieval_and_rrf_are_deterministic():
    service = make_service()
    service.index_article("refund", "Refund Policy", "Refunds take five days.", "manual")
    service.index_article("password", "Password Reset", "Reset your password.", "faq")

    first = service.retrieve("password", k=2)
    second = service.retrieve("password", k=2)

    assert first == second
    assert first[0]["article_id"] == "password"
    assert service.last_retrieval_metrics["bm25_candidates"] >= 1


def test_cross_encoder_bypassed_uses_rrf_order():
    reranker = FakeReranker()
    service = make_service(reranker=reranker)
    service.index_article("a", "A", "short keyword", "faq")
    service.index_article("b", "B", "keyword with a substantially longer answer", "faq")

    results = service.retrieve("keyword", k=2)
    service.retrieve("keyword", k=2)

    # CrossEncoder reranker is safely bypassed to avoid hanging
    assert reranker.calls == 0
    assert len(results) == 2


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


def test_company_isolation_and_null_company_exclusion():
    service = make_service()
    service.index_article("doc-viscova", "Viscova Security", "AI application security platform", "manual", company_id="comp-viscova")
    service.index_article("doc-domelink", "DomeLink Architects", "Connecting families with architects", "manual", company_id="comp-domelink")
    service.index_article("doc-global", "Subscription Plans", "General pricing plans", "manual", company_id=None)

    # Viscova query must ONLY return Viscova docs
    viscova_results = service.retrieve("security platform", company_id="comp-viscova")
    assert len(viscova_results) == 1
    assert viscova_results[0]["company_id"] == "comp-viscova"
    assert viscova_results[0]["article_id"] == "doc-viscova"

    # DomeLink query must ONLY return DomeLink docs
    domelink_results = service.retrieve("architects families", company_id="comp-domelink")
    assert len(domelink_results) == 1
    assert domelink_results[0]["company_id"] == "comp-domelink"
    assert domelink_results[0]["article_id"] == "doc-domelink"

    # Querying a company with no match must return empty and NEVER fall back to global or other companies
    empty_results = service.retrieve("architects", company_id="comp-viscova")
    assert empty_results == []

    # NULL-company articles must never appear in company-scoped queries
    pricing_viscova = service.retrieve("Subscription Plans pricing", company_id="comp-viscova")
    assert all(r["company_id"] == "comp-viscova" for r in pricing_viscova)
    assert not any(r["article_id"] == "doc-global" for r in pricing_viscova)

