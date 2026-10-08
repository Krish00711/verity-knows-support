from fastapi import APIRouter
from services.company_service import get_all_companies

router = APIRouter()


@router.get("/companies")
def list_companies():
    """Public endpoint: returns active companies for customer company-selection screen."""
    return get_all_companies()
