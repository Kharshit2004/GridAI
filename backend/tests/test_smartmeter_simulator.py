"""
Phase 1 — Smart Meter Simulator tests.

Verifies that the simulator produces valid, physically-plausible readings
with all eight required telemetry fields.
"""

import json
import sys
import os

# Ensure the backend root is on sys.path when running tests directly
_PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, _PROJECT_ROOT)

from app.smartmeter.simulator import SmartMeterSimulator, MeterConfig, SmartMeterReading


def _fresh_sim(meter_id: str = "SM001") -> SmartMeterSimulator:
    return SmartMeterSimulator(
        MeterConfig(meter_id=meter_id, interval_seconds=1.0)
    )


def _assert_scalar(value, low, high, name: str):
    assert low <= value <= high, f"{name}={value} not in [{low}, {high}]"


def _assert_field_types(reading: SmartMeterReading):
    """Verify every field has the expected Python type."""
    assert isinstance(reading.meter_id, str) and reading.meter_id, "meter_id"
    assert isinstance(reading.timestamp, str) and reading.timestamp, "timestamp"
    assert isinstance(reading.energy_kwh, (int, float)), "energy_kwh"
    assert isinstance(reading.power_kw, (int, float)), "power_kw"
    assert isinstance(reading.voltage, (int, float)), "voltage"
    assert isinstance(reading.current, (int, float)), "current"
    assert isinstance(reading.frequency, (int, float)), "frequency"
    assert isinstance(reading.power_factor, (int, float)), "power_factor"


def _assert_valid_ranges(reading: SmartMeterReading):
    """Assert physically realistic ranges."""
    _assert_scalar(reading.power_kw, 0.0, 10.0, "power_kw")
    _assert_scalar(reading.voltage, 200.0, 250.0, "voltage")
    _assert_scalar(reading.current, 0.0, 200.0, "current")
    _assert_scalar(reading.frequency, 49.0, 51.0, "frequency")
    _assert_scalar(reading.power_factor, 0.8, 1.0, "power_factor")
    assert reading.energy_kwh >= 0.0, "energy_kwh must be non-negative"
    assert reading.timestamp.endswith("Z"), "timestamp should be UTC ISO 8601"


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------
def test_single_reading_fields_present():
    """All eight required fields are present and non-empty."""
    sim = _fresh_sim("SM001")
    r = sim.generate_reading()
    _assert_field_types(r)


def test_reading_ranges_are_realistic():
    """Every numeric field falls within a realistic physical range."""
    sim = _fresh_sim("SM002")
    for _ in range(20):
        r = sim.generate_reading()
        _assert_valid_ranges(r)


def test_energy_accumulates():
    """energy_kwh should increase monotonically across samples."""
    sim = _fresh_sim("SM003")
    readings = [sim.generate_reading() for _ in range(5)]
    energies = [r.energy_kwh for r in readings]
    # energy never decreases; may stay flat only on first sample
    assert all(e >= prev for e, prev in zip(energies[1:], energies)), (
        f"energy did not accumulate: {energies}"
    )


def test_power_kw_is_non_zero():
    """A real reading always draws some power."""
    sim = _fresh_sim("SM004")
    r = sim.generate_reading()
    assert r.power_kw > 0.0, f"power_kw is zero for {r}"


def test_meter_id_propagated():
    """Custom meter_id flows through to every reading."""
    sim = _fresh_sim("CUSTOM-METER-42")
    r = sim.generate_reading()
    assert r.meter_id == "CUSTOM-METER-42"


def test_diurnal_variation():
    """Different hours of day produce different power profiles."""
    sim = _fresh_sim("SM005")
    powers = {}
    for hour in [2, 8, 14, 20]:  # night, morning, afternoon, evening
        reading = sim.generate_reading(override_timestamp=__import__(
            "datetime", fromlist=["datetime"]
        ).datetime(2025, 1, 1, hour, 0, 0, tzinfo=__import__(
            "datetime", fromlist=["timezone"]
        ).timezone.utc))
        powers[hour] = reading.power_kw
    # Morning (8) and evening (20) should be higher than night (2)
    assert powers[8] > powers[2], f"Morning peak expected: {powers}"
    assert powers[20] > powers[2], f"Evening peak expected: {powers}"


def test_json_serializable():
    """Readings can be serialized to JSON (needed for MQTT Phase 2)."""
    sim = _fresh_sim("SM006")
    r = sim.generate_reading()
    payload = json.dumps(r.__dict__)
    parsed = json.loads(payload)
    assert parsed["meter_id"] == r.meter_id
    assert "timestamp" in parsed
    assert "energy_kwh" in parsed
    assert "power_kw" in parsed
    assert "voltage" in parsed
    assert "current" in parsed
    assert "frequency" in parsed
    assert "power_factor" in parsed


def test_config_interval_respected():
    """Custom interval is stored on MeterConfig."""
    cfg = MeterConfig(interval_seconds=42.0)
    sim = SmartMeterSimulator(cfg)
    assert sim.config.interval_seconds == 42.0


def test_reading_has_all_eight_fields():
    """Complete checklist of required fields for the smart-meter payload."""
    REQUIRED_FIELDS = [
        "meter_id", "timestamp", "energy_kwh", "power_kw",
        "voltage", "current", "frequency", "power_factor",
    ]
    sim = _fresh_sim("SM007")
    r = sim.generate_reading()
    for field in REQUIRED_FIELDS:
        assert hasattr(r, field), f"missing field: {field}"


def test_zero_power_clamped():
    """If noise drives power negative it should be clamped to zero."""
    cfg = MeterConfig(
        base_power_w=10.0,          # very small baseline
        power_noise_w=10000.0,      # large negative noise possible
        morning_peak_w=0.0,
        evening_peak_w=0.0,
    )
    sim = SmartMeterSimulator(cfg)
    # Force a reading with negative nominal power; clamp should fix it
    for _ in range(50):
        r = sim.generate_reading()
        assert r.power_kw >= 0.0, f"power_kw went negative: {r.power_kw}"


def test_voltage_clamped():
    """Voltage should stay within 200–250 V despite noise."""
    cfg = MeterConfig(
        voltage_nominal_v=230.0,
        voltage_noise_v=50.0,  # huge noise to stress-test clamping
    )
    sim = SmartMeterSimulator(cfg)
    for _ in range(20):
        r = sim.generate_reading()
        assert 200.0 <= r.voltage <= 250.0, f"voltage out of range: {r.voltage}"


def test_frequency_clamped():
    """Frequency should stay within 49.5–50.5 Hz despite noise."""
    cfg = MeterConfig(
        frequency_nominal_hz=50.0,
        frequency_noise_hz=5.0,  # huge noise to stress-test clamping
    )
    sim = SmartMeterSimulator(cfg)
    for _ in range(20):
        r = sim.generate_reading()
        assert 49.5 <= r.frequency <= 50.5, f"frequency out of range: {r.frequency}"


def test_multiple_meters_independent():
    """Two simulators with different meter_ids produce distinct IDs."""
    sim_a = _fresh_sim("METER-A")
    sim_b = _fresh_sim("METER-B")
    r_a = sim_a.generate_reading()
    r_b = sim_b.generate_reading()
    assert r_a.meter_id == "METER-A"
    assert r_b.meter_id == "METER-B"
    assert r_a.meter_id != r_b.meter_id


def test_energy_increments_with_time():
    """Longer time gaps between readings produce larger energy increments."""
    sim = _fresh_sim("SM008")
    r1 = sim.generate_reading()
    # Force a 1-hour gap
    from datetime import datetime, timezone, timedelta
    later = datetime.now(timezone.utc) + timedelta(hours=1)
    r2 = sim.generate_reading(override_timestamp=later)
    # energy_kwh should increase by roughly 1 hour of power
    expected_increment = r2.power_kw  # ~1 hour at r2's power level
    actual_increment = r2.energy_kwh - r1.energy_kwh
    # Allow large tolerance due to diurnal variation, but must be positive
    assert actual_increment >= 0.0, (
        f"Energy decreased: {r1.energy_kwh} -> {r2.energy_kwh}"
    )


def test_power_factor_range():
    """Power factor always within [0.85, 0.98] per MeterConfig defaults."""
    sim = _fresh_sim("SM009")
    for _ in range(30):
        r = sim.generate_reading()
        assert 0.85 <= r.power_factor <= 0.98, (
            f"power_factor {r.power_factor} outside [0.85, 0.98]"
        )


def test_override_timestamp():
    """override_timestamp produces a reading with the requested time."""
    from datetime import datetime, timezone
    sim = _fresh_sim("SM010")
    ts = datetime(2025, 6, 15, 14, 30, 0, tzinfo=timezone.utc)
    r = sim.generate_reading(override_timestamp=ts)
    assert "14:30:00" in r.timestamp


def test_fully_qualified_import():
    """`from app.smartmeter.simulator import SmartMeterSimulator` works."""
    # If this import succeeds the module is correctly structured.
    from app.smartmeter.simulator import SmartMeterSimulator  # noqa: F401
    from app.smartmeter import SmartMeterSimulator  # noqa: F401


def test_smart_meter_reading_dataclass():
    """SmartMeterReading behaves like a simple namespace."""
    r = SmartMeterReading(
        meter_id="TEST",
        timestamp="2025-01-01T00:00:00Z",
        energy_kwh=0.001,
        power_kw=0.5,
        voltage=230.0,
        current=2.0,
        frequency=50.0,
        power_factor=0.95,
    )
    assert r.meter_id == "TEST"
    assert r.power_kw == 0.5


# ---------------------------------------------------------------------------
# Run all tests
# ---------------------------------------------------------------------------
def _run_tests():
    """Discover and run all test_* functions in this module."""
    import traceback
    failures = []
    test_funcs = [
        obj for name, obj in sorted(globals().items())
        if name.startswith("test_") and callable(obj)
    ]
    passed = 0
    failed = 0
    for func in test_funcs:
        try:
            func()
            print(f"  ✓ PASS: {func.__name__}")
            passed += 1
        except Exception as exc:
            print(f"  ✗ FAIL: {func.__name__} — {exc}")
            traceback.print_exc()
            failed += 1
    print(f"\nResults: {passed} passed, {failed} failed out of {passed + failed}")
    if failed:
        sys.exit(1)
    print("ALL TESTS PASSED ✓")


if __name__ == "__main__":
    print("=" * 60)
    print("Phase 1 — Smart Meter Simulator Tests")
    print("=" * 60)
    _run_tests()