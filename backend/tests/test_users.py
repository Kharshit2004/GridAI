"""
Stage 5 — Tests for user profile endpoints and protected routes.
Tests:
  1. GET /api/users/me without token → 401
  2. GET /api/users/me with valid token → 200 + correct data
  3. PUT /api/users/me → updates full_name
  4. GET /api/users/me with bogus token → 401
"""
import os, sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models import User

client = TestClient(app)

passed = 0
failed = 0


def test(name, condition):
    global passed, failed
    if condition:
        print(f"  ✓ PASS: {name}")
        passed += 1
    else:
        print(f"  ✗ FAIL: {name}")
        failed += 1


def setup_user():
    """Register + verify + login → return access token."""
    # Clean up any leftover test user
    db = SessionLocal()
    db.query(User).filter(User.email == "stage5user@gmail.com").delete()
    db.commit()
    db.close()

    # Register
    resp = client.post("/api/auth/register", json={
        "full_name": "Stage Five User",
        "email": "stage5user@gmail.com",
        "password": "testpass123",
    })
    assert resp.status_code == 201, f"Register failed: {resp.text}"

    # Grab verification code from DB
    db = SessionLocal()
    user = db.query(User).filter_by(email="stage5user@gmail.com").first()
    code = user.verification_code
    db.close()

    # Verify email
    resp = client.post("/api/auth/verify-email", json={
        "email": "stage5user@gmail.com",
        "code": code,
    })
    assert resp.status_code == 200, f"Verify failed: {resp.text}"

    # Login
    resp = client.post("/api/auth/login", data={
        "username": "stage5user@gmail.com",
        "password": "testpass123",
    })
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    return resp.json()["access_token"]


print("=" * 60)
print("Stage 5 — User Profile & Protected Routes Tests")
print("=" * 60)

# Setup
token = setup_user()
auth_header = {"Authorization": f"Bearer {token}"}

# ─────────────────────────────────────────────────────────────
print("\n[1] GET /api/users/me WITHOUT token → 401")
resp = client.get("/api/users/me")
test("Returns 401", resp.status_code == 401)

# ─────────────────────────────────────────────────────────────
print("\n[2] GET /api/users/me WITH valid token → 200")
resp = client.get("/api/users/me", headers=auth_header)
test("Returns 200", resp.status_code == 200)
data = resp.json()
test("Has id", "id" in data)
test("full_name correct", data["full_name"] == "Stage Five User")
test("email correct", data["email"] == "stage5user@gmail.com")
test("role is USER", data["role"] == "USER")
test("is_verified True", data["is_verified"] is True)

# ─────────────────────────────────────────────────────────────
print("\n[3] PUT /api/users/me → update full_name")
resp = client.put("/api/users/me", headers=auth_header, json={
    "full_name": "Updated Stage5",
})
test("Returns 200", resp.status_code == 200)
data = resp.json()
test("full_name updated", data["full_name"] == "Updated Stage5")

# Verify persistence
resp = client.get("/api/users/me", headers=auth_header)
test("GET confirms update", resp.json()["full_name"] == "Updated Stage5")

# ─────────────────────────────────────────────────────────────
print("\n[4] GET /api/users/me with BOGUS token → 401")
resp = client.get("/api/users/me", headers={"Authorization": "Bearer invalid.token.here"})
test("Returns 401", resp.status_code == 401)

# ─────────────────────────────────────────────────────────────
print("\n[5] PUT /api/users/me without token → 401")
resp = client.put("/api/users/me", json={"full_name": "Hacker"})
test("Returns 401", resp.status_code == 401)

# ─────────────────────────────────────────────────────────────
# Cleanup
db = SessionLocal()
db.query(User).filter(User.email == "stage5user@gmail.com").delete()
db.commit()
db.close()

print()
print("=" * 60)
print(f"Results: {passed} passed, {failed} failed out of {passed + failed} tests")
print("=" * 60)
if failed == 0:
    print("ALL TESTS PASSED ✓")
else:
    print(f"SOME TESTS FAILED ✗")
    sys.exit(1)
