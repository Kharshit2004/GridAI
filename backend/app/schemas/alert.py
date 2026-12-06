"""
Schemas for Alerts API and WebSockets.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from app.models.alert import AlertType, AlertSeverity


class AlertResponse(BaseModel):
    id: int
    alert_type: str
    severity: str
    title: str
    message: str
    is_read: bool
    created_at: datetime
    read_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AlertMarkReadRequest(BaseModel):
    is_read: bool = True
