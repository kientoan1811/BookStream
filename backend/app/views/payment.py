from __future__ import annotations

from typing import Optional

from pydantic import BaseModel


class VnPayInitRequest(BaseModel):
    bank_code: Optional[str] = None
    locale: Optional[str] = None
    transaction_reference: Optional[str] = None
    order_info: Optional[str] = None
    voucher_id: Optional[int] = None
    shipping_method: Optional[str] = None


class VnPayInitResponse(BaseModel):
    payment_url: str
    transaction_reference: str
    amount: float


class VnPayConfirmResponse(BaseModel):
    order_id: int
    payment_status: str
    message: str
