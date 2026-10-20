"""
Regression tests for ChatResponse.sources field.
Verifies that the sources field is populated when RAG retrieves documents
and is empty when no documents are retrieved.

Feature: verity-ui-overhaul
Property 12: Sources populated when docs retrieved
"""
from unittest.mock import MagicMock, patch
from agents.support_agent import SupportAgent
from agents.tool_registry import ToolRegistry


def make_fake_doc(title="Test Doc", source_type="faq", content="This is test content for the knowledge base."):
    return {
        "title": title,
        "source_type": source_type,
        "content": content,
        "article_id": "test-article-id",
        "chunk_id": "test-chunk-id",
        "company_id": "test-company",
        "score": 0.8,
        "section_headers": "",
        "content_hash": "abc123",
    }


def make_agent_with_docs(docs):
    """Creates a SupportAgent whose RAG service returns the given docs."""
    mock_rag = MagicMock()
    mock_rag.retrieve.return_value = docs
    mock_rag.format_context.return_value = "\n".join(
        f"[Source: {d['title']}]\n{d['content']}" for d in docs
    )
    registry = MagicMock(spec=ToolRegistry)
    registry.rag = mock_rag

    agent = SupportAgent(registry)

    # Mock the Mistral client to avoid real API calls
    mock_response = MagicMock()
    mock_response.choices[0].message.content = "Here is the answer based on the knowledge base."
    agent.client = MagicMock()
    agent.client.chat.return_value = mock_response

    return agent


def test_sources_populated_when_docs_retrieved():
    """When RAG returns documents, result['sources'] must be non-empty."""
    docs = [
        make_fake_doc("Refund Policy", "faq", "Refunds available within 30 days of purchase."),
        make_fake_doc("Password Reset", "manual", "Reset your password from the account settings page."),
    ]
    agent = make_agent_with_docs(docs)

    result = agent.process_message("How do I get a refund?", [], company_id="test-company")

    assert "sources" in result
    assert len(result["sources"]) == 2

    for source in result["sources"]:
        assert "title" in source
        assert "source_type" in source
        assert "excerpt" in source
        assert len(source["excerpt"]) <= 200


def test_sources_empty_when_no_docs_retrieved():
    """When RAG returns no documents, result['sources'] must be an empty list."""
    agent = make_agent_with_docs([])

    result = agent.process_message("Something completely unknown", [], company_id="test-company")

    assert "sources" in result
    assert result["sources"] == []


def test_excerpt_is_truncated_to_200_chars():
    """Excerpt must never exceed 200 characters regardless of chunk size."""
    long_content = "A" * 500  # 500 chars — well above the 200 char limit
    docs = [make_fake_doc("Long Doc", "manual", long_content)]
    agent = make_agent_with_docs(docs)

    result = agent.process_message("Tell me about long docs", [], company_id="test-company")

    assert len(result["sources"]) == 1
    assert len(result["sources"][0]["excerpt"]) <= 200


def test_sources_present_on_llm_failure():
    """Even when the LLM fails, the sources key must be present (as empty list)."""
    docs = [make_fake_doc()]
    mock_rag = MagicMock()
    mock_rag.retrieve.return_value = docs
    mock_rag.format_context.return_value = "[Source: Test Doc]\nContent here."
    registry = MagicMock(spec=ToolRegistry)
    registry.rag = mock_rag

    agent = SupportAgent(registry)
    # Make LLM fail
    agent.client = MagicMock()
    agent.client.chat.side_effect = RuntimeError("network failure")

    result = agent.process_message("any question", [], company_id="test-company")

    assert "sources" in result
    assert isinstance(result["sources"], list)
