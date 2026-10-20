import secrets

from fastapi import APIRouter, Header, HTTPException
from services.s3_service import S3KnowledgeBaseService
from config import settings

router = APIRouter()


@router.get("/aws/knowledge-base/refund-policy")
def get_refund_policy(
    authorization: str | None = Header(default=None),
):
    expected_token = settings.AWS_DEMO_TOKEN

    if not expected_token:
        raise HTTPException(
            status_code=503,
            detail="AWS demo endpoint is not configured",
        )

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Bearer token required",
        )

    supplied_token = authorization.removeprefix("Bearer ").strip()

    if not secrets.compare_digest(supplied_token, expected_token):
        raise HTTPException(
            status_code=401,
            detail="Invalid token",
        )

    try:
        service = S3KnowledgeBaseService()
        content = service.get_refund_policy()
        return {
            "source": "AWS S3",
            "bucket": service.bucket,
            "document": "refund-policy.txt",
            "content": content,
        }
    except RuntimeError:
        raise HTTPException(
            status_code=502,
            detail="Could not retrieve the document from AWS S3",
        )
