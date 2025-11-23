from __future__ import annotations

from datetime import date

from pydantic import BaseModel, EmailStr


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    scope: str


class LoginRequest(BaseModel):
    username: str
    password: str


class RegisterRequest(BaseModel):
    full_name: str
    username: str
    email: EmailStr
    password: str
    birthdate: date
    default_address: str


class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str
