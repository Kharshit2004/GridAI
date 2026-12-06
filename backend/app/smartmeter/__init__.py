"""
GridAI Smart Meter Simulator package.

A self-contained, realistic smart-meter data generator that is independent
of the GridAI authentication system. It can be used as:

  1. A library: ``from app.smartmeter.simulator import SmartMeterSimulator``
  2. A CLI script: ``python -m app.smartmeter.simulator``
  3. An MQTT publisher (Phase 2+): ``SmartMeterSimulator(mqtt_enabled=True)``

The simulator produces realistic, physically-plausible readings for a
residential smart meter (single-phase, ~230 V / 50 Hz grid).
"""

from app.smartmeter.simulator import (
    SmartMeterSimulator,
    SmartMeterReading,
    MeterConfig,
)

__all__ = [
    "SmartMeterSimulator",
    "SmartMeterReading",
    "MeterConfig",
]