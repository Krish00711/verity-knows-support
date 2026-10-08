from services.llm_service import LLMService


def test_empty_context_refuses_without_calling_model():
    service = LLMService()

    class UnexpectedClient:
        def chat(self, **kwargs):
            raise AssertionError("empty context must not call the model")

    service.client = UnexpectedClient()
    result = service.generate_response("What is the refund limit?", "", [])

    assert result["needs_escalation"] is True
    assert "don't have enough information" in result["answer"]


def test_model_failure_does_not_return_fabricated_answer():
    service = LLMService()

    class FailingClient:
        def chat(self, **kwargs):
            raise RuntimeError("network unavailable")

    service.client = FailingClient()
    result = service.generate_response(
        "What is the refund limit?",
        "[Source: Refund Policy | article_id: real-id]\nRefunds are available within 30 days.",
        [],
    )

    assert "temporarily unavailable" in result["answer"]
    assert "reset your password" not in result["answer"].lower()
