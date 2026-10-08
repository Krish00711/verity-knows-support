from database import supabase
import logging

logger = logging.getLogger(__name__)

ACME_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"


def get_company_for_user(user_id: str) -> dict | None:
    """
    Look up the company for an authenticated agent via company_members.
    Returns the company row dict or None if no membership found.
    """
    try:
        res = (
            supabase.table("company_members")
            .select("company_id, role, companies(id, name, slug, status)")
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )
        if not res.data:
            return None
        row = res.data[0]
        company = row.get("companies")
        if not company:
            return None
        return {
            "company_id": row["company_id"],
            "role": row["role"],
            "name": company.get("name", ""),
            "slug": company.get("slug", ""),
        }
    except Exception as e:
        logger.error("get_company_for_user failed for user %s: %s", user_id, e)
        return None


def get_all_companies() -> list[dict]:
    """Return all active companies (name, id, slug) for customer company selection."""
    try:
        res = (
            supabase.table("companies")
            .select("id, name, slug, description")
            .eq("status", "active")
            .order("name")
            .execute()
        )
        return res.data or []
    except Exception as e:
        logger.error("get_all_companies failed: %s", e)
        return []
