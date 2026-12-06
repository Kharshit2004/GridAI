"""
Stage 9 — Tests for AI Appliance Scheduling and Load Optimization API.
"""
import os, sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models import User, UserRole, Appliance, Optimization, Solar, Battery, EV
from app.auth.utils import get_password_hash

client = TestClient(app)

TEST_EMAIL = "opttest@gmail.com"
TEST_PASSWORD = "testpassword123"


def setup_opt_user():
    db = SessionLocal()
    user = db.query(User).filter_by(email=TEST_EMAIL).first()
    if not user:
        user = User(
            full_name="Optimization Tester",
            email=TEST_EMAIL,
            hashed_password=get_password_hash(TEST_PASSWORD),
            role=UserRole.USER,
            is_active=True,
            is_verified=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # Clean old records
    db.query(Optimization).filter_by(user_id=user.id).delete()
    db.query(Appliance).filter_by(user_id=user.id).delete()
    db.query(Solar).filter_by(user_id=user.id).delete()
    db.query(EV).filter_by(user_id=user.id).delete()

    # Add test appliances and assets
    app1 = Appliance(user_id=user.id, name="Smart Washing Machine", power_watts=2000, daily_usage_hours=1.5, is_flexible=True)
    app2 = Appliance(user_id=user.id, name="Dishwasher", power_watts=1500, daily_usage_hours=1.0, is_flexible=True)
    solar = Solar(user_id=user.id, is_installed=True, capacity_kw=3.5)
    ev = EV(user_id=user.id, has_ev=True, battery_capacity_kwh=40.0, current_charge_percent=40.0)

    db.add_all([app1, app2, solar, ev])
    db.commit()
    db.close()


def cleanup_opt_user():
    db = SessionLocal()
    user = db.query(User).filter_by(email=TEST_EMAIL).first()
    if user:
        db.query(Optimization).filter_by(user_id=user.id).delete()
        db.query(Appliance).filter_by(user_id=user.id).delete()
        db.query(Solar).filter_by(user_id=user.id).delete()
        db.query(EV).filter_by(user_id=user.id).delete()
        db.delete(user)
        db.commit()
    db.close()


def get_auth_token():
    resp = client.post("/api/auth/login", data={"username": TEST_EMAIL, "password": TEST_PASSWORD})
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    return resp.json()["access_token"]


def run_tests():
    print("\n--- Starting Stage 9 Optimization Tests ---")
    setup_opt_user()
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    passed = 0
    total = 0

    # 1. Test Generate Optimization Plan
    total += 1
    print("\n[1] POST /api/optimization/generate")
    plan_resp = client.post("/api/optimization/generate", json={
        "goal": "BALANCED",
        "off_peak_tariff": 4.0,
        "peak_tariff": 10.5
    }, headers=headers)
    assert plan_resp.status_code == 200, f"Expected 200, got {plan_resp.status_code} {plan_resp.text}"
    plan_data = plan_resp.json()
    print(f"  Total Cost Savings: ₹{plan_data['total_cost_savings_inr']}")
    print(f"  Total Carbon Saved: {plan_data['total_carbon_saved_kg']} kg CO₂")
    print(f"  Schedules Generated: {len(plan_data['schedules'])}")
    print(f"  Recommendations Created: {len(plan_data['created_recommendations'])}")
    assert plan_data["total_cost_savings_inr"] > 0
    assert len(plan_data["schedules"]) >= 2
    assert len(plan_data["created_recommendations"]) >= 2
    print("  ✓ PASS: Plan generated with savings and schedules")
    passed += 1

    # 2. Test Get User Optimizations List
    total += 1
    print("\n[2] GET /api/optimization/")
    list_resp = client.get("/api/optimization/", headers=headers)
    assert list_resp.status_code == 200
    opt_list = list_resp.json()
    assert len(opt_list) >= 2
    first_opt = opt_list[0]
    print(f"  Fetched {len(opt_list)} recommendations. Top item: '{first_opt['title']}' ({first_opt['status']})")
    print("  ✓ PASS: Successfully listed user recommendations")
    passed += 1

    # 3. Test Accept Recommendation (Status Update)
    total += 1
    print(f"\n[3] PATCH /api/optimization/{first_opt['id']}/status")
    patch_resp = client.patch(f"/api/optimization/{first_opt['id']}/status", json={
        "status": "ACCEPTED",
        "user_note": "Enabled smart timer"
    }, headers=headers)
    assert patch_resp.status_code == 200
    updated_opt = patch_resp.json()
    assert updated_opt["status"] == "ACCEPTED"
    assert updated_opt["user_note"] == "Enabled smart timer"
    print("  ✓ PASS: Recommendation successfully accepted")
    passed += 1

    # Cleanup
    cleanup_opt_user()

    print(f"\n============================================================")
    print(f"Results: {passed} passed, 0 failed out of {total} tests")
    print(f"============================================================")
    if passed == total:
        print("ALL STAGE 9 OPTIMIZATION TESTS PASSED ✓\n")


if __name__ == "__main__":
    run_tests()
