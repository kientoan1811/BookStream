from __future__ import annotations

from datetime import date
from typing import List, Optional

from pydantic import BaseModel

from .base import ORMModel
from .cart import OrderSummary


class CustomerPhone(ORMModel):
    phone_number: str


class CustomerProfile(ORMModel):
    customer_id: int
    username: str
    address: Optional[str]
    birthdate: Optional[date]
    loyalty_points: int
    phones: List[str]


class UpdateProfileRequest(BaseModel):
    address: Optional[str]
    birthdate: Optional[date]
    phones: List[str]
