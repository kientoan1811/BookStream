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
    full_name: str
    username: str
    email: str
    default_address: str
    birthdate: date
    loyalty_points: int
    phones: List[str]


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str]
    email: Optional[str]
    default_address: Optional[str]
    birthdate: Optional[date]
    phones: List[str]
