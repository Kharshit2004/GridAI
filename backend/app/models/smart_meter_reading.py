"""Persisted MQTT telemetry from independent smart meters."""

from sqlalchemy import Column, DateTime, Float, Index, Integer, String

from app.database import Base


class SmartMeterReading(Base):
    __tablename__ = "smart_meter_readings"

    id = Column(Integer, primary_key=True, index=True)
    meter_id = Column(String(100), nullable=False, index=True)
    timestamp = Column(DateTime, nullable=False, index=True)
    energy_kwh = Column(Float, nullable=False)
    power_kw = Column(Float, nullable=False)
    voltage = Column(Float, nullable=False)
    current = Column(Float, nullable=False)
    frequency = Column(Float, nullable=False)
    power_factor = Column(Float, nullable=False)

    __table_args__ = (
        Index("ix_smart_meter_meter_timestamp", "meter_id", "timestamp"),
    )
