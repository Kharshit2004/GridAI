"""Authenticated REST endpoints for stored smart-meter telemetry."""

from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth.utils import get_current_user, get_db
from app.models.smart_meter_reading import SmartMeterReading
from app.models.user import User
from app.smartmeter.schemas import SmartMeterInsightsResponse, SmartMeterReadingResponse
from app.smartmeter.ml_service import smart_meter_ml_service

router = APIRouter()


@router.get("/latest", response_model=Optional[SmartMeterReadingResponse])
def get_latest_reading(
    meter_id: str | None = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(SmartMeterReading)
    if meter_id:
        query = query.filter(SmartMeterReading.meter_id == meter_id)
    return query.order_by(SmartMeterReading.timestamp.desc(), SmartMeterReading.id.desc()).first()


@router.get("/recent", response_model=List[SmartMeterReadingResponse])
def get_recent_readings(
    meter_id: str | None = None,
    limit: int = Query(default=50, ge=1, le=500),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(SmartMeterReading)
    if meter_id:
        query = query.filter(SmartMeterReading.meter_id == meter_id)
    return query.order_by(SmartMeterReading.timestamp.desc(), SmartMeterReading.id.desc()).limit(limit).all()


@router.get("/{meter_id}/readings", response_model=List[SmartMeterReadingResponse])
def get_readings_by_meter(
    meter_id: str,
    limit: int = Query(default=50, ge=1, le=500),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(SmartMeterReading)
        .filter(SmartMeterReading.meter_id == meter_id)
        .order_by(SmartMeterReading.timestamp.desc(), SmartMeterReading.id.desc())
        .limit(limit)
        .all()
    )


@router.get("/{meter_id}/insights", response_model=SmartMeterInsightsResponse)
def get_smart_meter_insights(
    meter_id: str,
    hours_ahead: int = Query(default=24, ge=1, le=72),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Forecast from this meter's stored history and return anomaly/actions."""
    recent = (
        db.query(SmartMeterReading)
        .filter(SmartMeterReading.meter_id == meter_id)
        .order_by(SmartMeterReading.timestamp.desc(), SmartMeterReading.id.desc())
        .limit(100_000)
        .all()
    )
    return smart_meter_ml_service.analyze(
        meter_id=meter_id,
        readings=list(reversed(recent)),
        hours_ahead=hours_ahead,
    )
