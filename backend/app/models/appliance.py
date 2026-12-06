"""
Appliance model — stores individual household appliances per user.
"""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from app.database import Base


class Appliance(Base):
    __tablename__ = "appliances"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(150), nullable=False)               # e.g. "Washing Machine"
    power_watts = Column(Float, nullable=False)              # Power in Watts
    daily_usage_hours = Column(Float, default=1.0)           # Average hours per day
    preferred_start_time = Column(String(10), nullable=True) # e.g. "22:00"
    preferred_end_time = Column(String(10), nullable=True)   # e.g. "06:00"
    is_flexible = Column(Boolean, default=False)             # Can be shifted to off-peak?
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationship
    user = relationship("User", back_populates="appliances")

    @property
    def daily_kwh(self):
        """Estimated daily energy consumption in kWh."""
        return (self.power_watts * self.daily_usage_hours) / 1000

    def __repr__(self):
        return f"<Appliance id={self.id} name={self.name} power={self.power_watts}W>"
