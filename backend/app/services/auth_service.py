from __future__ import annotations

from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..core.security import create_access_token, get_password_hash, verify_password
from ..db.sql_utils import execute, fetch_one


def _password_is_hashed(value: str) -> bool:
    return value.startswith("$2b$") or value.startswith("$2a$")


def _verify_and_upgrade_password(
    *,
    db: Session,
    table: str,
    pk_column: str,
    entity_id: int,
    stored_password: str,
    input_password: str,
) -> bool:
    if _password_is_hashed(stored_password or ""):
        return verify_password(input_password, stored_password or "")
    if stored_password == input_password:
        hashed = get_password_hash(input_password)
        execute(
            db,
            f"UPDATE {table} SET password = :password WHERE {pk_column} = :entity_id",
            {"password": hashed, "entity_id": entity_id},
        )
        db.commit()
        return True
    return False


def authenticate_customer(db: Session, username: str, password: str) -> str:
    customer = fetch_one(
        db,
        """
        SELECT customer_id, password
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
        stored_password=customer["password"],
        input_password=password,
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return create_access_token(str(customer["customer_id"]), scope="customer")


def authenticate_staff(db: Session, username: str, password: str) -> str:
    staff = fetch_one(
        db,
        """
        SELECT staff_id, password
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
        stored_password=staff["password"],
        input_password=password,
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return create_access_token(str(staff["staff_id"]), scope="staff")


def register_customer(db: Session, username: str, password: str, address: str | None, birthdate: str | None) -> int:
    existing = fetch_one(
        db,
        """
        SELECT customer_id
        FROM customer
        WHERE username = :username
        """,
        {"username": username},
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Username already taken")
    parsed_birthdate = datetime.strptime(birthdate, "%Y-%m-%d").date() if birthdate else None
    result = execute(
        db,
        """
        INSERT INTO customer (username, password, address, birthdate, loyalty_points)
        VALUES (:username, :password, :address, :birthdate, 0)
        """,
        {
            "username": username,
            "password": get_password_hash(password),
            "address": address,
            "birthdate": parsed_birthdate,
        },
    )
    db.commit()
    return int(result.lastrowid)
