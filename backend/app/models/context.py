from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class StaffContext:
    staff_id: str
    username: str
