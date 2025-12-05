from __future__ import annotations

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..core.security import get_password_hash, verify_password
from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.staff import StaffResponse


def _password_is_hashed(value: str) -> bool:
    return value.startswith("$2b$") or value.startswith("$2a$")


def _verify_and_upgrade_password(
    *,
    db: Session,
    table: str,
    pk_column: str,
    entity_id: int,
    password_column: str,
    stored_password: str,
    input_password: str,
) -> bool:
    if _password_is_hashed(stored_password or ""):
        return verify_password(input_password, stored_password or "")
    if stored_password == input_password:
        hashed = get_password_hash(input_password)
        execute(
            db,
            f"UPDATE {table} SET {password_column} = :password WHERE {pk_column} = :entity_id",
            {"password": hashed, "entity_id": entity_id},
        )
        db.commit()
        return True
    return False


# =============================================================================
# STORED PROCEDURE CALLS
# =============================================================================

def _call_sp_authenticate_staff(db: Session, username: str) -> dict:
    """Call sp_authenticate_staff stored procedure."""
    rows = fetch_all(db, "CALL sp_authenticate_staff(:username)", {"username": username})
    return rows[0] if rows else None


def _call_sp_change_staff_password(db: Session, staff_id: str, new_password_hash: str) -> None:
    """Call sp_change_staff_password stored procedure."""
    execute(
        db,
        "CALL sp_change_staff_password(:staff_id, :password_hash)",
        {"staff_id": staff_id, "password_hash": new_password_hash}
    )


def _call_sp_get_staff_profile(db: Session, staff_id: str) -> dict:
    """Call sp_get_staff_profile stored procedure."""
    rows = fetch_all(db, "CALL sp_get_staff_profile(:staff_id)", {"staff_id": staff_id})
    return rows[0] if rows else None


def _call_sp_update_staff_profile(
    db: Session,
    staff_id: str,
    full_name: str | None,
    email: str | None,
    salary: float | None
) -> dict:
    """Call sp_update_staff_profile stored procedure."""
    rows = fetch_all(
        db,
        "CALL sp_update_staff_profile(:staff_id, :full_name, :email, :salary)",
        {"staff_id": staff_id, "full_name": full_name, "email": email, "salary": salary}
    )
    return rows[0] if rows else None


# =============================================================================
# PUBLIC FUNCTIONS
# =============================================================================

def authenticate_staff(db: Session, username: str, password: str) -> StaffResponse:
    """Authenticate staff login using stored procedure."""
    staff = _call_sp_authenticate_staff(db, username)
    if not staff or not _verify_and_upgrade_password(
        db=db,
        table="staff",
        pk_column="staff_id",
        entity_id=staff["staff_id"],
        password_column="password_hash",
        stored_password=staff["password_hash"],
        input_password=password,
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Wrong account or password")
    return StaffResponse(
        staff_id=staff["staff_id"],
        username=staff["username"],
        email=staff.get("email"),
        full_name=staff.get("full_name"),
        role=staff.get("role"),
        salary=float(staff.get("salary") or 0),
    )


def change_staff_password(db: Session, staff_id: str, old_password: str, new_password: str) -> None:
    """Change staff password using stored procedure."""
    # First verify the old password
    staff = fetch_one(db, "SELECT password_hash FROM staff WHERE staff_id = :id", {"id": staff_id})
    if not staff:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
    if not _verify_and_upgrade_password(
        db=db,
        table="staff",
        pk_column="staff_id",
        entity_id=staff_id,
        password_column="password_hash",
        stored_password=staff["password_hash"],
        input_password=old_password,
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid current password")
    
    # Use stored procedure to change password
    try:
        _call_sp_change_staff_password(db, staff_id, get_password_hash(new_password))
    except Exception as e:
        error_msg = str(e)
        if "not found" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


def get_staff_profile(db: Session, staff_id: str) -> StaffResponse:
    """Get staff profile using stored procedure."""
    try:
        row = _call_sp_get_staff_profile(db, staff_id)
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


def update_staff_profile(
    db: Session,
    staff_id: str,
    full_name: str | None = None,
    email: str | None = None,
    salary: float | None = None,
) -> StaffResponse:
    """Update staff profile using stored procedure."""
    try:
        row = _call_sp_update_staff_profile(db, staff_id, full_name, email, salary)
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
        elif "Duplicate entry" in error_msg and "email" in error_msg:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Email is already in use by another staff member"
            )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to update staff profile")

