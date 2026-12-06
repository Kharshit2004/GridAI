"""Phase 2 MQTT publish/receive integration test (requires local Mosquitto)."""

import json
import os
import threading
import unittest

from app.smartmeter.mqtt import MQTTConfig, SmartMeterMQTTPublisher
from app.smartmeter.simulator import MeterConfig, SmartMeterSimulator


class SmartMeterMQTTIntegrationTests(unittest.TestCase):
    def test_simulator_reading_is_received_on_meter_topic(self):
        config = MQTTConfig(
            host=os.getenv("MQTT_HOST", "localhost"),
            port=int(os.getenv("MQTT_PORT", "1883")),
        )
        topic = config.topic_for("SM001")
        received = threading.Event()
        messages = []

        import paho.mqtt.client as mqtt

        subscriber = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)

        def on_message(client, userdata, message):
            messages.append((message.topic, json.loads(message.payload)))
            received.set()

        subscriber.on_message = on_message
        subscriber.connect(config.host, config.port, config.keepalive)
        subscriber.subscribe(topic, qos=config.qos)
        subscriber.loop_start()
        publisher = None
        try:
            # Wait for subscription acknowledgement before publishing.
            import time
            deadline = time.monotonic() + 5
            while not subscriber.is_connected() and time.monotonic() < deadline:
                time.sleep(0.01)
            time.sleep(0.1)
            publisher = SmartMeterMQTTPublisher(config)
            reading = SmartMeterSimulator(MeterConfig(meter_id="SM001")).generate_reading()
            publisher.publish(reading)

            self.assertTrue(received.wait(5), "No MQTT message received")
            received_topic, payload = messages[0]
            self.assertEqual(received_topic, topic)
            self.assertEqual(payload["meter_id"], "SM001")
            self.assertEqual(payload["power_kw"], reading.power_kw)
            self.assertEqual(
                set(payload),
                {
                    "meter_id", "timestamp", "energy_kwh", "power_kw",
                    "voltage", "current", "frequency", "power_factor",
                },
            )
        finally:
            if publisher:
                publisher.close()
            subscriber.loop_stop()
            subscriber.disconnect()


if __name__ == "__main__":
    unittest.main()
