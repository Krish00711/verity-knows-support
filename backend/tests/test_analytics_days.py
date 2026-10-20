"""
Regression tests for the optional `days` query parameter on GET /api/analytics.

Verifies:
- days=7 returns exactly 7 entries in tickets_over_time
- days=30 returns exactly 30 entries in tickets_over_time
- days=90 returns exactly 90 entries in tickets_over_time
- Omitting days defaults to 30 entries
- days=5 returns 422 (FastAPI range validation)

Feature: verity-ui-overhaul
Property 11: Analytics time series entry count
"""
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient


def test_analytics_days_7_returns_7_entries():
    """days=7 must produce exactly 7 entries in tickets_over_time."""
    with patch("api.analytics.supabase") as mock_sb:
        mock_result = MagicMock()
        mock_result.data = []
        mock_sb.table.return_value.select.return_value.execute.return_value = mock_result
        mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value = mock_result
        mock_sb.auth.get_user.return_value = MagicMock(user=None)

        from fastapi.testclient import TestClient
        from main import app
        client = TestClient(app)

        response = client.get("/api/analytics?days=7")
        assert response.status_code == 200
        data = response.json()
        assert len(data["tickets_over_time"]) == 7


def test_analytics_days_30_returns_30_entries():
    """days=30 must produce exactly 30 entries in tickets_over_time."""
    with patch("api.analytics.supabase") as mock_sb:
        mock_result = MagicMock()
        mock_result.data = []
        mock_sb.table.return_value.select.return_value.execute.return_value = mock_result
        mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value = mock_result
        mock_sb.auth.get_user.return_value = MagicMock(user=None)

        from fastapi.testclient import TestClient
        from main import app
        client = TestClient(app)

        response = client.get("/api/analytics?days=30")
        assert response.status_code == 200
        data = response.json()
        assert len(data["tickets_over_time"]) == 30


def test_analytics_days_90_returns_90_entries():
    """days=90 must produce exactly 90 entries in tickets_over_time."""
    with patch("api.analytics.supabase") as mock_sb:
        mock_result = MagicMock()
        mock_result.data = []
        mock_sb.table.return_value.select.return_value.execute.return_value = mock_result
        mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value = mock_result
        mock_sb.auth.get_user.return_value = MagicMock(user=None)

        from fastapi.testclient import TestClient
        from main import app
        client = TestClient(app)

        response = client.get("/api/analytics?days=90")
        assert response.status_code == 200
        data = response.json()
        assert len(data["tickets_over_time"]) == 90


def test_analytics_default_returns_30_entries():
    """Omitting days parameter must produce 30 entries (default)."""
    with patch("api.analytics.supabase") as mock_sb:
        mock_result = MagicMock()
        mock_result.data = []
        mock_sb.table.return_value.select.return_value.execute.return_value = mock_result
        mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value = mock_result
        mock_sb.auth.get_user.return_value = MagicMock(user=None)

        from fastapi.testclient import TestClient
        from main import app
        client = TestClient(app)

        response = client.get("/api/analytics")
        assert response.status_code == 200
        data = response.json()
        assert len(data["tickets_over_time"]) == 30


def test_analytics_days_below_minimum_returns_422():
    """days=5 (below minimum of 7) must return HTTP 422."""
    with patch("api.analytics.supabase") as mock_sb:
        mock_sb.auth.get_user.return_value = MagicMock(user=None)

        from fastapi.testclient import TestClient
        from main import app
        client = TestClient(app)

        response = client.get("/api/analytics?days=5")
        assert response.status_code == 422
