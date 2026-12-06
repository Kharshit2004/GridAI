"""
GridAI Models Package
Import all models here so SQLAlchemy can discover them when creating tables.
"""
from app.models.user import User, UserRole
from app.models.household import Household
from app.models.appliance import Appliance
from app.models.energy_assets import Solar, Battery, EV
from app.models.energy_data import EnergyData, DataSource
from app.models.prediction import Prediction, PredictionType, PredictionHorizon
from app.models.alert import Alert, AlertType, AlertSeverity
from app.models.optimization import Optimization, OptimizationGoal, OptimizationStatus
from app.models.grid_data import GridData
from app.models.smart_meter_reading import SmartMeterReading

__all__ = [
    "User", "UserRole",
    "Household",
    "Appliance",
    "Solar", "Battery", "EV",
    "EnergyData", "DataSource",
    "Prediction", "PredictionType", "PredictionHorizon",
    "Alert", "AlertType", "AlertSeverity",
    "Optimization", "OptimizationGoal", "OptimizationStatus",
    "GridData",
    "SmartMeterReading",
]
