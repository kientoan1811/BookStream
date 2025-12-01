from __future__ import annotations

from pydantic import BaseModel, EmailStr, Field


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    scope: str


class LoginRequest(BaseModel):
    username: str = Field(..., max_length=50)
    password: str = Field(..., max_length=255)


class ChangePasswordRequest(BaseModel):
    old_password: str = Field(..., max_length=255)
    new_password: str = Field(..., min_length=4, max_length=255)
