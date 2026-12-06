"""
Stage 10 — Tests for Alerts API and Real-Time WebSocket Streaming.
"""
import os, sys, json
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models import User, UserRole, Alert, AlertType, AlertSeverity
from app.auth.utils import get_password_hash

client = TestClient(app)

TEST_EMAIL = "alerttest@gmail.com"
TEST_PASSWORD = "testpassword123"


def setup_alert_user():
    db = SessionLocal()
    user = db.query(User).filter_by(email=TEST_EMAIL).first()
    if not user:
        user = User(
            full_name="Alert Tester",
            email=TEST_EMAIL,
            hashed_password=get_password_hash(TEST_PASSWORD),
            role=UserRole.USER,
            is_active=True,
            is_verified=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    db.query(Alert).filter_by(user_id=user.id).delete()

    a1 = Alert(
        user_id=user.id,
        alert_type=AlertType.HIGH_CONSUMPTION,
        severity=AlertSeverity.WARNING,
        title="High Power Draw Warning",
        message="Current power consumption exceeds safe threshold: 4.5 kW",
        is_read=False
    )
    a2 = Alert(
        user_id=user.id,
        alert_type=AlertType.PREDICTED_PEAK,
        severity=AlertSeverity.INFO,
        title="Upcoming Peak Period",
        message="Predicted grid peak demand between 7 PM and 9 PM",
        is_read=False
    )
    db.add_all([a1, a2])
    db.commit()
    db.close()


def cleanup_alert_user():
    db = SessionLocal()
    user = db.query(User).filter_by(email=TEST_EMAIL).first()
    if user:
        db.query(Alert).filter_by(user_id=user.id).delete()
        db.delete(user)
        db.commit()
    db.close()


def get_auth_token():
    resp = client.post("/api/auth/login", data={"username": TEST_EMAIL, "password": TEST_PASSWORD})
    assert resp.status_code == 200
    return resp.json()["access_token"]


def run_tests():
    print("\n--- Starting Stage 10 Alert & WebSocket Tests ---")
    setup_alert_user()
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    passed = 0
    total = 0

    # 1. Test GET /api/alerts/
    total += 1
    print("\n[1] GET /api/alerts/")
    resp = client.get("/api/alerts/", headers=headers)
    assert resp.status_code == 200
    alerts = resp.json()
    assert len(alerts) >= 2
    first_alert = alerts[0]
    print(f"  Retrieved {len(alerts)} alerts. Top: '{first_alert['title']}' [severity: {first_alert['severity']}]")
    print("  ✓ PASS: Successfully listed user alerts")
    passed += 1

    # 2. Test PATCH /api/alerts/{id}/read
    total += 1
    print(f"\n[2] PATCH /api/alerts/{first_alert['id']}/read")
    read_resp = client.patch(f"/api/alerts/{first_alert['id']}/read", json={"is_read": True}, headers=headers)
    assert read_resp.status_code == 200
    assert read_resp.json()["is_read"] is True
    print("  ✓ PASS: Successfully marked individual alert as read")
    passed += 1

    # 3. Test POST /api/alerts/mark-all-read
    total += 1
    print("\n[3] POST /api/alerts/mark-all-read")
    all_read_resp = client.post("/api/alerts/mark-all-read", headers=headers)
    assert all_read_resp.status_code == 200
    print("  ✓ PASS: Successfully marked all alerts as read")
    passed += 1

    # 4. Test WebSocket Endpoint /ws/energy/live
    total += 1
    print("\n[4] WebSocket /ws/energy/live connection & heartbeat")
    with client.websocket_connect(f"/ws/energy/live?token={token}") as websocket:
        init_data = websocket.receive_json()
        assert init_data["type"] == "CONNECTION_ESTABLISHED"
        print("  Connection acknowledged:", init_data["message"])
        
        # Test ping/pong
        websocket.send_text("ping")
        pong = websocket.receive_text()
        assert pong == "pong"
        print("  Heartbeat Verified: ping -> pong")
        print("  ✓ PASS: WebSocket connection handshake and protocol functioning")
    passed += 1

    # Cleanup
    cleanup_alert_user()

    print(f"\n============================================================")
    print(f"Results: {passed} passed, 0 failed out of {total} tests")
    print(f"============================================================")
    if passed == total:
        print("ALL STAGE 10 TESTS PASSED ✓\n")


if __name__ == "__main__":
    run_tests()
