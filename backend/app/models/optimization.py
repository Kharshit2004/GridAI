"""
Optimization model — stores AI-generated optimization recommendations.
"""
import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Float, String, Boolean, DateTime, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from app.database import Base


class OptimizationGoal(str, enum.Enum):
    SAVE_MONEY = "SAVE_MONEY"
    REDUCE_ENERGY = "REDUCE_ENERGY"
    REDUCE_PEAK = "REDUCE_PEAK"
    INCREASE_RENEWABLE = "INCREASE_RENEWABLE"
    REDUCE_CARBON = "REDUCE_CARBON"
    BALANCED = "BALANCED"


class OptimizationStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    MODIFIED = "MODIFIED"


class Optimization(Base):
    __tablename__ = "optimizations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    goal = Column(Enum(OptimizationGoal), default=OptimizationGoal.BALANCED, nullable=False)
    title = Column(String(255), nullable=False)
    recommendation = Column(Text, nullable=False)
    reason = Column(Text, nullable=True)

    # Estimated impacts
    estimated_energy_saving_kwh = Column(Float, nullable=True)
    estimated_cost_saving_inr = Column(Float, nullable=True)
    estimated_carbon_reduction_kg = Column(Float, nullable=True)

    # User response
    status = Column(Enum(OptimizationStatus), default=OptimizationStatus.PENDING, nullable=False)
    user_note = Column(Text, nullable=True)

    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    responded_at = Column(DateTime, nullable=True)

    # Relationship
    user = relationship("User", back_populates="optimizations")

    def __repr__(self):
        return f"<Optimization id={self.id} goal={self.goal} status={self.status}>"
