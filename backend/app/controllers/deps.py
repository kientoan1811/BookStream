from __future__ import annotations

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from ..core.config import settings
from ..core.security import decode_access_token
from ..db.session import get_session
from ..db.sql_utils import fetch_one
from ..models.context import CustomerContext, StaffContext

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.api_v1_str}/auth/customer/login",
    scopes={"customer": "Customer actions", "staff": "Staff/admin actions"},
)
staff_oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.api_v1_str}/auth/staff/login",
    scopes={"staff": "Staff/admin actions"},
)


def get_db() -> Session:
    with get_session() as session:
        yield session


def _decode_token(token: str, expected_scope: str) -> str:
    try:
        payload = decode_access_token(token)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    if payload.get("scope") != expected_scope:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token scope")
    return str(payload.get("sub"))


def get_current_customer(db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)) -> CustomerContext:
    user_id = _decode_token(token, "customer")
    customer = fetch_one(
        db,
        """
        SELECT customer_id, full_name, username, email, default_address, birthdate, loyalty_points
        FROM customer
        WHERE customer_id = :customer_id
        """,
        {"customer_id": int(user_id)},
    )
    if not customer:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Customer not found")
    return CustomerContext(
        customer_id=customer["customer_id"],
        full_name=customer["full_name"],
        username=customer["username"],
        email=customer["email"],
        default_address=customer["default_address"],
        birthdate=customer["birthdate"],
        loyalty_points=customer["loyalty_points"],
    )


def get_current_staff(db: Session = Depends(get_db), token: str = Depends(staff_oauth2_scheme)) -> StaffContext:
    staff_id = _decode_token(token, "staff")
    staff = fetch_one(
        db,
        """
        SELECT staff_id, username
        FROM staff
        WHERE staff_id = :staff_id
        """,
        {"staff_id": staff_id},
    )
    if not staff:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Staff not found")
    return StaffContext(staff_id=staff["staff_id"], username=staff["username"])
