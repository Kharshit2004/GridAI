"""
Pydantic schemas for Energy Data endpoints.
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
from enum import Enum


class DataSourceEnum(str, Enum):
    CSV = "CSV"
    MANUAL = "MANUAL"
    SIMULATED = "SIMULATED"
    REAL_METER = "REAL_METER"


class EnergyDataIngest(BaseModel):
    """Payload to ingest a new energy reading."""
    timestamp: datetime
    energy_kwh: float = Field(..., description="Energy consumed in kWh since last reading")
    power_kw: Optional[float] = Field(None, description="Instantaneous power in kW")
    voltage: Optional[float] = None
    frequency: Optional[float] = None
    source: DataSourceEnum = DataSourceEnum.SIMULATED


class EnergyDataResponse(BaseModel):
    """Response model for a single energy reading."""
    id: int
    user_id: int
    timestamp: datetime
    energy_kwh: float
    power_kw: Optional[float]
    voltage: Optional[float]
    frequency: Optional[float]
    source: str

    model_config = {"from_attributes": True}


class DashboardSummaryResponse(BaseModel):
    """Aggregate dashboard summary data."""
    total_consumption_kwh: float
    estimated_cost: float
    active_appliances: int
    peak_demand_kw: float
    health_status: str = "Healthy"
    alerts_count: int = 0


class TimeSeriesDataPoint(BaseModel):
    """A single data point for time-series charts."""
    timestamp: str
    value: float


class DashboardTimeSeriesResponse(BaseModel):
    """Response model for time-series charts."""
    history: List[TimeSeriesDataPoint]
    prediction: List[TimeSeriesDataPoint]
