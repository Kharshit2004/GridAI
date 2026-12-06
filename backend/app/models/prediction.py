"""
Prediction model — stores AI model predictions for energy, peak demand, and renewables.
"""
import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Float, String, DateTime, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from app.database import Base


class PredictionType(str, enum.Enum):
    CONSUMPTION = "CONSUMPTION"
    PEAK_DEMAND = "PEAK_DEMAND"
    SOLAR = "SOLAR"
    WIND = "WIND"
    ANOMALY = "ANOMALY"


class PredictionHorizon(str, enum.Enum):
    NEXT_1H = "NEXT_1H"
    NEXT_6H = "NEXT_6H"
    NEXT_24H = "NEXT_24H"
    NEXT_7D = "NEXT_7D"
    NEXT_30D = "NEXT_30D"


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    prediction_type = Column(Enum(PredictionType), nullable=False)
    horizon = Column(Enum(PredictionHorizon), nullable=False)
    predicted_value = Column(Float, nullable=False)       # kWh or kW
    confidence = Column(Float, nullable=True)             # 0.0 - 1.0
    model_name = Column(String(100), nullable=True)       # e.g. "RandomForest"
    explanation = Column(Text, nullable=True)             # Human-readable explanation
    predicted_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    prediction_for = Column(DateTime, nullable=True)      # Target datetime of prediction

    # Relationship
    user = relationship("User", back_populates="predictions")

    def __repr__(self):
        return f"<Prediction id={self.id} type={self.prediction_type} value={self.predicted_value}>"
