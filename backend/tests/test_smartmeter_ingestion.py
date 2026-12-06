"""Phase 3 MQTT-to-database and smart-meter read API tests.

Requires the local Mosquitto broker from ``backend/mosquitto.conf``.
"""

import json
import os
import tempfile
import time
import unittest

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.auth.utils import get_current_user, get_db
from app.models.smart_meter_reading import SmartMeterReading
from app.smartmeter import service
from app.smartmeter.mqtt import MQTTConfig, SmartMeterMQTTPublisher
from app.smartmeter.router import router as smartmeter_router
from app.smartmeter.simulator import MeterConfig, SmartMeterSimulator


class SmartMeterIngestionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.database_file = tempfile.NamedTemporaryFile(suffix=".sqlite", delete=False)
        cls.database_file.close()
        engine = create_engine(f"sqlite:///{cls.database_file.name}")
        SmartMeterReading.__table__.create(engine)
        cls.Session = sessionmaker(bind=engine, expire_on_commit=False)
        service.SessionLocal = cls.Session
        cls.engine = engine

    @classmethod
    def tearDownClass(cls):
        cls.engine.dispose()
        os.unlink(cls.database_file.name)

    def test_mqtt_reading_persists_and_is_returned_by_read_endpoints(self):
        config = MQTTConfig(
            host=os.getenv("MQTT_HOST", "localhost"),
            port=int(os.getenv("MQTT_PORT", "1883")),
        )
        meter_id = "PHASE3_TEST"
        ingestor = service.SmartMeterMQTTIngestor(config)
        ingestor.start()
        publisher = None
        try:
            publisher = SmartMeterMQTTPublisher(config)
            reading = SmartMeterSimulator(MeterConfig(meter_id=meter_id)).generate_reading()
            # Retry briefly while the subscriber establishes its subscription.
            deadline = time.monotonic() + 5
            while time.monotonic() < deadline:
                publisher.publish(reading)
                db = self.Session()
                stored = db.query(SmartMeterReading).filter_by(meter_id=meter_id).first()
                db.close()
                if stored:
                    break
                time.sleep(0.1)

            self.assertIsNotNone(stored, "MQTT reading was not stored")
            api = FastAPI()
            api.include_router(smartmeter_router, prefix="/api/smartmeters")

            def db_dependency():
                session = self.Session()
                try:
                    yield session
                finally:
                    session.close()

            api.dependency_overrides[get_current_user] = lambda: object()
            api.dependency_overrides[get_db] = db_dependency
            with TestClient(api) as client:
                latest = client.get(
                    "/api/smartmeters/latest", params={"meter_id": meter_id}
                )
                recent = client.get(
                    "/api/smartmeters/recent",
                    params={"meter_id": meter_id, "limit": 10},
                )
                by_meter = client.get(
                    f"/api/smartmeters/{meter_id}/readings", params={"limit": 10}
                )
            self.assertEqual(latest.status_code, 200)
            self.assertEqual(latest.json()["meter_id"], meter_id)
            self.assertEqual(recent.status_code, 200)
            self.assertEqual(recent.json()[0]["power_kw"], reading.power_kw)
            self.assertEqual(by_meter.status_code, 200)
            self.assertEqual(by_meter.json()[0]["energy_kwh"], reading.energy_kwh)
        finally:
            if publisher:
                publisher.close()
            ingestor.stop()

    def test_invalid_payload_is_rejected_without_database_write(self):
        class Message:
            topic = "gridai/smartmeter/INVALID"
            payload = json.dumps({"meter_id": "INVALID", "energy_kwh": -1}).encode()

        ingestor = service.SmartMeterMQTTIngestor(
            MQTTConfig(host="localhost", port=1883)
        )
        ingestor._on_message(None, None, Message())
        db = self.Session()
        try:
            self.assertEqual(db.query(SmartMeterReading).filter_by(meter_id="INVALID").count(), 0)
        finally:
            db.close()


if __name__ == "__main__":
    unittest.main()
