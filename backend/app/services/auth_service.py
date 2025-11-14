from __future__ import annotations

from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..core.security import create_access_token, get_password_hash, verify_password
from ..models.entities import Customer, Staff


def _password_is_hashed(value: str) -> bool:
    return value.startswith("$2b$") or value.startswith("$2a$")


def _verify_and_upgrade_password(entity, input_password: str, db: Session) -> bool:
    stored_password = entity.password or ""
    if _password_is_hashed(stored_password):
        return verify_password(input_password, stored_password)
    if stored_password == input_password:
        entity.password = get_password_hash(input_password)
        db.add(entity)
        db.commit()
        db.refresh(entity)
        return True
    return False


def authenticate_customer(db: Session, username: str, password: str) -> str:
    customer = db.query(Customer).filter(Customer.username == username).first()
    if not customer or not _verify_and_upgrade_password(customer, password, db):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return create_access_token(str(customer.customer_id), scope="customer")


def authenticate_staff(db: Session, username: str, password: str) -> str:
    staff = db.query(Staff).filter(Staff.username == username).first()
    if not staff or not _verify_and_upgrade_password(staff, password, db):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return create_access_token(str(staff.staff_id), scope="staff")


def register_customer(db: Session, username: str, password: str, address: str | None, birthdate: str | None) -> Customer:
    existing = db.query(Customer).filter(Customer.username == username).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Username already taken")
    customer = Customer(
        username=username,
        password=get_password_hash(password),
        address=address,
        birthdate=datetime.strptime(birthdate, "%Y-%m-%d").date() if birthdate else None,
        loyalty_points=0,
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer
