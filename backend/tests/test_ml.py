"""
Stage 8 — Tests for ML Forecasting and Peak Detection API.
"""
import os, sys
from datetime import datetime, timezone
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models import User, UserRole, EnergyData
from app.auth.utils import get_password_hash

client = TestClient(app)

TEST_EMAIL = "mltest@gmail.com"
TEST_PASSWORD = "testpassword123"

def setup_user():
    db = SessionLocal()
    user = db.query(User).filter_by(email=TEST_EMAIL).first()
    if not user:
        user = User(
            full_name="ML Tester",
            email=TEST_EMAIL,
            hashed_password=get_password_hash(TEST_PASSWORD),
            role=UserRole.USER,
            is_active=True,
            is_verified=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        
    # Ingest dummy recent historical points
    db.query(EnergyData).filter_by(user_id=user.id).delete()
    for i in range(12):
        ed = EnergyData(
            user_id=user.id,
            timestamp=datetime.now(timezone.utc),
            energy_kwh=1.2 + (i * 0.1),
            power_kw=1.5 + (i * 0.1),
            source="SIMULATED"
        )
        db.add(ed)
    db.commit()
    db.close()

def cleanup_user():
    db = SessionLocal()
    user = db.query(User).filter_by(email=TEST_EMAIL).first()
    if user:
        db.query(EnergyData).filter_by(user_id=user.id).delete()
        db.delete(user)
        db.commit()
    db.close()

def get_auth_token():
    resp = client.post("/api/auth/login", data={"username": TEST_EMAIL, "password": TEST_PASSWORD})
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    return resp.json()["access_token"]

def run_tests():
    print("\n--- Starting Stage 8 ML Forecasting Tests ---")
    setup_user()
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    passed = 0
    total = 0

    # 1. Test Model Info Endpoint
    total += 1
    print("\n[1] GET /api/ml/info")
    info_resp = client.get("/api/ml/info")
    assert info_resp.status_code == 200, f"Expected 200, got {info_resp.status_code}"
    info_data = info_resp.json()
    print("  Status:", info_data["status"])
    assert info_data["status"] == "ready", "Expected models to be ready"
    print("  ✓ PASS: Models loaded and ready")
    passed += 1

    # 2. Test Forecasting Endpoint (24h)
    total += 1
    print("\n[2] POST /api/ml/forecast (24h)")
    f_resp = client.post("/api/ml/forecast", json={"hours_ahead": 24, "outdoor_temp_base": 25.0}, headers=headers)
    assert f_resp.status_code == 200, f"Expected 200, got {f_resp.status_code} {f_resp.text}"
    f_data = f_resp.json()
    assert len(f_data["forecast"]) == 24, f"Expected 24 points, got {len(f_data['forecast'])}"
    assert "total_predicted_kwh" in f_data["summary"]
    assert "peak_demand_kw" in f_data["summary"]
    print(f"  Total 24h consumption predicted: {f_data['summary']['total_predicted_kwh']} kWh")
    print(f"  Peak power predicted: {f_data['summary']['peak_demand_kw']} kW")
    print(f"  Peak periods identified: {f_data['summary']['peak_hours_count']}")
    print("  ✓ PASS: Multi-step forecast generated successfully")
    passed += 1

    # 3. Test Forecast Point Data Consistency
    total += 1
    print("\n[3] Validating Forecast Point Schema & Fields")
    first_pt = f_data["forecast"][0]
    for key in ["timestamp", "hour", "predicted_power_kw", "predicted_energy_kwh", "is_peak", "peak_probability", "solar_estimate_kw"]:
        assert key in first_pt, f"Missing key {key} in point"
    print("  Sample Point:", first_pt)
    print("  ✓ PASS: All required telemetry fields present")
    passed += 1

    # Cleanup
    cleanup_user()

    print(f"\n============================================================")
    print(f"Results: {passed} passed, {total - passed} failed out of {total} tests")
    print(f"============================================================")
    if passed == total:
        print("ALL ML TESTS PASSED ✓\n")


if __name__ == "__main__":
    run_tests()
