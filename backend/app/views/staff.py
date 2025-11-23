from __future__ import annotations

from pydantic import BaseModel, EmailStr, Field


class StaffResponse(BaseModel):
    staff_id: str
    username: str
    email: EmailStr
    full_name: str
    role: str
    salary: float

    class Config:
        from_attributes = True


class StaffCreateRequest(BaseModel):
    staff_id: str
    username: str = Field(..., min_length=3)
    email: EmailStr
    password: str = Field(..., min_length=4)
    full_name: str
    salary: float = Field(..., ge=0)
    role: str


class StaffUpdateRequest(BaseModel):
    email: EmailStr | None = None
    password: str | None = None
    full_name: str | None = None
    salary: float | None = Field(None, ge=0)
    role: str | None = None
