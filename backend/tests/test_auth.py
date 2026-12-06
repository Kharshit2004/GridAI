"""
Tests for authentication endpoints.
Covers registration, email verification, login, password reset.
"""
import os, sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal, engine, Base
from app.models import User
from app.auth import utils

client = TestClient(app)

# Ensure a fresh DB for tests (drop/create)
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

def get_db():
    return SessionLocal()

# Helper to cleanup email verification codes etc.

def test_register_and_verify():
    # Register a new user
    resp = client.post("/api/auth/register", json={
        "full_name": "Test User",
        "email": "testuser@example.com",
        "password": "strongpass"
    })
    assert resp.status_code == 201, resp.text
    # Grab the user from DB to get verification code
    db = get_db()
    user = db.query(User).filter_by(email="testuser@example.com").first()
    assert user is not None
    code = user.verification_code
    db.close()
    # Verify email
    resp = client.post("/api/auth/verify-email", json={"email": "testuser@example.com", "code": code})
    assert resp.status_code == 200, resp.text
    # Login should succeed now
    resp = client.post("/api/auth/login", data={"username": "testuser@example.com", "password": "strongpass"})
    assert resp.status_code == 200, resp.text
    tokens = resp.json()
    assert "access_token" in tokens
    assert tokens["token_type"] == "bearer"

def test_password_reset_flow():
    # Initiate forgot password
    resp = client.post("/api/auth/forgot-password", json={"email": "testuser@example.com"})
    assert resp.status_code == 200, resp.text
    # Retrieve reset token from DB
    db = get_db()
    user = db.query(User).filter_by(email="testuser@example.com").first()
    token = user.reset_token
    db.close()
    assert token is not None
    # Reset password
    resp = client.post("/api/auth/reset-password", json={
        "email": "testuser@example.com",
        "token": token,
        "new_password": "newstrongpass"
    })
    assert resp.status_code == 200, resp.text
    # Login with new password
    resp = client.post("/api/auth/login", data={"username": "testuser@example.com", "password": "newstrongpass"})
    assert resp.status_code == 200, resp.text

if __name__ == "__main__":
    test_register_and_verify()
    test_password_reset_flow()
    print("Auth tests passed")
