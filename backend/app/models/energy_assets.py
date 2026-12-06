"""
Solar, Battery, and EV models — renewable energy assets per user.
"""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Float, Boolean, String, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from app.database import Base


class Solar(Base):
    __tablename__ = "solars"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    is_installed = Column(Boolean, default=False)
    capacity_kw = Column(Float, nullable=True)           # Solar panel total capacity in kW
    panel_count = Column(Integer, nullable=True)
    installation_year = Column(Integer, nullable=True)
    daily_generation_kwh = Column(Float, nullable=True)  # Avg daily generation kWh
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="solar")

    def __repr__(self):
        return f"<Solar id={self.id} user_id={self.user_id} capacity={self.capacity_kw}kW>"


class Battery(Base):
    __tablename__ = "batteries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    is_installed = Column(Boolean, default=False)
    capacity_kwh = Column(Float, nullable=True)           # Total battery capacity in kWh
    current_charge_percent = Column(Float, default=80.0)  # Current SoC %
    charge_start_time = Column(String(10), nullable=True) # e.g. "01:00"
    charge_end_time = Column(String(10), nullable=True)   # e.g. "06:00"
    discharge_start_time = Column(String(10), nullable=True)
    discharge_end_time = Column(String(10), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="battery")

    def __repr__(self):
        return f"<Battery id={self.id} user_id={self.user_id} capacity={self.capacity_kwh}kWh>"


class EV(Base):
    __tablename__ = "evs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    has_ev = Column(Boolean, default=False)
    battery_capacity_kwh = Column(Float, nullable=True)       # EV battery size
    current_charge_percent = Column(Float, default=80.0)
    charge_start_time = Column(String(10), nullable=True)     # Preferred charging start
    charge_end_time = Column(String(10), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="ev")

    def __repr__(self):
        return f"<EV id={self.id} user_id={self.user_id} battery={self.battery_capacity_kwh}kWh>"
