from __future__ import annotations

from datetime import date

from pydantic import BaseModel, Field


class VoucherResponse(BaseModel):
    voucher_id: int
    code: str
    expiration_date: date | None = None
    discount_percentage: float | None = None
    date_issued: date | None = None

    class Config:
        from_attributes = True


class VoucherCreateRequest(BaseModel):
    code: str
    expiration_date: date | None = None
    discount_percentage: float = Field(..., ge=0)
    date_issued: date | None = None


class VoucherUpdateRequest(BaseModel):
    code: str | None = None
    expiration_date: date | None = None
    discount_percentage: float | None = Field(None, ge=0)
    date_issued: date | None = None
