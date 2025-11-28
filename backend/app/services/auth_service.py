from __future__ import annotations

from datetime import datetime, date

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..core.security import create_access_token, get_password_hash, verify_password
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


def authenticate_customer(db: Session, username: str, password: str) -> str:
    customer = fetch_one(
        db,
        """
        SELECT customer_id, password_hash
        FROM customer
        WHERE username = :username
        """,
        {"username": username},
    )
    if not customer or not _verify_and_upgrade_password(
        db=db,
        table="customer",
        pk_column="customer_id",
        entity_id=customer["customer_id"],
        password_column="password_hash",
        stored_password=customer["password_hash"],
        input_password=password,
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Wrong account or password")
    return create_access_token(str(customer["customer_id"]), scope="customer")


def authenticate_staff(db: Session, username: str, password: str) -> str:
    staff = fetch_one(
        db,
        """
        SELECT staff_id, password_hash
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
    return create_access_token(str(staff["staff_id"]), scope="staff")


def register_customer(
    db: Session,
    *,
    full_name: str,
    username: str,
    email: str,
    password: str,
    default_address: str,
    birthdate: date,
) -> int:
    existing = fetch_one(
        db,
        """
        SELECT customer_id
        FROM customer
        WHERE username = :username OR email = :email
        """,
        {"username": username, "email": email},
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Username already taken")
    result = execute(
        db,
        """
        INSERT INTO customer (full_name, username, email, password_hash, birthdate, default_address, loyalty_points)
        VALUES (:full_name, :username, :email, :password_hash, :birthdate, :default_address, 0)
        """,
        {
            "full_name": full_name,
            "username": username,
            "email": email,
            "password_hash": get_password_hash(password),
            "birthdate": birthdate,
            "default_address": default_address,
        },
    )
    db.commit()
    return int(result.lastrowid)


def change_customer_password(db: Session, customer_id: int, old_password: str, new_password: str) -> None:
    customer = fetch_one(db, "SELECT password_hash FROM customer WHERE customer_id = :id", {"id": customer_id})
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    if not _verify_and_upgrade_password(
        db=db,
        table="customer",
        pk_column="customer_id",
        entity_id=customer_id,
        password_column="password_hash",
        stored_password=customer["password_hash"],
        input_password=old_password,
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid current password")
    execute(
        db,
        "UPDATE customer SET password_hash = :password WHERE customer_id = :id",
        {"password": get_password_hash(new_password), "id": customer_id},
    )
    db.commit()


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
