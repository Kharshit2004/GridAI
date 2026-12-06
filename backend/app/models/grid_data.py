"""
GridData model — stores simulated smart-meter and grid telemetry readings.
Clearly labeled as SIMULATED DATA — not connected to any real utility provider.
"""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Float, Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import relationship
from app.database import Base


class GridData(Base):
    """
    Simulated smart-meter telemetry reading.
    SIMULATED DATA — Not from real utility provider.
    """
    __tablename__ = "grid_data"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True)

    # Use index=True only on timestamp (no __table_args__ index to avoid duplicates)
    timestamp = Column(DateTime, nullable=False, index=True)

    # Power metrics
    energy_kwh = Column(Float, nullable=False)         # Energy consumed (kWh)
    power_kw = Column(Float, nullable=True)            # Instantaneous power (kW)
    voltage = Column(Float, nullable=True)             # Grid voltage (V)
    frequency = Column(Float, nullable=True)           # Grid frequency (Hz)

    # Grid load
    grid_load_kw = Column(Float, nullable=True)

    # Renewable generation (simulated)
    solar_generation_kw = Column(Float, nullable=True)
    wind_generation_kw = Column(Float, nullable=True)

    # Grid health indicators
    grid_health_score = Column(Float, nullable=True)   # 0-100 %
    fault_detected = Column(Boolean, default=False)
    fault_type = Column(String(100), nullable=True)

    # Metadata
    is_simulated = Column(Boolean, default=True, nullable=False)  # Always True in v1
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationship
    user = relationship("User", foreign_keys=[user_id])

    def __repr__(self):
        return f"<GridData id={self.id} ts={self.timestamp} power={self.power_kw}kW simulated={self.is_simulated}>"
