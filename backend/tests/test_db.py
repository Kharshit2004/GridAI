"""
GridAI — Stage 3 CRUD Test Script
Tests: INSERT, READ, UPDATE, DELETE, invalid data, relationships, foreign keys.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app.models import (
    User, UserRole, Household, Appliance, Solar, Battery, EV,
    EnergyData, DataSource, Prediction, PredictionType, PredictionHorizon,
    Alert, AlertType, AlertSeverity, Optimization, OptimizationGoal,
    OptimizationStatus, GridData
)
from datetime import datetime

db = SessionLocal()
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


print("=" * 60)
print("Stage 3 — CRUD Tests")
print("=" * 60)

# ── Cleanup any previous test data ──────────────────────────────
db.query(User).filter(User.email.in_([
    "testuser@gridai.test", "admin@gridai.test"
])).delete(synchronize_session=False)
db.commit()

# ─────────────────────────────────────────────────────────────────
print("\n[1] User CREATE & READ")
user = User(
    full_name="Test Consumer",
    email="testuser@gridai.test",
    hashed_password="hashed_password_placeholder",
    role=UserRole.USER,
    is_active=True,
    is_verified=True,
)
db.add(user)
db.commit()
db.refresh(user)
test("User created with ID", user.id is not None)
test("User email correct", user.email == "testuser@gridai.test")
test("User role is USER", user.role == UserRole.USER)
test("User is_active True", user.is_active is True)

# READ
fetched = db.query(User).filter_by(email="testuser@gridai.test").first()
test("User fetched from DB", fetched is not None)
test("User full_name correct", fetched.full_name == "Test Consumer")

# ─────────────────────────────────────────────────────────────────
print("\n[2] User UPDATE")
fetched.full_name = "Updated Consumer"
db.commit()
db.refresh(fetched)
test("User full_name updated", fetched.full_name == "Updated Consumer")

# ─────────────────────────────────────────────────────────────────
print("\n[3] Household CREATE & FOREIGN KEY")
household = Household(
    user_id=user.id,
    household_size=4,
    location="New Delhi, India",
    tariff_per_kwh=7.50,
)
db.add(household)
db.commit()
db.refresh(household)
test("Household created", household.id is not None)
test("Household links to user", household.user_id == user.id)

# ─────────────────────────────────────────────────────────────────
print("\n[4] Appliance CREATE")
ac = Appliance(
    user_id=user.id,
    name="Air Conditioner",
    power_watts=1500,
    daily_usage_hours=6.0,
    is_flexible=False,
)
washer = Appliance(
    user_id=user.id,
    name="Washing Machine",
    power_watts=800,
    daily_usage_hours=1.5,
    preferred_start_time="22:00",
    is_flexible=True,
)
db.add_all([ac, washer])
db.commit()
appliances = db.query(Appliance).filter_by(user_id=user.id).all()
test("2 appliances created", len(appliances) == 2)
test("AC power correct", ac.power_watts == 1500)
test("Washer is flexible", washer.is_flexible is True)
test("AC daily kWh", abs(ac.daily_kwh - 9.0) < 0.01)

# ─────────────────────────────────────────────────────────────────
print("\n[5] Solar, Battery, EV CREATE")
solar = Solar(user_id=user.id, is_installed=True, capacity_kw=3.5, panel_count=10)
battery = Battery(user_id=user.id, is_installed=True, capacity_kwh=10.0, current_charge_percent=85.0)
ev = EV(user_id=user.id, has_ev=True, battery_capacity_kwh=40.0, charge_start_time="23:00")
db.add_all([solar, battery, ev])
db.commit()
test("Solar created", solar.id is not None)
test("Battery SoC correct", battery.current_charge_percent == 85.0)
test("EV has_ev True", ev.has_ev is True)

# ─────────────────────────────────────────────────────────────────
print("\n[6] EnergyData CREATE & RELATIONSHIPS")
e1 = EnergyData(
    user_id=user.id,
    timestamp=datetime(2024, 1, 15, 14, 0, 0),
    energy_kwh=2.3,
    power_kw=2.3,
    voltage=230.4,
    frequency=50.02,
    source=DataSource.SIMULATED,
)
e2 = EnergyData(
    user_id=user.id,
    timestamp=datetime(2024, 1, 15, 15, 0, 0),
    energy_kwh=2.8,
    power_kw=2.8,
    source=DataSource.SIMULATED,
)
db.add_all([e1, e2])
db.commit()
energy_records = db.query(EnergyData).filter_by(user_id=user.id).all()
test("2 EnergyData records created", len(energy_records) == 2)
test("Energy source is SIMULATED", e1.source == DataSource.SIMULATED)

# ─────────────────────────────────────────────────────────────────
print("\n[7] Prediction CREATE")
pred = Prediction(
    user_id=user.id,
    prediction_type=PredictionType.CONSUMPTION,
    horizon=PredictionHorizon.NEXT_24H,
    predicted_value=28.4,
    confidence=0.94,
    model_name="RandomForest",
    explanation="Higher evening demand expected based on historical patterns.",
)
db.add(pred)
db.commit()
test("Prediction created", pred.id is not None)
test("Prediction confidence correct", pred.confidence == 0.94)

# ─────────────────────────────────────────────────────────────────
print("\n[8] Alert CREATE")
alert = Alert(
    user_id=user.id,
    alert_type=AlertType.PREDICTED_PEAK,
    severity=AlertSeverity.WARNING,
    title="Peak Demand Predicted at 19:30",
    message="Predicted load of 4.8 kW — consider shifting dishwasher and EV charging.",
    is_read=False,
)
db.add(alert)
db.commit()
test("Alert created", alert.id is not None)
test("Alert is unread", alert.is_read is False)

# Mark as read
alert.is_read = True
alert.read_at = datetime.utcnow()
db.commit()
db.refresh(alert)
test("Alert marked as read", alert.is_read is True)

# ─────────────────────────────────────────────────────────────────
print("\n[9] Optimization CREATE")
opt = Optimization(
    user_id=user.id,
    goal=OptimizationGoal.SAVE_MONEY,
    title="Schedule Washing Machine to 10:00 PM",
    recommendation="Run washing machine after 10:00 PM to avoid peak tariff window.",
    reason="Appliance is flexible and predicted grid load drops significantly after 10 PM.",
    estimated_energy_saving_kwh=1.8,
    estimated_cost_saving_inr=13.50,
    estimated_carbon_reduction_kg=1.2,
    status=OptimizationStatus.PENDING,
)
db.add(opt)
db.commit()
test("Optimization created", opt.id is not None)
test("Optimization status PENDING", opt.status == OptimizationStatus.PENDING)

# Accept it
opt.status = OptimizationStatus.ACCEPTED
opt.responded_at = datetime.utcnow()
db.commit()
db.refresh(opt)
test("Optimization accepted", opt.status == OptimizationStatus.ACCEPTED)

# ─────────────────────────────────────────────────────────────────
print("\n[10] GridData CREATE (SIMULATED)")
gd = GridData(
    timestamp=datetime.utcnow(),
    energy_kwh=2.48,
    power_kw=2.48,
    voltage=230.4,
    frequency=50.02,
    grid_load_kw=148.6,
    solar_generation_kw=1.85,
    wind_generation_kw=0.0,
    grid_health_score=98.4,
    fault_detected=False,
    is_simulated=True,
)
db.add(gd)
db.commit()
test("GridData created", gd.id is not None)
test("GridData is_simulated True", gd.is_simulated is True)
test("GridData voltage correct", gd.voltage == 230.4)

# ─────────────────────────────────────────────────────────────────
print("\n[11] Cascade DELETE (deletes all user data)")
user_id_to_delete = user.id
db.delete(user)
db.commit()

remaining_households = db.query(Household).filter_by(user_id=user_id_to_delete).all()
remaining_appliances = db.query(Appliance).filter_by(user_id=user_id_to_delete).all()
remaining_energy = db.query(EnergyData).filter_by(user_id=user_id_to_delete).all()
remaining_alerts = db.query(Alert).filter_by(user_id=user_id_to_delete).all()

test("Households cascade deleted", len(remaining_households) == 0)
test("Appliances cascade deleted", len(remaining_appliances) == 0)
test("EnergyData cascade deleted", len(remaining_energy) == 0)
test("Alerts cascade deleted", len(remaining_alerts) == 0)

# ─────────────────────────────────────────────────────────────────
print("\n[12] Invalid Data Validation")
try:
    # Try to insert user with duplicate email
    u1 = User(full_name="A", email="dup@test.com", role=UserRole.USER, is_active=True, is_verified=False)
    u2 = User(full_name="B", email="dup@test.com", role=UserRole.USER, is_active=True, is_verified=False)
    db.add(u1)
    db.commit()
    db.add(u2)
    db.commit()
    test("Duplicate email rejected", False)  # Should not reach here
except Exception:
    db.rollback()
    test("Duplicate email rejected (IntegrityError)", True)

db.close()

# ─────────────────────────────────────────────────────────────────
print()
print("=" * 60)
print(f"Results: {passed} passed, {failed} failed out of {passed + failed} tests")
print("=" * 60)
if failed == 0:
    print("ALL TESTS PASSED ✓")
else:
    print(f"SOME TESTS FAILED ✗ — Fix before proceeding to Stage 4")
    sys.exit(1)
