"""
User profile API routes.
Protected endpoints that require a valid JWT token.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config import settings
from app.models import User, UserRole
from app.auth.utils import get_current_admin, get_current_user, get_db
from app.auth import schemas, utils
from app.auth.schemas import UserResponse, UserUpdate

router = APIRouter()


def _user_response(user: User) -> UserResponse:
    is_master = bool(settings.MASTER_ADMIN_EMAIL and user.email.lower() == settings.MASTER_ADMIN_EMAIL)
    return UserResponse(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        role=user.role.value if hasattr(user.role, "value") else str(user.role),
        is_active=user.is_active,
        is_verified=user.is_verified,
        profile_picture=user.profile_picture,
        created_at=str(user.created_at) if user.created_at else None,
        is_master_admin=is_master,
    )


@router.get("/admin", response_model=list[UserResponse])
def list_users(
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """List account records for the protected admin user-management page."""
    users = db.query(User).order_by(User.created_at.desc(), User.id.desc()).all()
    return [_user_response(user) for user in users]


@router.post("/admin", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: schemas.AdminUserCreate,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Create an account through the admin-only endpoint; public signup cannot assign roles."""
    if payload.role == "ADMIN":
        if settings.MASTER_ADMIN_EMAIL and _admin.email.lower() != settings.MASTER_ADMIN_EMAIL:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the designated master admin can create new admin accounts.",
            )

    if utils.get_user_by_email(db, payload.email):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=utils.get_password_hash(payload.password),
        role=UserRole(payload.role),
        is_active=True,
        is_verified=False,
        verification_code=utils.generate_verification_code(6),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    from app.services.email_service import send_verification_email

    send_verification_email(user.email, user.full_name, user.verification_code)
    return _user_response(user)


@router.delete("/admin/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Delete a standard user account; admins cannot delete themselves or another admin."""
    target = db.query(User).filter(User.id == user_id).first()
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if target.id == admin.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You cannot delete your own admin account")
    if target.role == UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin accounts cannot be deleted here")
    db.delete(target)
    db.commit()
    return None


@router.get("/me", response_model=UserResponse)
def get_my_profile(current_user: User = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    return _user_response(current_user)


@router.put("/me", response_model=UserResponse)
def update_my_profile(
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update the authenticated user's profile (full_name, profile_picture)."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name
    if payload.profile_picture is not None:
        current_user.profile_picture = payload.profile_picture

    db.add(current_user)
    db.commit()
    db.refresh(current_user)

    return UserResponse(
        id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        role=current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role),
        is_active=current_user.is_active,
        is_verified=current_user.is_verified,
        profile_picture=current_user.profile_picture,
        created_at=str(current_user.created_at) if current_user.created_at else None,
    )
