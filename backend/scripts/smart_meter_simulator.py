#!/usr/bin/env python3
"""
Run standalone smart-meter simulator.

Replaces the older auth-dependent ``scripts/simulator.py`` with a version
that is independent of the GridAI authentication/API layer. Readings are
generated and printed locally, or published over MQTT when
``--mqtt`` is selected. FastAPI subscribes to the broker and stores valid
readings in the GridAI database.

Usage
-----
    # Quick 10-reading demo
    python scripts/smart_meter_simulator.py -n 10

    # Print JSON lines
    python scripts/smart_meter_simulator.py -n 100 --json

    # Publish to the configured MQTT broker
    python scripts/smart_meter_simulator.py -i 2 --mqtt --continuous
"""

import os
import sys
import time

# Ensure the backend root is on sys.path so ``app`` imports work
_PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, _PROJECT_ROOT)

from app.smartmeter import SmartMeterSimulator, MeterConfig  # noqa: E402


def main() -> None:
    import argparse
    import json

    parser = argparse.ArgumentParser(
        description="GridAI Smart Meter Simulator (Phase 1)"
    )
    parser.add_argument("-n", "--num-readings", type=int, default=5)
    parser.add_argument(
        "--continuous", action="store_true",
        help="Run until stopped with Ctrl+C",
    )
    parser.add_argument(
        "-i", "--interval", type=float, default=None,
        help="Override MeterConfig.interval_seconds"
    )
    parser.add_argument("--meter-id", type=str, default="SM001")
    parser.add_argument("--json", action="store_true")
    parser.add_argument(
        "--mqtt", action="store_true",
        help="Publish each reading to MQTT instead of stdout",
    )
    args = parser.parse_args()

    if args.num_readings < 1:
        parser.error("--num-readings must be at least 1")
    if args.interval is not None and args.interval <= 0:
        parser.error("--interval must be greater than 0")

    cfg = MeterConfig(meter_id=args.meter_id)
    if args.interval is not None:
        cfg.interval_seconds = args.interval

    sim = SmartMeterSimulator(cfg)
    publisher = None
    if args.mqtt:
        from app.smartmeter.mqtt import SmartMeterMQTTPublisher

        publisher = SmartMeterMQTTPublisher()

    print(
        f"Smart Meter Simulator — {cfg.meter_id}  |  "
        f"interval {cfg.interval_seconds}s  |  "
        f"{'continuous' if args.continuous else f'{args.num_readings} reading(s)'}",
        file=sys.stderr,
    )

    try:
        generated = 0
        while args.continuous or generated < args.num_readings:
            reading = sim.generate_reading()
            generated += 1
            if publisher is not None:
                publisher.publish(reading)
                print(
                    f"Published {reading.meter_id} reading to MQTT",
                    file=sys.stderr,
                )
            elif args.json:
                print(json.dumps(reading.__dict__, separators=(",", ":")))
            else:
                print(
                    f"{reading.timestamp} | "
                    f"{reading.power_kw:6.3f} kW | "
                    f"{reading.energy_kwh:8.3f} kWh | "
                    f"{reading.voltage:6.2f} V | "
                    f"{reading.current:6.3f} A | "
                    f"{reading.frequency:6.3f} Hz | "
                    f"{reading.power_factor:5.3f} pf"
                )
            if args.continuous or generated < args.num_readings:
                time.sleep(cfg.interval_seconds)
    except KeyboardInterrupt:
        print("Smart-meter simulator stopped.", file=sys.stderr)
    finally:
        if publisher is not None:
            publisher.close()


if __name__ == "__main__":
    main()
