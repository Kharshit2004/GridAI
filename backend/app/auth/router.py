"""
Authentication API routes (FastAPI).
Provides endpoints for user registration, email verification, login, and password reset.
All routes return Pydantic models defined in ``app.auth.schemas``.
"""
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status, Body
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

# Pydantic imports for request payloads
from pydantic import BaseModel, Field
from urllib.parse import urlencode

from app.database import SessionLocal
from app.models import User, UserRole
from app.auth import schemas, utils

router = APIRouter()

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ---------------------------------------------------------------------------
# Registration
# ---------------------------------------------------------------------------
@router.post("/register", response_model=schemas.UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(payload: schemas.UserCreate, db: Session = Depends(get_db)):
    # Note: function signature corrected (removed extra parenthesis)
    # Check for existing email
    if utils.get_user_by_email(db, payload.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )
    # Create user record
    user = User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=utils.get_password_hash(payload.password),
        role=UserRole.USER,
        is_active=True,
        is_verified=False,
    )
    # Generate verification code (6‑digit numeric)
    user.verification_code = utils.generate_verification_code(6)
    db.add(user)
    db.commit()
    # Send real email with user.verification_code
    from app.services.email_service import send_verification_email
    send_verification_email(user.email, user.full_name, user.verification_code)
    return schemas.UserResponse(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        role=UserRole.USER.value,
        is_active=user.is_active,
        is_verified=user.is_verified,
        profile_picture=user.profile_picture,
        created_at=str(user.created_at) if user.created_at else None,
    )

# ---------------------------------------------------------------------------
# Email verification
# ---------------------------------------------------------------------------
@router.post("/verify-email")
def verify_email(data: schemas.EmailVerification, db: Session = Depends(get_db)):
    user = utils.get_user_by_email(db, data.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.verification_code != data.code:
        raise HTTPException(status_code=400, detail="Invalid verification code")
    user.is_verified = True
    user.verification_code = None
    db.commit()
    return {"msg": "Email verified successfully"}

# ---------------------------------------------------------------------------
# Login – returns access and refresh tokens
# ---------------------------------------------------------------------------
@router.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends()):
    # OAuth2PasswordRequestForm provides ``username`` and ``password`` fields.
    email = form_data.username
    password = form_data.password
    db = SessionLocal()
    try:
        user = utils.get_user_by_email(db, email)
        if not user or not utils.verify_password(password, user.hashed_password):
            raise HTTPException(status_code=401, detail="Incorrect email or password", headers={"WWW-Authenticate": "Bearer"})
        if not user.is_verified:
            raise HTTPException(status_code=403, detail="Email not verified")
        access_token = utils.create_access_token(user.id)
        refresh_token = utils.create_refresh_token(user.id)
        return {"access_token": access_token, "token_type": "bearer"}
    finally:
        db.close()

# ---------------------------------------------------------------------------
# Forgot password – send a short-lived password reset link
# ---------------------------------------------------------------------------
@router.post("/forgot-password")
def forgot_password(payload: schemas.ForgotPasswordRequest = Body(...), db: Session = Depends(get_db)):
    user = utils.get_user_by_email(db, payload.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not utils.settings.SMTP_USER or not utils.settings.SMTP_PASSWORD:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password reset email is not configured. Configure SMTP_USER and SMTP_PASSWORD on the backend.",
        )

    user.reset_token = utils.create_password_reset_token(user.id)
    db.commit()
    query = urlencode({"email": user.email, "token": user.reset_token})
    reset_url = f"{utils.settings.FRONTEND_URL.rstrip('/')}/reset-password?{query}"
    from app.services.email_service import send_password_reset_email
    delivered = send_password_reset_email(user.email, user.full_name, reset_url)
    if not delivered:
        user.reset_token = None
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="We could not send the password reset email. Check the backend SMTP settings and logs.",
        )
    return {"msg": "Password reset link sent to your email"}

# ---------------------------------------------------------------------------
# Reset password – validates reset token and sets new password
# ---------------------------------------------------------------------------
class ResetPasswordPayload(BaseModel):
    email: str
    token: str
    new_password: str = Field(..., min_length=6)

@router.post("/reset-password")
def reset_password(data: ResetPasswordPayload, db: Session = Depends(get_db)):
    user = utils.get_user_by_email(db, data.email)
    token_user_id = utils.decode_password_reset_token(data.token)
    if (
        not user
        or user.reset_token != data.token
        or token_user_id != user.id
    ):
        raise HTTPException(status_code=400, detail="Invalid token")
    user.hashed_password = utils.get_password_hash(data.new_password)
    user.reset_token = None
    db.commit()
    return {"msg": "Password updated successfully"}
