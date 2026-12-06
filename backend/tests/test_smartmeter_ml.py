"""Tests for meter-specific forecast, anomaly detection, and insight responses."""

import math
import random
import unittest
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth.utils import get_current_user, get_db
from app.models.smart_meter_reading import SmartMeterReading
from app.smartmeter.ml_service import SmartMeterMLService
from app.smartmeter.router import router as smartmeter_router


def make_meter_history(meter_id="ML_TEST", hours=96, anomaly=False):
    now = datetime.now(timezone.utc)
    start = now.replace(minute=0, second=0, microsecond=0) - timedelta(hours=hours - 1)
    rng = random.Random(42)
    readings = []
    for hour_offset in range(hours):
        hour_start = start + timedelta(hours=hour_offset)
        for sample in range(24):
            timestamp = hour_start + timedelta(minutes=sample * 2)
            if timestamp >= now:
                break
            hour = timestamp.hour
            power = 0.7 + 0.4 * math.sin(2 * math.pi * hour / 24) + rng.gauss(0, 0.04)
            if hour in (7, 8, 19, 20):
                power += 0.7
            readings.append(
                SmartMeterReading(
                    id=len(readings) + 1,
                    meter_id=meter_id,
                    timestamp=timestamp.replace(tzinfo=None),
                    energy_kwh=max(0, power) / 120,
                    power_kw=max(0, power),
                    voltage=230,
                    current=5,
                    frequency=50,
                    power_factor=0.93,
                )
            )

    # Add a fresh final observation after every baseline sample.
    hour = now.hour
    final_power = 0.7 + 0.4 * math.sin(2 * math.pi * hour / 24) + rng.gauss(0, 0.04)
    if hour in (7, 8, 19, 20):
        final_power += 0.7
    readings.append(
        SmartMeterReading(
            id=len(readings) + 1,
            meter_id=meter_id,
            timestamp=now.replace(tzinfo=None),
            energy_kwh=max(0, final_power) / 120,
            power_kw=max(0, final_power),
            voltage=230,
            current=5,
            frequency=50,
            power_factor=0.93,
        )
    )
    if anomaly:
        readings[-1].power_kw = 8.0
    return readings


class SmartMeterMLTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        SmartMeterReading.__table__.create(engine)
        cls.Session = sessionmaker(bind=engine, expire_on_commit=False)
        cls.engine = engine
        cls.app = FastAPI()
        cls.app.include_router(smartmeter_router, prefix="/api/smartmeters")
        cls.app.dependency_overrides[get_current_user] = lambda: object()

        def db_dependency():
            db = cls.Session()
            try:
                yield db
            finally:
                db.close()

        cls.app.dependency_overrides[get_db] = db_dependency

    @classmethod
    def tearDownClass(cls):
        cls.engine.dispose()

    def setUp(self):
        db = self.Session()
        db.query(SmartMeterReading).delete()
        db.commit()
        db.close()

    def test_collected_history_trains_forecast_peak_and_recommendations(self):
        readings = make_meter_history(anomaly=True)
        result = SmartMeterMLService().analyze("ML_TEST", readings, hours_ahead=24)

        self.assertTrue(result["forecast_ready"])
        self.assertEqual(len(result["forecast"]), 24)
        self.assertGreater(result["training_samples"], 24)
        self.assertGreaterEqual(result["predicted_peak_demand_kw"], 0)
        self.assertEqual(result["anomaly_status"], "anomaly")
        self.assertEqual(result["anomalies"][-1]["kind"], "HIGH_CONSUMPTION")
        self.assertTrue(result["recommendations"])
        self.assertTrue(all(math.isfinite(p["predicted_power_kw"]) for p in result["forecast"]))

    def test_insufficient_history_does_not_return_a_fabricated_forecast(self):
        readings = make_meter_history(hours=24)
        result = SmartMeterMLService().analyze("ML_TEST", readings, hours_ahead=6)

        self.assertFalse(result["forecast_ready"])
        self.assertEqual(result["forecast"], [])
        self.assertEqual(result["training_samples"], 0)
        self.assertIn("72 hourly periods", result["forecast_message"])

    def test_fastapi_insights_response_uses_database_readings(self):
        db = self.Session()
        db.add_all(make_meter_history(meter_id="API_ML_TEST", anomaly=True))
        db.commit()
        db.close()

        with TestClient(self.app) as client:
            response = client.get("/api/smartmeters/API_ML_TEST/insights?hours_ahead=12")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["meter_id"], "API_ML_TEST")
        self.assertTrue(payload["forecast_ready"])
        self.assertEqual(len(payload["forecast"]), 12)
        self.assertEqual(payload["anomaly_status"], "anomaly")
        self.assertIn("recommendations", payload)


if __name__ == "__main__":
    unittest.main()
