from __future__ import annotations

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..core.security import get_password_hash, verify_password
from ..db.sql_utils import execute, fetch_one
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


def authenticate_staff(db: Session, username: str, password: str) -> StaffResponse:
    staff = fetch_one(
        db,
        """
        SELECT staff_id, username, email, full_name, role, salary, password_hash
        FROM staff
        WHERE username = :username
        """,
        {"username": username},
    )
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
    execute(
        db,
        "UPDATE staff SET password_hash = :password WHERE staff_id = :id",
        {"password": get_password_hash(new_password), "id": staff_id},
    )
    db.commit()


def get_staff_profile(db: Session, staff_id: str) -> StaffResponse:
    row = fetch_one(
        db,
        """
        SELECT staff_id, username, email, full_name, role, salary
        FROM staff
        WHERE staff_id = :staff_id
        """,
        {"staff_id": staff_id},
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


def update_staff_profile(
    db: Session,
    staff_id: str,
    full_name: str | None = None,
    email: str | None = None,
    salary: float | None = None,
) -> StaffResponse:
    # Build update fields dynamically (staff_id cannot be changed due to foreign key constraints)
    update_fields = []
    params = {"staff_id": staff_id}

    if full_name is not None:
        update_fields.append("full_name = :full_name")
        params["full_name"] = full_name

    if email is not None:
        update_fields.append("email = :email")
        params["email"] = email

    if salary is not None:
        update_fields.append("salary = :salary")
        params["salary"] = salary

    if not update_fields:
        # No fields to update, just return current profile
        return get_staff_profile(db, staff_id)

    try:
        # Execute update
        execute(
            db,
            f"UPDATE staff SET {', '.join(update_fields)} WHERE staff_id = :staff_id",
            params,
        )
        db.commit()
    except Exception as e:
        db.rollback()
        error_msg = str(e)
        if "Duplicate entry" in error_msg and "email" in error_msg:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Email '{email}' is already in use by another staff member"
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to update staff profile"
        )

    # Return updated profile
    return get_staff_profile(db, staff_id)

