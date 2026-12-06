"""
Alert model — stores system-generated alerts for users.
"""
import enum
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from app.database import Base


class AlertType(str, enum.Enum):
    HIGH_CONSUMPTION = "HIGH_CONSUMPTION"
    PREDICTED_PEAK = "PREDICTED_PEAK"
    GRID_FAULT = "GRID_FAULT"
    ANOMALY = "ANOMALY"
    HIGH_COST = "HIGH_COST"
    RENEWABLE_CHANGE = "RENEWABLE_CHANGE"
    OPTIMIZATION_OPPORTUNITY = "OPTIMIZATION_OPPORTUNITY"
    SYSTEM = "SYSTEM"


class AlertSeverity(str, enum.Enum):
    INFO = "INFO"
    WARNING = "WARNING"
    CRITICAL = "CRITICAL"


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    alert_type = Column(Enum(AlertType), nullable=False)
    severity = Column(Enum(AlertSeverity), default=AlertSeverity.INFO, nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    read_at = Column(DateTime, nullable=True)

    # Relationship
    user = relationship("User", back_populates="alerts")

    def __repr__(self):
        return f"<Alert id={self.id} type={self.alert_type} read={self.is_read}>"
