"""Staff management service."""
from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..core.security import get_password_hash
from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.staff import StaffCreateRequest, StaffResponse, StaffUpdateRequest


@dataclass
class StaffQueryParams:
    search: Optional[str] = None
    role_filter: Optional[str] = "all"  # all, admin, manager, staff
    sort_by: Optional[str] = "none"  # none, staffId, fullName, role, salary
    sort_dir: Optional[str] = "asc"


# =============================================================================
# STORED PROCEDURE CALLS
# =============================================================================

def _call_sp_list_staff(db: Session) -> List[dict]:
    """Call sp_list_staff stored procedure."""
    return fetch_all(db, "CALL sp_list_staff()")


def _call_sp_query_staff(
    db: Session,
    search: Optional[str],
    role_filter: Optional[str],
    sort_by: Optional[str],
    sort_dir: Optional[str]
) -> List[dict]:
    """Call sp_query_staff stored procedure."""
    return fetch_all(
        db,
        "CALL sp_query_staff(:search, :role_filter, :sort_by, :sort_dir)",
        {
            "search": search,
            "role_filter": role_filter,
            "sort_by": sort_by,
            "sort_dir": sort_dir
        }
    )


def _call_sp_create_staff(
    db: Session,
    staff_id: str,
    full_name: str,
    username: str,
    email: str,
    password_hash: str,
    role: str,
    salary: float
) -> dict:
    """Call sp_create_staff stored procedure."""
    rows = fetch_all(
        db,
        """CALL sp_create_staff(
            :staff_id, :full_name, :username, :email, :password_hash, :role, :salary
        )""",
        {
            "staff_id": staff_id,
            "full_name": full_name,
            "username": username,
            "email": email,
            "password_hash": password_hash,
            "role": role,
            "salary": salary
        }
    )
    return rows[0] if rows else None


def _call_sp_update_staff(
    db: Session,
    staff_id: str,
    email: Optional[str],
    full_name: Optional[str],
    role: Optional[str],
    salary: Optional[float],
    password_hash: Optional[str]
) -> dict:
    """Call sp_update_staff stored procedure."""
    rows = fetch_all(
        db,
        """CALL sp_update_staff(
            :staff_id, :email, :full_name, :role, :salary, :password_hash
        )""",
        {
            "staff_id": staff_id,
            "email": email,
            "full_name": full_name,
            "role": role,
            "salary": salary,
            "password_hash": password_hash
        }
    )
    return rows[0] if rows else None


def _call_sp_delete_staff(db: Session, staff_id: str, force: bool) -> None:
    """Call sp_delete_staff stored procedure."""
    execute(
        db,
        "CALL sp_delete_staff(:staff_id, :force)",
        {"staff_id": staff_id, "force": force}
    )


# =============================================================================
# PUBLIC FUNCTIONS
# =============================================================================

def query_staff(db: Session, params: StaffQueryParams) -> List[dict]:
    """Query staff with filtering, searching, and sorting using stored procedure."""
    rows = _call_sp_query_staff(
        db,
        search=params.search,
        role_filter=params.role_filter,
        sort_by=params.sort_by,
        sort_dir=params.sort_dir
    )
    return [
        {
            "staffId": row["staff_id"],
            "username": row["username"],
            "email": row["email"],
            "fullName": row["full_name"],
            "role": row["role"],
            "salary": float(row["salary"] or 0),
        }
        for row in rows
    ]


def list_staff(db: Session) -> List[StaffResponse]:
    """List all staff using stored procedure."""
    rows = _call_sp_list_staff(db)
    return [
        StaffResponse(
            staff_id=row["staff_id"],
            username=row["username"],
            email=row["email"],
            full_name=row["full_name"],
            role=row["role"],
            salary=float(row["salary"] or 0),
        )
        for row in rows
    ]


def create_staff(db: Session, payload: StaffCreateRequest) -> StaffResponse:
    """Create a new staff member using stored procedure."""
    try:
        row = _call_sp_create_staff(
            db,
            staff_id=payload.staff_id,
            full_name=payload.full_name,
            username=payload.username,
            email=payload.email,
            password_hash=get_password_hash(payload.password),
            role=payload.role,
            salary=payload.salary
        )
        if not row:
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to create staff")
        return StaffResponse(
            staff_id=row["staff_id"],
            username=row["username"],
            email=row["email"],
            full_name=row["full_name"],
            role=row["role"],
            salary=float(row["salary"] or 0),
        )
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "already exists" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Staff already exists")
        elif "required" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error_msg)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


def update_staff(db: Session, staff_id: str, payload: StaffUpdateRequest) -> StaffResponse:
    """Update a staff member using stored procedure."""
    try:
        row = _call_sp_update_staff(
            db,
            staff_id=staff_id,
            email=payload.email,
            full_name=payload.full_name,
            role=payload.role,
            salary=payload.salary,
            password_hash=get_password_hash(payload.password) if payload.password else None
        )
        if not row:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
        return StaffResponse(
            staff_id=row["staff_id"],
            username=row["username"],
            email=row["email"],
            full_name=row["full_name"],
            role=row["role"],
            salary=float(row["salary"] or 0),
        )
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "not found" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


def delete_staff(db: Session, staff_id: str, force: bool = False) -> None:
    """Delete a staff member using stored procedure."""
    try:
        _call_sp_delete_staff(db, staff_id, force)
    except Exception as e:
        error_msg = str(e)
        if "not found" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
        elif "related records" in error_msg.lower() or "force=true" in error_msg.lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Staff has related records. Use force=true to delete."
            )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
