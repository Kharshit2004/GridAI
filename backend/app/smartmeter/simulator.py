"""
Smart Meter Simulator — generates realistic synthetic smart-meter readings.

This module is deliberately kept **independent** of the GridAI authentication
and ORM layers. It can be imported and used without pulling in FastAPI,
SQLAlchemy, or any user-facing services.

Public API
----------
SmartMeterSimulator(config)
    Main simulator class.

SmartMeterReading
    Pydantic-like dataclass (simple namespace) representing one meter sample.

MeterConfig
    Dataclass holding simulation parameters (meter_id, interval, base values, etc.).

Usage
-----
    from app.smartmeter.simulator import SmartMeterSimulator, MeterConfig

    cfg = MeterConfig(
        meter_id="SM001",
        interval_seconds=5.0,
        base_power_w=800.0,
        voltage_nominal_v=230.0,
        frequency_nominal_hz=50.0,
    )
    sim = SmartMeterSimulator(cfg)
    reading = sim.generate_reading()
    print(f"{reading.power_kw:.3f} kW @ {reading.voltage:.1f} V")

For continuous generation:
    for _ in range(10):
        reading = sim.generate_reading()
        # ... publish, store, or log the reading
        time.sleep(cfg.interval_seconds)

The simulator produces realistic, physically-consistent values:

- ``power_kw`` follows a diurnal load curve (morning/evening peaks)
- ``energy_kwh`` accumulates as the integral of power
- ``voltage`` varies around nominal (±10 V) with light brownian noise
- ``current`` is derived from ``P = V × I × pf`` (so ``pf`` stays in 0.85–0.98)
- ``frequency`` wanders around 50.0 Hz (±0.2 Hz typical)
- All noises are Gaussian or bounded uniform to avoid wild spikes.

The simulator never touches the database, auth system, or ORM—it is a pure
data source intended for MQTT publishing (Phase 2) or direct ingestion
(Phase 3).
"""

from __future__ import annotations

import math
import random
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional


@dataclass
class MeterConfig:
    """Configuration parameters for the smart-meter simulator."""

    # Identification / timing
    meter_id: str = "SM001"
    interval_seconds: float = 5.0

    # Nominal grid values (Indian residential single-phase ~230 V / 50 Hz)
    voltage_nominal_v: float = 230.0
    frequency_nominal_hz: float = 50.0

    # Baseline power profile (watts)
    base_power_w: float = 800.0          # Always-on load (fridge, standby)
    morning_peak_w: float = 1200.0       # Additional peak ~08:00
    evening_peak_w: float = 2000.0       # Additional peak ~20:00

    # Noise parameters
    voltage_noise_v: float = 5.0         # std-dev of voltage variations
    frequency_noise_hz: float = 0.15     # std-dev of frequency variations
    power_noise_w: float = 200.0         # std-dev of instantaneous power noise
    power_factor_min: float = 0.85       # realistic lower bound
    power_factor_max: float = 0.98       # realistic upper bound

    # Derived / internal (set in __post_init__)
    _last_energy_kwh: float = field(init=False, default=0.0)
    _last_timestamp: Optional[datetime] = field(init=False, default=None)


@dataclass
class SmartMeterReading:
    """A single smart-meter sample."""

    meter_id: str
    timestamp: str                    # ISO 8601 UTC, e.g. "2025-01-15T14:30:00Z"
    energy_kwh: float                 # Cumulative energy since simulator start
    power_kw: float                   # Instantaneous active power
    voltage: float                    # RMS line voltage (Volts)
    current: float                    # RMS line current (Amperes)
    frequency: float                  # AC frequency (Hertz)
    power_factor: float               # Dimensionless, 0.0–1.0


class SmartMeterSimulator:
    """
    Generates realistic, physically-plausible smart-meter readings.

    The simulator is a pure function of time and configuration—no external
    state (DB, network, auth) is touched. Successive calls to
    ``generate_reading()`` return a new sample with monotonically increasing
    ``energy_kwh`` (energy is the time-integral of power).
    """

    def __init__(self, config: Optional[MeterConfig] = None):
        self.config = config or MeterConfig()
        # Reset cumulative energy on simulator (re)start
        self.config._last_energy_kwh = 0.0
        self.config._last_timestamp = None

    # --------------------------------------------------------------------- #
    # Internal helpers – diurnal curve and noise models
    # --------------------------------------------------------------------- #
    @staticmethod
    def _diurnal_factor(tod_hours_float: float) -> float:
        """
        Return a dimensionless load factor for the given time-of-day.

        Model: baseline + two Gaussian peaks (morning & evening).
        The returned factor is multiplied by ``base_power_w`` to get the
        nominal active power (watts) before noise is applied.

        Parameters
        ----------
        tod_hours_float : float
            Hours since midnight, 0.0–24.0 (can wrap).

        Returns
        -------
        float
            Load factor (≥ 0). Typical range 0.4–2.5 for residential.
        """
        t = tod_hours_float % 24.0
        baseline = 0.4
        morning = 1.2 * math.exp(-0.5 * ((t - 8.0) / 2.0) ** 2)   # σ = 2 h
        evening = 1.8 * math.exp(-0.5 * ((t - 20.0) / 3.0) ** 2)  # σ = 3 h
        return baseline + morning + evening

    @staticmethod
    def _clamp(value: float, low: float, high: Optional[float]) -> float:
        """Clamp ``value`` to the inclusive interval [low, high]."""
        if high is None:
            return max(low, value)
        return max(low, min(high, value))

    # --------------------------------------------------------------------- #
    # Public API
    # --------------------------------------------------------------------- #
    def generate_reading(
        self,
        *,
        override_timestamp: Optional[datetime] = None,
    ) -> SmartMeterReading:
        """
        Produce one realistic smart-meter sample.

        Parameters
        ----------
        override_timestamp : datetime | None
            For testing or replay; if None, uses ``datetime.now(timezone.utc)``.

        Returns
        -------
        SmartMeterReading
            Named tuple with all eight telemetry fields.
        """
        cfg = self.config
        now = override_timestamp or datetime.now(timezone.utc)

        # ---------- Time-of-day (hours as float) ----------
        tod = now.hour + now.minute / 60.0 + now.second / 3600.0

        # ---------- Active Power (watts → kilowatts) ----------
        # Nominal power from diurnal curve.
        # The factor = 0.4 (baseline) + Gaussian morning peak at ~08:00
        # + Gaussian evening peak at ~20:00, scaled by the base load.
        diurnal_factor = self._diurnal_factor(tod)
        nominal_w = cfg.base_power_w * diurnal_factor
        # Add zero-mean Gaussian noise (appliances switching)
        actual_w = nominal_w + random.gauss(0, cfg.power_noise_w)
        actual_w = self._clamp(actual_w, 0.0, None)  # cannot be negative
        power_kw = actual_w / 1000.0

        # ---------- Energy (kWh) ----------
        if cfg._last_timestamp is None:
            # First sample—energy starts at zero for this simulator instance
            delta_h = 0.0
        else:
            delta_h = (now - cfg._last_timestamp).total_seconds() / 3600.0
        # Energy increment = average power × time
        # Using instantaneous power is fine for small Δt (≤ few seconds)
        energy_increment_kwh = power_kw * delta_h
        cfg._last_energy_kwh += energy_increment_kwh
        energy_kwh = cfg._last_energy_kwh
        cfg._last_timestamp = now

        # ---------- Voltage (V RMS) ----------
        voltage_v = cfg.voltage_nominal_v + random.gauss(0, cfg.voltage_noise_v)
        voltage_v = self._clamp(voltage_v, 200.0, 250.0)  # ±10 % typical

        # ---------- Frequency (Hz) ----------
        frequency_hz = cfg.frequency_nominal_hz + random.gauss(0, cfg.frequency_noise_hz)
        frequency_hz = self._clamp(frequency_hz, 49.5, 50.5)  # ±0.5 Hz grid tolerance

        # ---------- Power Factor (dimensionless) ----------
        # Resistive + lightly inductive load → lagging PF 0.85–0.98
        pf = random.uniform(cfg.power_factor_min, cfg.power_factor_max)

        # ---------- Current (A RMS) ----------
        # From P = V × I × pf  →  I = P / (V × pf)
        # Guard against division by zero (should never happen with clamps)
        if voltage_v > 0 and pf > 0:
            current_a = actual_w / (voltage_v * pf)
        else:
            current_a = 0.0

        return SmartMeterReading(
            meter_id=cfg.meter_id,
            timestamp=now.replace(microsecond=0).isoformat().replace("+00:00", "Z"),
            energy_kwh=round(energy_kwh, 6),
            power_kw=round(power_kw, 3),
            voltage=round(voltage_v, 2),
            current=round(current_a, 3),
            frequency=round(frequency_hz, 3),
            power_factor=round(pf, 3),
        )

    # --------------------------------------------------------------------- #
    # Convenience: continuous generation
    # --------------------------------------------------------------------- #
    def start(
        self,
        duration_seconds: Optional[float] = None,
        callback=None,
    ) -> None:
        """
        Run the simulator indefinitely (or for a duration), invoking
        ``callback(reading)`` every ``interval_seconds``.

        Parameters
        ----------
        duration_seconds : float | None
            Stop after this many seconds; None means run forever.
        callback : callable(reading) -> None | None
            Function called with each new ``SmartMeterReading``.
            If None, readings are only generated (useful for testing).
        """
        import threading

        stop_event = threading.Event()

        def _loop() -> None:
            start_time = time.time()
            while not stop_event.is_set():
                reading = self.generate_reading()
                if callback is not None:
                    callback(reading)

                # Sleep until next interval
                elapsed = time.time() - start_time
                if duration_seconds is not None and elapsed >= duration_seconds:
                    break
                time.sleep(max(0, self.config.interval_seconds - (time.time() - start_time) % self.config.interval_seconds))

        thread = threading.Thread(target=_loop, daemon=True)
        thread.start()
        return stop_event  # caller can .set() to stop


# --------------------------------------------------------------------------- #
# Self-test when executed as a script
# --------------------------------------------------------------------------- #
if __name__ == "__main__":
    import argparse
    import json
    import sys

    parser = argparse.ArgumentParser(
        description="GridAI Smart Meter Simulator – generate realistic readings."
    )
    parser.add_argument(
        "-n",
        "--num-readings",
        type=int,
        default=5,
        help="Number of readings to generate and print (default: 5)",
    )
    parser.add_argument(
        "-i",
        "--interval",
        type=float,
        default=5.0,
        help="Interval between readings in seconds (default: 5)",
    )
    parser.add_argument(
        "--meter-id",
        type=str,
        default="SM001",
        help="Smart-meter identifier (default: SM001)",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Output each reading as a JSON line (suitable for MQTT)",
    )
    args = parser.parse_args()

    cfg = MeterConfig(
        meter_id=args.meter_id,
        interval_seconds=args.interval,
    )
    sim = SmartMeterSimulator(cfg)

    print(f"Generating {args.num_readings} reading(s) from meter {cfg.meter_id}…", file=sys.stderr)
    for i in range(args.num_readings):
        reading = sim.generate_reading()
        if args.json:
            # Compact JSON, one line per reading
            print(json.dumps(reading.__dict__, separators=(",", ":")))
        else:
            # Human-readable table
            print(
                f"{reading.timestamp} | "
                f"{reading.power_kw:6.3f} kW | "
                f"{reading.energy_kwh:8.3f} kWh | "
                f"{reading.voltage:6.2f} V | "
                f"{reading.current:6.3f} A | "
                f"{reading.frequency:6.3f} Hz | "
                f"{reading.power_factor:5.3f} pf"
            )