"""
Pydantic schemas for authentication endpoints.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Literal, Optional


class UserCreate(BaseModel):
    full_name: str = Field(..., max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=6)


class AdminUserCreate(UserCreate):
    """Role selection accepted only by the authenticated admin user endpoint."""
    role: Literal["USER", "ADMIN"] = "USER"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class EmailVerification(BaseModel):
    email: EmailStr
    code: str = Field(..., max_length=10)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[int] = None

class ForgotPasswordRequest(BaseModel):
    email: EmailStr


# ---------------------------------------------------------------------------
# User profile schemas
# ---------------------------------------------------------------------------
class UserResponse(BaseModel):
    """Read-only user profile returned by GET /api/users/me."""
    id: int
    full_name: str
    email: str
    role: str
    is_active: bool
    is_verified: bool
    profile_picture: Optional[str] = None
    created_at: Optional[str] = None
    is_master_admin: Optional[bool] = False

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    """Editable fields for PUT /api/users/me."""
    full_name: Optional[str] = Field(None, max_length=150)
    profile_picture: Optional[str] = Field(None, max_length=500)
