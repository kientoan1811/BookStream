from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Optional


@dataclass(frozen=True)
class CustomerContext:
    customer_id: int
    username: str
    address: Optional[str]
    birthdate: Optional[date]
    loyalty_points: int


@dataclass(frozen=True)
class StaffContext:
    staff_id: int
    username: str
