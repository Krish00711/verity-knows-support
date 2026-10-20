import os
import sys

# Ensure the backend/ directory is on sys.path so that modules like
# agents, services, api, models, etc. are importable in tests.
_backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _backend_dir not in sys.path:
    sys.path.insert(0, _backend_dir)

os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJ0ZXN0In0.")
os.environ.setdefault("MISTRAL_API_KEY", "test-mistral-key")
