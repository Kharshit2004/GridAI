"""
Utility functions for authentication: password hashing, token creation, and verification.
"""
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from passlib.context import CryptContext
from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.config import settings
from app.models import User, UserRole
from app.database import SessionLocal

# ---------------------------------------------------------------------------
# OAuth2 scheme — tells FastAPI to look for "Authorization: Bearer <token>"
# ---------------------------------------------------------------------------
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# ---------------------------------------------------------------------------
# DB session dependency
# ---------------------------------------------------------------------------
def get_db():
    """Yield a SQLAlchemy session, closing it when done."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ---------------------------------------------------------------------------
# Password hashing
# ---------------------------------------------------------------------------
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def get_password_hash(password: str) -> str:
    """Return a bcrypt hash for the given plain password."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against its bcrypt hash."""
    return pwd_context.verify(plain_password, hashed_password)

# ---------------------------------------------------------------------------
# JWT token handling
# ---------------------------------------------------------------------------
def _create_token(data: dict, expires_delta: timedelta) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + expires_delta
    to_encode.update({"exp": expire, "iat": datetime.now(timezone.utc)})
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


def create_access_token(user_id: int) -> str:
    """Create a short‑lived access token for the given user id."""
    expires = timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
    return _create_token({"sub": str(user_id)}, expires)


def create_refresh_token(user_id: int) -> str:
    """Create a longer‑lived refresh token for the given user id."""
    expires = timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS)
    return _create_token({"sub": str(user_id), "type": "refresh"}, expires)


def create_password_reset_token(user_id: int) -> str:
    """Create a signed, short-lived token dedicated to password resets."""
    return _create_token(
        {"sub": str(user_id), "type": "password_reset"},
        timedelta(minutes=30),
    )


def decode_password_reset_token(token: str) -> Optional[int]:
    """Return the user ID only for an unexpired password-reset token."""
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        if payload.get("type") != "password_reset":
            return None
        subject = payload.get("sub")
        return int(subject) if subject is not None else None
    except (JWTError, TypeError, ValueError):
        return None


def decode_token(token: str) -> Optional[int]:
    """Decode a JWT and return the user_id (int) if valid, otherwise ``None``.

    The function verifies signature, expiry and algorithm based on the
    configuration in ``app.config.settings``.
    """
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        return int(user_id) if user_id is not None else None
    except JWTError:
        return None

# ---------------------------------------------------------------------------
# Misc helpers
# ---------------------------------------------------------------------------
def generate_verification_code(length: int = 6) -> str:
    """Generate a numeric verification code of the given length.
    Uses ``secrets`` for cryptographic randomness.
    """
    range_start = 10 ** (length - 1)
    range_end = (10 ** length) - 1
    return str(secrets.randbelow(range_end - range_start + 1) + range_start)


def get_user_by_email(db_session, email: str) -> Optional[User]:
    return db_session.query(User).filter(User.email == email).first()

# ---------------------------------------------------------------------------
# FastAPI dependencies — inject the current authenticated user
# ---------------------------------------------------------------------------
def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Decode the bearer token and return the corresponding User.

    Raises 401 if the token is invalid or the user doesn't exist.
    Raises 403 if the user is inactive or unverified.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    user_id = decode_token(token)
    if user_id is None:
        raise credentials_exception
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated")
    if not user.is_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Email not verified")
    return user


def get_current_admin(current_user: User = Depends(get_current_user)) -> User:
    """Restrict access to admin users only."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user
