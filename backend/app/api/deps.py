"""Shared FastAPI dependencies re-exported for convenience in routers."""
from app.core.security import get_current_user, require_role
from app.db.base import get_db

__all__ = ["get_current_user", "require_role", "get_db"]
