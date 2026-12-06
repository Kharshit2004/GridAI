"""
FastAPI Router for Optimization Recommendations and Appliance Load Scheduling.
"""
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.user import User
from app.models.optimization import Optimization, OptimizationStatus
from app.auth.utils import get_current_user, get_db
from app.schemas.optimization import (
    OptimizationGenerateRequest,
    OptimizationPlanResponse,
    OptimizationResponse,
    OptimizationStatusUpdate
)
from app.services.optimization_engine import optimization_engine

router = APIRouter()


@router.post("/generate", response_model=OptimizationPlanResponse)
def generate_optimization_plan(
    req: OptimizationGenerateRequest = OptimizationGenerateRequest(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Run the AI scheduling engine for the current user's appliances and assets.
    Generates cost-optimized schedules and creates persisted recommendations.
    """
    return optimization_engine.generate_plan(db, current_user, req)


@router.get("/", response_model=List[OptimizationResponse])
def get_user_optimizations(
    status_filter: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Fetch all optimization recommendations for the current user.
    """
    query = db.query(Optimization).filter(Optimization.user_id == current_user.id)
    if status_filter:
        query = query.filter(Optimization.status == status_filter.upper())
    return query.order_by(Optimization.created_at.desc()).all()


@router.patch("/{opt_id}/status", response_model=OptimizationResponse)
def update_optimization_status(
    opt_id: int,
    update: OptimizationStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Accept, reject, or modify an optimization recommendation.
    """
    opt = db.query(Optimization).filter(
        Optimization.id == opt_id,
        Optimization.user_id == current_user.id
    ).first()

    if not opt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Optimization recommendation not found"
        )

    opt.status = update.status
    if update.user_note:
        opt.user_note = update.user_note
    opt.responded_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(opt)
    return opt
