from __future__ import annotations

from pydantic import BaseModel, EmailStr, Field


class StaffResponse(BaseModel):
    staff_id: str = Field(..., max_length=7)
    username: str = Field(..., max_length=50)
    email: EmailStr
    full_name: str = Field(..., max_length=150)
    role: str
    salary: float

    class Config:
        from_attributes = True


class StaffCreateRequest(BaseModel):
    staff_id: str = Field(..., max_length=7)
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=4, max_length=255)
    full_name: str = Field(..., max_length=150)
    salary: float = Field(..., ge=0)
    role: str


class StaffUpdateRequest(BaseModel):
    email: EmailStr | None = None
    password: str | None = Field(default=None, max_length=255)
    full_name: str | None = Field(default=None, max_length=150)
    salary: float | None = Field(None, ge=0)
    role: str | None = None
