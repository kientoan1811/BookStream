from __future__ import annotations

from pydantic import BaseModel


class AdminCustomerResponse(BaseModel):
    customer_id: int
    full_name: str | None
    email: str | None
    phone: str | None
    address: str | None
    order_count: int
    total_spent: float

    class Config:
        from_attributes = True
