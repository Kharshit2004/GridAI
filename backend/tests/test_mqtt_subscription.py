"""Phase 2 — verify the MQTT pipeline: broker receives published readings."""

import json
import sys
import time
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import paho.mqtt.client as mqtt
from app.smartmeter.simulator import SmartMeterSimulator, MeterConfig


def test_mqtt_topic_name():
    """Verify the topic matches the required gridai/smartmeter/<meter_id> format."""
    from app.smartmeter.mqtt import MQTTConfig

    cfg = MQTTConfig.from_env()
    topic = cfg.topic_for("SM001")
    assert topic == "gridai/smartmeter/SM001", f"Expected gridai/smartmeter/SM001, got {topic}"
    print(f"MQTT topic for SM001: {topic} OK")


def test_mqtt_publish_and_receive():
    """Publish several readings, then subscribe and verify all are received."""
    cfg = MeterConfig(meter_id="SM001")
    sim = SmartMeterSimulator(cfg)

    received = []

    def on_message(client, userdata, msg):
        received.append(json.loads(msg.payload.decode()))

    client = mqtt.Client()
    client.on_message = on_message
    client.connect("localhost", 1883, 60)
    client.subscribe("gridai/smartmeter/SM001")
    client.loop_start()

    from app.smartmeter.mqtt import SmartMeterMQTTPublisher

    with SmartMeterMQTTPublisher() as publisher:
        for _ in range(3):
            publisher.publish(sim.generate_reading())

    time.sleep(2.0)
    client.loop_stop()
    client.disconnect()

    assert len(received) >= 3, f"Expected 3+ messages, got {len(received)}"
    for i, msg in enumerate(received):
        print(f"Received reading {i+1}: {msg}")
    print(f"Total messages received: {len(received)}")


if __name__ == "__main__":
    print("=" * 60)
    print("Phase 2 — MQTT Publishing & Subscription Test")
    print("=" * 60)
    test_mqtt_topic_name()
    test_mqtt_publish_and_receive()
    print("\nMQTT PIPELINE TEST PASSED")
    print("Python Smart Meter Simulator -> MQTT Broker -> Subscriber works correctly.")