"""
Optimization Schemas for AI Appliance Scheduling and Cost Savings.
"""
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field
from app.models.optimization import OptimizationGoal, OptimizationStatus


class ApplianceScheduleSlot(BaseModel):
    appliance_id: int
    appliance_name: str
    power_watts: float
    original_start_time: Optional[str] = None
    recommended_start_time: str
    recommended_end_time: str
    estimated_cost_inr: float
    off_peak_savings_inr: float
    carbon_saved_kg: float
    reason: str


class OptimizationGenerateRequest(BaseModel):
    goal: OptimizationGoal = Field(default=OptimizationGoal.BALANCED, description="Optimization target")
    off_peak_tariff: float = Field(default=4.5, description="Tariff per kWh during off-peak hours (INR)")
    peak_tariff: float = Field(default=10.0, description="Tariff per kWh during peak hours (INR)")
    normal_tariff: float = Field(default=7.5, description="Normal tariff per kWh (INR)")


class OptimizationResponse(BaseModel):
    id: int
    goal: str
    title: str
    recommendation: str
    reason: Optional[str] = None
    estimated_energy_saving_kwh: Optional[float] = None
    estimated_cost_saving_inr: Optional[float] = None
    estimated_carbon_reduction_kg: Optional[float] = None
    status: str
    user_note: Optional[str] = None
    created_at: datetime
    responded_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class OptimizationPlanResponse(BaseModel):
    goal: str
    total_cost_savings_inr: float
    total_energy_savings_kwh: float
    total_carbon_saved_kg: float
    schedules: List[ApplianceScheduleSlot]
    created_recommendations: List[OptimizationResponse]


class OptimizationStatusUpdate(BaseModel):
    status: OptimizationStatus
    user_note: Optional[str] = None
