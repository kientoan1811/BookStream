from __future__ import annotations

from datetime import date

from pydantic import BaseModel


class AdminCustomerResponse(BaseModel):
    customer_id: int
    full_name: str
    username: str
    email: str
    default_address: str
    birthdate: date
    loyalty_points: int
    total_orders: int
    total_spent: float
    age: int  # Calculated using func_calculate_age SQL function

    class Config:
        from_attributes = True
