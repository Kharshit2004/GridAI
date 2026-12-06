"""MQTT publishing support for the standalone smart-meter simulator."""

from __future__ import annotations

import json
import os
import threading
from dataclasses import dataclass
from typing import Any

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class MQTTConfig:
    """Broker settings sourced from environment variables."""

    host: str = "localhost"
    port: int = 1883
    username: str | None = None
    password: str | None = None
    topic_prefix: str = "gridai/smartmeter"
    qos: int = 1
    keepalive: int = 60

    @classmethod
    def from_env(cls) -> "MQTTConfig":
        return cls(
            host=os.getenv("MQTT_HOST", "localhost"),
            port=int(os.getenv("MQTT_PORT", "1883")),
            username=os.getenv("MQTT_USERNAME") or None,
            password=os.getenv("MQTT_PASSWORD") or None,
            topic_prefix=os.getenv("MQTT_TOPIC_PREFIX", "gridai/smartmeter").strip("/"),
            qos=int(os.getenv("MQTT_QOS", "1")),
            keepalive=int(os.getenv("MQTT_KEEPALIVE", "60")),
        )

    def topic_for(self, meter_id: str) -> str:
        return f"{self.topic_prefix}/{meter_id}"


class SmartMeterMQTTPublisher:
    """Publish smart-meter readings as JSON to a broker."""

    def __init__(self, config: MQTTConfig | None = None):
        try:
            import paho.mqtt.client as mqtt
        except ImportError as exc:
            raise RuntimeError(
                "MQTT publishing requires paho-mqtt; install backend requirements"
            ) from exc

        self.config = config or MQTTConfig.from_env()
        if not 0 <= self.config.qos <= 2:
            raise ValueError("MQTT_QOS must be 0, 1, or 2")
        self._connected = threading.Event()
        self._connection_error: str | None = None
        self._mqtt = mqtt
        self._client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
        if self.config.username:
            self._client.username_pw_set(self.config.username, self.config.password)
        self._client.on_connect = self._on_connect
        self._client.connect(self.config.host, self.config.port, self.config.keepalive)
        self._client.loop_start()
        if not self._connected.wait(timeout=10):
            self.close()
            detail = self._connection_error or "connection timed out"
            raise ConnectionError(f"Could not connect to MQTT broker: {detail}")

    def _on_connect(self, client: Any, userdata: Any, flags: Any, reason_code: Any, properties: Any) -> None:
        if reason_code.is_failure:
            self._connection_error = str(reason_code)
        else:
            self._connected.set()

    def publish(self, reading: Any) -> None:
        payload = json.dumps(reading.__dict__, separators=(",", ":"))
        info = self._client.publish(
            self.config.topic_for(reading.meter_id), payload, qos=self.config.qos
        )
        info.wait_for_publish(timeout=10)
        if not info.is_published():
            raise TimeoutError("MQTT message was not acknowledged by the client")

    def close(self) -> None:
        self._client.loop_stop()
        self._client.disconnect()

    # Context manager support
    def __enter__(self) -> "SmartMeterMQTTPublisher":
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.close()
