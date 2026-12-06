"""
Energy Data API routes.
"""
import csv
import io
from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import SessionLocal
from app.models import User, EnergyData, Alert
from app.models.energy_data import DataSource
from app.auth.utils import get_current_user, get_db
from app.energy import schemas

router = APIRouter()

MAX_CSV_BYTES = 5 * 1024 * 1024
MAX_CSV_ROWS = 5000

# ---------------------------------------------------------------------------
# Ingestion
# ---------------------------------------------------------------------------
@router.post("/ingest", response_model=schemas.EnergyDataResponse, status_code=status.HTTP_201_CREATED)
def ingest_energy_data(
    payload: schemas.EnergyDataIngest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Ingest a new energy reading for the authenticated user.
    """
    reading = EnergyData(
        user_id=current_user.id,
        timestamp=payload.timestamp,
        energy_kwh=payload.energy_kwh,
        power_kw=payload.power_kw,
        voltage=payload.voltage,
        frequency=payload.frequency,
        source=payload.source.value
    )
    
    db.add(reading)
    
    # Simple Threshold Alert Logic
    if payload.power_kw and payload.power_kw > 4.0:
        alert = Alert(
            user_id=current_user.id,
            alert_type="HIGH_CONSUMPTION",
            severity="WARNING",
            title="High Power Draw Detected",
            message=f"Your current power draw of {payload.power_kw:.2f} kW is unusually high. Consider shifting discretionary loads.",
            is_read=False
        )
        db.add(alert)
        
    db.commit()
    db.refresh(reading)
    
    # Real-Time WebSocket Broadcast
    from app.services.websocket_manager import ws_manager
    import asyncio

    telemetry_msg = {
        "type": "TELEMETRY_UPDATE",
        "data": {
            "timestamp": reading.timestamp.isoformat() if reading.timestamp else datetime.now(timezone.utc).isoformat(),
            "energy_kwh": reading.energy_kwh,
            "power_kw": reading.power_kw,
            "voltage": reading.voltage or 230.0,
            "frequency": reading.frequency or 50.0,
            "source": reading.source
        }
    }
    
    # Broadcast telemetry
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.create_task(ws_manager.broadcast_to_user(current_user.id, telemetry_msg))
            if payload.power_kw and payload.power_kw > 4.0:
                alert_msg = {
                    "type": "NEW_ALERT",
                    "data": {
                        "alert_type": "HIGH_CONSUMPTION",
                        "severity": "WARNING",
                        "title": "High Power Draw Detected",
                        "message": f"Your current power draw of {payload.power_kw:.2f} kW is unusually high."
                    }
                }
                asyncio.create_task(ws_manager.broadcast_to_user(current_user.id, alert_msg))
    except Exception as e:
        # Non-blocking logging
        pass
        
    return reading


@router.post("/ingest/batch", status_code=status.HTTP_201_CREATED)
async def ingest_energy_csv(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Import CSV readings atomically for the signed-in user's account.

    Required columns: timestamp, energy_kwh. Optional: power_kw, voltage,
    frequency. Timestamp values must be ISO 8601.
    """
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please select a .csv file.")
    raw = await file.read(MAX_CSV_BYTES + 1)
    if len(raw) > MAX_CSV_BYTES:
        raise HTTPException(status_code=413, detail="CSV file must be 5 MB or smaller.")
    try:
        text = raw.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(text))
        headers = {header.strip().lower() for header in (reader.fieldnames or []) if header}
        required = {"timestamp", "energy_kwh"}
        if not required.issubset(headers):
            raise HTTPException(
                status_code=400,
                detail="CSV must include timestamp and energy_kwh columns. Optional: power_kw, voltage, frequency.",
            )
        rows = []
        for line_number, raw_row in enumerate(reader, start=2):
            if len(rows) >= MAX_CSV_ROWS:
                raise HTTPException(status_code=413, detail=f"CSV cannot contain more than {MAX_CSV_ROWS} readings.")
            row = {(key or "").strip().lower(): (value or "").strip() for key, value in raw_row.items()}
            try:
                payload = schemas.EnergyDataIngest(
                    timestamp=row.get("timestamp"),
                    energy_kwh=row.get("energy_kwh"),
                    power_kw=row.get("power_kw") or None,
                    voltage=row.get("voltage") or None,
                    frequency=row.get("frequency") or None,
                    source=schemas.DataSourceEnum.CSV,
                )
                if payload.energy_kwh < 0 or any(
                    value is not None and value < 0
                    for value in (payload.power_kw, payload.voltage, payload.frequency)
                ):
                    raise ValueError("measurement values cannot be negative")
                rows.append(EnergyData(
                    user_id=current_user.id,
                    timestamp=payload.timestamp,
                    energy_kwh=payload.energy_kwh,
                    power_kw=payload.power_kw,
                    voltage=payload.voltage,
                    frequency=payload.frequency,
                    source=DataSource.CSV,
                ))
            except (ValueError, TypeError) as exc:
                raise HTTPException(status_code=400, detail=f"Invalid CSV row {line_number}: {exc}") from exc
        if not rows:
            raise HTTPException(status_code=400, detail="CSV contains no readings.")
    except UnicodeDecodeError as exc:
        raise HTTPException(status_code=400, detail="CSV must be UTF-8 encoded.") from exc
    except csv.Error as exc:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {exc}") from exc

    try:
        db.add_all(rows)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="CSV import could not be saved. No rows were imported.")
    return {"imported": len(rows), "message": f"Imported {len(rows)} readings."}

# ---------------------------------------------------------------------------
# Dashboard Analytics
# ---------------------------------------------------------------------------
@router.get("/summary", response_model=schemas.DashboardSummaryResponse)
def get_dashboard_summary(
    source: DataSource | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get aggregated summary metrics for the user's dashboard (last 24 hours).
    """
    # Define a 24-hour window
    time_threshold = datetime.now(timezone.utc) - timedelta(hours=24)
    
    # Calculate total consumption in the last 24h
    summary_query = db.query(EnergyData).filter(
        EnergyData.user_id == current_user.id,
        EnergyData.timestamp >= time_threshold
    )
    if source is not None:
        summary_query = summary_query.filter(EnergyData.source == source)
    total_kwh = summary_query.with_entities(func.sum(EnergyData.energy_kwh)).scalar() or 0.0
    
    # Calculate peak demand in the last 24h
    peak_query = db.query(EnergyData).filter(
        EnergyData.user_id == current_user.id,
        EnergyData.timestamp >= time_threshold
    )
    if source is not None:
        peak_query = peak_query.filter(EnergyData.source == source)
    peak_kw = peak_query.with_entities(func.max(EnergyData.power_kw)).scalar() or 0.0
    
    # Simulated metrics (Cost and Appliances)
    # Ideally, cost = total_kwh * user.household.tariff_per_kwh
    tariff = 7.5 # Fallback
    if current_user.household:
        tariff = current_user.household.tariff_per_kwh
        
    estimated_cost = total_kwh * tariff
    
    active_appliances = 0
    if current_user.appliances:
        active_appliances = sum(1 for app in current_user.appliances if app.is_active)
    
    return schemas.DashboardSummaryResponse(
        total_consumption_kwh=round(total_kwh, 2),
        estimated_cost=round(estimated_cost, 2),
        active_appliances=active_appliances,
        peak_demand_kw=round(peak_kw, 2),
        health_status="Healthy",
        alerts_count=0
    )


@router.get("/timeseries", response_model=schemas.DashboardTimeSeriesResponse)
def get_dashboard_timeseries(
    source: DataSource | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get timeseries data for charts. 
    Returns the last 12 readings from the database, grouped by hour (simulated).
    """
    # Fetch recent readings
    readings_query = db.query(EnergyData).filter(
        EnergyData.user_id == current_user.id
    )
    if source is not None:
        readings_query = readings_query.filter(EnergyData.source == source)
    recent_readings = readings_query.order_by(EnergyData.timestamp.desc()).limit(12).all()
    
    # If no data, return empty
    history = []
    if recent_readings:
        # Reverse to chronological order
        recent_readings.reverse()
        for r in recent_readings:
            history.append(schemas.TimeSeriesDataPoint(
                timestamp=r.timestamp.strftime("%H:%M"),
                value=round(r.power_kw or r.energy_kwh, 2)
            ))
            
    # Simulate a couple of prediction points based on the last value
    prediction = []
    if history:
        last_val = history[-1].value
        # Add 3 mock future hours
        for i in range(1, 4):
            future_time = (datetime.now(timezone.utc) + timedelta(hours=i)).strftime("%H:%M")
            mock_val = max(0, last_val + (i * 0.5 * (-1 if i % 2 == 0 else 1))) # Random wiggle
            prediction.append(schemas.TimeSeriesDataPoint(
                timestamp=future_time,
                value=round(mock_val, 2)
            ))
            
    return schemas.DashboardTimeSeriesResponse(
        history=history,
        prediction=prediction
    )
