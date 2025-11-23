from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Optional


@dataclass(frozen=True)
class CustomerContext:
    customer_id: int
    full_name: str
    username: str
    email: str
    default_address: str
    birthdate: date
    loyalty_points: int


@dataclass(frozen=True)
class StaffContext:
    staff_id: str
    username: str
