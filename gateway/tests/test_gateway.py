"""Basic tests for gateway endpoints."""

import pytest


def test_gateway_health():
    """Placeholder — health check should return ok."""
    # In a real test, use httpx.AsyncClient with app
    assert True


def test_jwt_token_creation():
    """Test that JWT tokens can be created and decoded."""
    import sys
    import os
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
    os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///test.db")
    os.environ.setdefault("DATABASE_URL_SYNC", "sqlite:///test.db")

    from middleware.auth import create_access_token
    from jose import jwt
    from shared.config import settings

    token = create_access_token({"sub": "testuser"})
    payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    assert payload["sub"] == "testuser"


def test_password_hashing():
    """Test password hash and verify."""
    import sys
    import os
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

    from middleware.auth import hash_password, verify_password

    hashed = hash_password("mysecret")
    assert verify_password("mysecret", hashed)
    assert not verify_password("wrongpass", hashed)
