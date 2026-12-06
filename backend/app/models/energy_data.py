"""
EnergyData model — stores energy readings from all data sources.
Sources: CSV, Manual, Simulated Smart Meter, Real Smart Meter (future).
"""
import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Float, String, DateTime, ForeignKey, Enum, Index
from sqlalchemy.orm import relationship
from app.database import Base


class DataSource(str, enum.Enum):
    CSV = "CSV"
    MANUAL = "MANUAL"
    SIMULATED = "SIMULATED"
    REAL_METER = "REAL_METER"


class EnergyData(Base):
    __tablename__ = "energy_data"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    # Core measurement fields
    timestamp = Column(DateTime, nullable=False, index=True)
    energy_kwh = Column(Float, nullable=False)            # Energy consumed (kWh)
    power_kw = Column(Float, nullable=True)               # Instantaneous power (kW)
    voltage = Column(Float, nullable=True)                # Voltage (V)
    frequency = Column(Float, nullable=True)              # Grid frequency (Hz)

    # Grid telemetry
    grid_load_kw = Column(Float, nullable=True)           # Total grid load (kW)

    # Renewable generation
    solar_generation_kwh = Column(Float, nullable=True)
    wind_generation_kwh = Column(Float, nullable=True)

    # Metadata
    source = Column(Enum(DataSource), default=DataSource.SIMULATED, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationship
    user = relationship("User", back_populates="energy_data")

    # Composite index on user_id + timestamp for fast queries
    __table_args__ = (
        Index("ix_energy_data_user_timestamp", "user_id", "timestamp"),
    )

    def __repr__(self):
        return f"<EnergyData id={self.id} user={self.user_id} ts={self.timestamp} kwh={self.energy_kwh}>"
