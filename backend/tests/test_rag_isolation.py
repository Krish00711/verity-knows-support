import pytest
from langchain.schema import Document
from services.rag_service import RAGService
from tests.test_rag_service import FakeChroma, FakeCollection


def test_strict_company_isolation():
    chroma = FakeChroma()
    service = RAGService(embeddings=object(), chroma=chroma)

    service.index_article(
        article_id="art-viscova",
        title="Viscova Security",
        content="Viscova provides AI application security infrastructure.",
        source_type="manual",
        company_id="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    )
    service.index_article(
        article_id="art-domelink",
        title="DomeLink Architecture",
        content="DomeLink connects homeowners with verified architects.",
        source_type="manual",
        company_id="bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
    )
    service.index_article(
        article_id="art-null",
        title="Subscription and Plans",
        content="Pricing plans: Starter $10, Pro $20, Enterprise $50.",
        source_type="manual",
        company_id=None,
    )

    # 1. Viscova query returns Viscova only
    viscova_res = service.retrieve("security infrastructure", company_id="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")
    assert len(viscova_res) >= 1
    for doc in viscova_res:
        assert doc["company_id"] == "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
        assert doc["article_id"] == "art-viscova"

    # 2. DomeLink query returns DomeLink only
    domelink_res = service.retrieve("architects homeowners", company_id="bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb")
    assert len(domelink_res) >= 1
    for doc in domelink_res:
        assert doc["company_id"] == "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"
        assert doc["article_id"] == "art-domelink"

    # 3. DomeLink query for Viscova topic returns empty, NEVER leaks Viscova
    cross_res = service.retrieve("security infrastructure", company_id="bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb")
    assert cross_res == []

    # 4. Viscova query for pricing returns empty, NEVER leaks NULL-company article
    null_leak_res = service.retrieve("pricing plans", company_id="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")
    assert null_leak_res == []
    for doc in null_leak_res:
        assert doc["article_id"] != "art-null"


def test_stale_chunks_cleanup_logic():
    chroma = FakeChroma()
    service = RAGService(embeddings=object(), chroma=chroma)

    # Manually add an obsolete chunk
    stale_doc = Document(
        page_content="Old obsolete chunk",
        metadata={
            "article_id": "old-deleted-article",
            "chunk_id": "stale-chunk-123",
            "company_id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
            "title": "Old Article",
        },
    )
    chroma.add_documents([stale_doc], ids=["stale-chunk-123"])
    service._lexical_documents["stale-chunk-123"] = {
        "content": stale_doc.page_content,
        **stale_doc.metadata,
    }

    # Verify stale chunk exists
    stored = chroma.get(include=["metadatas"])
    assert "stale-chunk-123" in stored["ids"]

    # Simulate cleanup: active_chunk_ids does not contain stale-chunk-123
    active_chunk_ids = set()
    expected_ids = set()
    stale_ids = [
        chunk_id
        for chunk_id, metadata in zip(
            stored.get("ids", []), stored.get("metadatas", [])
        )
        if not metadata
        or str(metadata.get("article_id")) not in expected_ids
        or chunk_id not in active_chunk_ids
    ]

    assert "stale-chunk-123" in stale_ids
    chroma._collection.delete(ids=stale_ids)
    for cid in stale_ids:
        service._lexical_documents.pop(cid, None)

    stored_after = chroma.get(include=["metadatas"])
    assert "stale-chunk-123" not in stored_after["ids"]
    assert "stale-chunk-123" not in service._lexical_documents


def test_unsupported_questions_escalation():
    from agents.support_agent import SupportAgent
    from agents.tool_registry import ToolRegistry

    chroma = FakeChroma()
    rag = RAGService(embeddings=object(), chroma=chroma)
    registry = ToolRegistry(rag)
    agent = SupportAgent(registry)

    # Mock client to return escalation or check prompt
    class FakeMistralClient:
        def chat(self, model, messages):
            system_msg = messages[0].content
            # If context was empty
            if "The knowledge base returned no relevant results" in system_msg:
                class Choice:
                    class Message:
                        content = "I don't have enough information to answer this directly. I've recorded this for a human agent to follow up."
                    message = Message()
                class Resp:
                    choices = [Choice()]
                return Resp()

            class Choice:
                class Message:
                    content = "Viscova is an AI security platform [Viscova Security]."
                message = Message()
            class Resp:
                choices = [Choice()]
            return Resp()

    agent.client = FakeMistralClient()

    # Query with no matching context
    result = agent.process_message(
        user_message="How much does Viscova cost?",
        history=[],
        company_id="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    )
    assert result["needs_escalation"] is True
    assert result["sources_used"] == 0
    assert "don't have enough information" in result["answer"].lower()
