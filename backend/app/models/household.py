"""
Household model — stores household configuration per user.
"""
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from app.database import Base


class Household(Base):
    __tablename__ = "households"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    household_size = Column(Integer, default=4, nullable=False)   # number of people
    location = Column(String(255), nullable=True)
    tariff_per_kwh = Column(Float, default=7.50, nullable=False)  # ₹ per kWh
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    user = relationship("User", back_populates="household")

    def __repr__(self):
        return f"<Household id={self.id} user_id={self.user_id} location={self.location}>"
