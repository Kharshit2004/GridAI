"""Validation and API schemas for MQTT smart-meter readings."""

from datetime import datetime, timezone
from pydantic import BaseModel, ConfigDict, Field, field_validator


class SmartMeterReadingIn(BaseModel):
    meter_id: str = Field(min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_-]+$")
    timestamp: datetime
    energy_kwh: float = Field(ge=0, allow_inf_nan=False)
    power_kw: float = Field(ge=0, le=1000, allow_inf_nan=False)
    voltage: float = Field(ge=180, le=260, allow_inf_nan=False)
    current: float = Field(ge=0, le=5000, allow_inf_nan=False)
    frequency: float = Field(ge=45, le=55, allow_inf_nan=False)
    power_factor: float = Field(gt=0, le=1, allow_inf_nan=False)

    @field_validator("timestamp")
    @classmethod
    def timestamp_must_have_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("timestamp must include a timezone")
        return value.astimezone(timezone.utc)


class SmartMeterReadingResponse(BaseModel):
    id: int
    meter_id: str
    timestamp: datetime
    energy_kwh: float
    power_kw: float
    voltage: float
    current: float
    frequency: float
    power_factor: float

    model_config = ConfigDict(from_attributes=True)


class SmartMeterForecastPoint(BaseModel):
    timestamp: datetime
    predicted_power_kw: float
    predicted_energy_kwh: float
    is_peak: bool
    peak_probability: float


class SmartMeterAnomaly(BaseModel):
    reading_id: int
    timestamp: datetime
    observed_power_kw: float
    baseline_power_kw: float
    score: float
    kind: str
    severity: str


class SmartMeterRecommendation(BaseModel):
    code: str
    priority: str
    title: str
    message: str


class SmartMeterInsightsResponse(BaseModel):
    meter_id: str
    generated_at: datetime
    forecast_ready: bool
    forecast_status: str
    forecast_message: str | None
    historical_hours: int
    forecast: list[SmartMeterForecastPoint]
    forecast_total_kwh: float | None
    predicted_peak_demand_kw: float | None
    predicted_peak_at: datetime | None
    peak_threshold_kw: float | None
    training_samples: int
    anomaly_status: str
    anomalies: list[SmartMeterAnomaly]
    recommendations: list[SmartMeterRecommendation]
