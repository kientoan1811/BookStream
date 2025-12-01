from __future__ import annotations

from datetime import date

from pydantic import BaseModel, Field


class VoucherResponse(BaseModel):
    voucher_id: int
    code: str = Field(..., max_length=20)
    expiration_date: date | None = None
    discount_percentage: float | None = Field(default=None, ge=0, le=100)
    date_issued: date | None = None

    class Config:
        from_attributes = True


class VoucherCreateRequest(BaseModel):
    code: str = Field(..., max_length=20)
    expiration_date: date | None = None
    discount_percentage: float = Field(..., ge=0, le=100)
    date_issued: date | None = None


class VoucherUpdateRequest(BaseModel):
    code: str | None = Field(default=None, max_length=20)
    expiration_date: date | None = None
    discount_percentage: float | None = Field(default=None, ge=0, le=100)
    date_issued: date | None = None
