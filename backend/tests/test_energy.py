"""
Stage 7 — Tests for energy data ingestion and dashboard APIs.
"""
import os, sys
from datetime import datetime, timezone
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models import User, EnergyData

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
    # Clean up
    db = SessionLocal()
    db.query(User).filter(User.email == "energytest@gmail.com").delete()
    db.commit()
    db.close()

    client.post("/api/auth/register", json={
        "full_name": "Energy Tester",
        "email": "energytest@gmail.com",
        "password": "password123",
    })

    db = SessionLocal()
    user = db.query(User).filter_by(email="energytest@gmail.com").first()
    code = user.verification_code
    db.close()

    client.post("/api/auth/verify-email", json={"email": "energytest@gmail.com", "code": code})
    resp = client.post("/api/auth/login", data={"username": "energytest@gmail.com", "password": "password123"})
    return resp.json()["access_token"]


print("=" * 60)
print("Stage 7 — Energy Data & Dashboard API Tests")
print("=" * 60)

token = setup_user()
headers = {"Authorization": f"Bearer {token}"}

# ─────────────────────────────────────────────────────────────
print("\n[1] POST /api/energy/ingest → Insert new reading")
resp = client.post("/api/energy/ingest", headers=headers, json={
    "timestamp": datetime.now(timezone.utc).isoformat(),
    "energy_kwh": 5.2,
    "power_kw": 1.1,
    "source": "SIMULATED"
})
test("Returns 201", resp.status_code == 201)
data = resp.json()
test("energy_kwh is 5.2", data["energy_kwh"] == 5.2)

# Insert a few more points for the summary
client.post("/api/energy/ingest", headers=headers, json={
    "timestamp": datetime.now(timezone.utc).isoformat(),
    "energy_kwh": 3.8,
    "power_kw": 2.5,
    "source": "SIMULATED"
})

# ─────────────────────────────────────────────────────────────
print("\n[2] GET /api/energy/summary → Dashboard aggregated stats")
resp = client.get("/api/energy/summary", headers=headers)
test("Returns 200", resp.status_code == 200)
summary = resp.json()
test("total_consumption_kwh is sum of ingested", summary["total_consumption_kwh"] == 9.0)
test("peak_demand_kw is max of ingested", summary["peak_demand_kw"] == 2.5)

# ─────────────────────────────────────────────────────────────
print("\n[3] GET /api/energy/timeseries → Dashboard charts data")
resp = client.get("/api/energy/timeseries", headers=headers)
test("Returns 200", resp.status_code == 200)
ts = resp.json()
test("Has history array", "history" in ts)
test("Has prediction array", "prediction" in ts)
test("History has 2 points", len(ts["history"]) == 2)

# ─────────────────────────────────────────────────────────────
# Cleanup
db = SessionLocal()
db.query(User).filter(User.email == "energytest@gmail.com").delete()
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
