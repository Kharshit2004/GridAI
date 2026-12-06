"""
Pydantic Schemas for ML Forecasting and Peak Detection API endpoints.
"""
from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class ForecastRequest(BaseModel):
    hours_ahead: int = Field(default=24, ge=1, le=168, description="Number of hours to forecast (1 to 168)")
    outdoor_temp_base: float = Field(default=24.0, description="Baseline ambient temperature in Celsius")


class ForecastPoint(BaseModel):
    timestamp: str
    hour: int
    predicted_power_kw: float
    predicted_energy_kwh: float
    is_peak: bool
    peak_probability: float
    solar_estimate_kw: float


class ForecastResponse(BaseModel):
    generated_at: str
    hours_ahead: int
    forecast: List[ForecastPoint]
    summary: Dict[str, Any]


class ModelInfoResponse(BaseModel):
    status: str
    forecaster: Optional[str] = None
    detector: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None
