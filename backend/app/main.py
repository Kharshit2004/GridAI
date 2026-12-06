"""
GridAI — AI for Energy Optimization in Smart Grids
FastAPI Application Entry Point
"""
from typing import Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import Base, engine

# Import all models so SQLAlchemy registers them with Base
import app.models  # noqa: F401

# Create all database tables on startup (safe — skips existing tables)
Base.metadata.create_all(bind=engine)

# Create FastAPI application
app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered smart energy management system for energy optimization in smart grids.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Auth router
from app.auth.router import router as auth_router
app.include_router(auth_router, prefix="/api/auth", tags=["Authentication"])

# Users router
from app.routers.users import router as users_router
app.include_router(users_router, prefix="/api/users", tags=["Users"])

# Energy router
from app.energy.router import router as energy_router
app.include_router(energy_router, prefix="/api/energy", tags=["Energy"])

# Smart-meter REST reads and MQTT ingestion (separate from the user energy API)
from app.smartmeter.router import router as smartmeter_router
app.include_router(smartmeter_router, prefix="/api/smartmeters", tags=["Smart Meters"])

# ML Forecasting router
from app.ml.router import router as ml_router
app.include_router(ml_router, prefix="/api/ml", tags=["ML Forecasting"])

# Optimization router
from app.routers.optimization import router as optimization_router
app.include_router(optimization_router, prefix="/api/optimization", tags=["Optimization"])

# Alerts router
from app.routers.alerts import router as alerts_router
app.include_router(alerts_router, prefix="/api/alerts", tags=["Alerts"])


@app.on_event("startup")
def start_smart_meter_mqtt_ingestion():
    """Start the MQTT subscriber without coupling device ingestion to auth."""
    from app.smartmeter.service import SmartMeterMQTTIngestor

    try:
        app.state.smart_meter_ingestor = SmartMeterMQTTIngestor()
        app.state.smart_meter_ingestor.start()
    except Exception:
        # Keep existing API routes available if MQTT is not configured/reachable.
        import logging
        logging.getLogger(__name__).exception("Smart-meter MQTT subscriber failed to start")


@app.on_event("shutdown")
def stop_smart_meter_mqtt_ingestion():
    ingestor = getattr(app.state, "smart_meter_ingestor", None)
    if ingestor is not None:
        ingestor.stop()

# WebSocket Live Telemetry Endpoint
from fastapi import WebSocket, WebSocketDisconnect, Query
from app.services.websocket_manager import ws_manager
from app.auth.utils import decode_token

@app.websocket("/ws/energy/live")
async def websocket_energy_live(
    websocket: WebSocket,
    token: Optional[str] = Query(None)
):
    user_id = None
    if token:
        user_id = decode_token(token)
    
    # Fallback to demo user 1 if testing without token
    if not user_id:
        user_id = 1
        
    await ws_manager.connect(user_id, websocket)
    try:
        # Send initial confirmation
        await websocket.send_json({
            "type": "CONNECTION_ESTABLISHED",
            "message": f"Connected to GridAI Live Stream (User: {user_id})"
        })
        while True:
            # Keep socket alive and accept ping/pong or client queries
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(user_id, websocket)
    except Exception:
        ws_manager.disconnect(user_id, websocket)
@app.get("/", tags=["Health"])
async def root():
    """Root endpoint — confirms the API is running."""
    return {
        "application": settings.APP_NAME,
        "status": "running",
        "version": "1.0.0",
        "docs": "/docs",
    }


@app.get("/api/health", tags=["Health"])
async def health_check():
    """Health check endpoint with DB connectivity check."""
    from sqlalchemy import text
    from app.database import SessionLocal
    db_status = "connected"
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
    except Exception as e:
        db_status = f"error: {str(e)}"

    return {
        "status": "healthy",
        "application": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "database": db_status,
    }
