"""MQTT subscriber that validates and stores smart-meter readings."""

from __future__ import annotations

import json
import logging
from typing import Any

from app.database import SessionLocal
from app.models.smart_meter_reading import SmartMeterReading
from app.smartmeter.mqtt import MQTTConfig
from app.smartmeter.schemas import SmartMeterReadingIn

logger = logging.getLogger(__name__)


class SmartMeterMQTTIngestor:
    def __init__(self, config: MQTTConfig | None = None):
        try:
            import paho.mqtt.client as mqtt
        except ImportError as exc:
            raise RuntimeError("MQTT ingestion requires paho-mqtt") from exc

        self.config = config or MQTTConfig.from_env()
        self._mqtt = mqtt
        self._client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
        if self.config.username:
            self._client.username_pw_set(self.config.username, self.config.password)
        self._client.on_connect = self._on_connect
        self._client.on_message = self._on_message

    def start(self) -> None:
        """Connect in the background; Paho retries if the broker is unavailable."""
        self._client.connect_async(
            self.config.host, self.config.port, self.config.keepalive
        )
        self._client.loop_start()

    def stop(self) -> None:
        self._client.loop_stop()
        self._client.disconnect()

    def _on_connect(
        self, client: Any, userdata: Any, flags: Any, reason_code: Any, properties: Any
    ) -> None:
        if reason_code.is_failure:
            logger.error("MQTT broker connection rejected: %s", reason_code)
            return
        topic = f"{self.config.topic_prefix}/+"
        client.subscribe(topic, qos=self.config.qos)
        logger.info("Subscribed to MQTT topic %s", topic)

    def _on_message(self, client: Any, userdata: Any, message: Any) -> None:
        try:
            payload = SmartMeterReadingIn.model_validate_json(message.payload)
            topic_meter_id = message.topic.rsplit("/", 1)[-1]
            if topic_meter_id != payload.meter_id:
                raise ValueError("topic meter_id does not match payload meter_id")
        except (ValueError, UnicodeDecodeError, json.JSONDecodeError) as exc:
            logger.warning("Rejected malformed smart-meter MQTT message: %s", exc)
            return

        db = SessionLocal()
        try:
            reading = SmartMeterReading(
                meter_id=payload.meter_id,
                # Existing GridAI database columns use timezone-naive UTC values.
                timestamp=payload.timestamp.replace(tzinfo=None),
                energy_kwh=payload.energy_kwh,
                power_kw=payload.power_kw,
                voltage=payload.voltage,
                current=payload.current,
                frequency=payload.frequency,
                power_factor=payload.power_factor,
            )
            db.add(reading)
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("Could not store smart-meter reading")
        finally:
            db.close()
