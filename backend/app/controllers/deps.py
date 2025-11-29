from __future__ import annotations

from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..db.session import get_session
from ..db.sql_utils import fetch_one
from ..models.context import StaffContext


def get_db() -> Session:
    with get_session() as session:
        yield session


def get_current_staff(db: Session = Depends(get_db)) -> StaffContext:
    staff = fetch_one(
        db,
        """
        SELECT staff_id, username
        FROM staff
        ORDER BY staff_id ASC
        LIMIT 1
        """,
    )
    if not staff:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Staff not found")
    return StaffContext(staff_id=staff["staff_id"], username=staff["username"])
