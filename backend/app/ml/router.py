"""
FastAPI Router for ML Forecasting and Peak Load Detection.
"""
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import User, EnergyData, Prediction, PredictionType, PredictionHorizon
from app.auth.utils import get_current_user, get_db
from app.ml.service import ml_service
from app.ml import schemas

router = APIRouter()


@router.get("/info", response_model=schemas.ModelInfoResponse)
def get_ml_models_info():
    """
    Return active model architecture, training metrics, and status.
    """
    return ml_service.get_model_info()


@router.post("/forecast", response_model=schemas.ForecastResponse)
def get_energy_forecast(
    req: schemas.ForecastRequest = schemas.ForecastRequest(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Generate ML-driven multi-step predictions for the upcoming N hours
    based on the user's recent consumption history.
    Also stores summary predictions in the database.
    """
    # Fetch user's recent energy readings (up to 48 points)
    recent_readings = db.query(EnergyData).filter(
        EnergyData.user_id == current_user.id
    ).order_by(EnergyData.timestamp.desc()).limit(48).all()
    
    # Extract recent powers in chronological order
    recent_powers = []
    if recent_readings:
        recent_powers = [r.power_kw or (r.energy_kwh / 0.25) for r in reversed(recent_readings)]
        
    # Generate prediction from ML service
    forecast_points = ml_service.predict_next_hours(
        recent_powers=recent_powers,
        hours_ahead=req.hours_ahead,
        outdoor_temp_base=req.outdoor_temp_base
    )
    
    # Calculate summary metrics
    total_predicted_kwh = sum(p["predicted_energy_kwh"] for p in forecast_points)
    peak_kw = max(p["predicted_power_kw"] for p in forecast_points)
    peak_hours_count = sum(1 for p in forecast_points if p["is_peak"])
    total_solar_kwh = sum(p["solar_estimate_kw"] for p in forecast_points)
    
    # Persist the 24h consumption prediction record in the database
    try:
        horizon_enum = PredictionHorizon.NEXT_24H if req.hours_ahead <= 24 else PredictionHorizon.NEXT_7D
        pred_record = Prediction(
            user_id=current_user.id,
            prediction_type=PredictionType.CONSUMPTION,
            horizon=horizon_enum,
            predicted_value=round(total_predicted_kwh, 2),
            confidence=0.92,
            model_name="RandomForestRegressor+GBM",
            explanation=f"Predicted {total_predicted_kwh:.2f} kWh consumption over {req.hours_ahead} hours with {peak_hours_count} peak stress periods."
        )
        db.add(pred_record)
        db.commit()
    except Exception as e:
        db.rollback()
        # Non-fatal if DB saving fails
        print(f"Warning: Could not save prediction record: {e}")
        
    return schemas.ForecastResponse(
        generated_at=datetime.now(timezone.utc).isoformat(),
        hours_ahead=req.hours_ahead,
        forecast=forecast_points,
        summary={
            "total_predicted_kwh": round(total_predicted_kwh, 2),
            "peak_demand_kw": round(peak_kw, 2),
            "peak_hours_count": peak_hours_count,
            "total_solar_estimate_kwh": round(total_solar_kwh, 2),
            "model_ready": ml_service.is_ready()
        }
    )
