from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .deps import get_current_customer, get_current_staff, get_db
from ..views.auth import ChangePasswordRequest, LoginRequest, RegisterRequest, TokenResponse
from ..views.staff import StaffResponse
from ..services import auth_service
from ..models.context import CustomerContext, StaffContext

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/customer/register", response_model=TokenResponse)
def register_customer(payload: RegisterRequest, db: Session = Depends(get_db)):
    customer = auth_service.register_customer(
        db=db,
        full_name=payload.full_name,
        username=payload.username,
        email=payload.email,
        password=payload.password,
        default_address=payload.default_address,
        birthdate=payload.birthdate,
    )
    token = auth_service.authenticate_customer(db, payload.username, payload.password)
    return TokenResponse(access_token=token, scope="customer")


@router.post("/customer/login", response_model=TokenResponse)
def login_customer(payload: LoginRequest, db: Session = Depends(get_db)):
    token = auth_service.authenticate_customer(db, payload.username, payload.password)
    return TokenResponse(access_token=token, scope="customer")


@router.post("/staff/login", response_model=TokenResponse)
def login_staff(payload: LoginRequest, db: Session = Depends(get_db)):
    token = auth_service.authenticate_staff(db, payload.username, payload.password)
    return TokenResponse(access_token=token, scope="staff")


@router.post("/customer/password")
def change_customer_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    customer: CustomerContext = Depends(get_current_customer),
):
    auth_service.change_customer_password(db, customer.customer_id, payload.old_password, payload.new_password)
    return {"status": "ok"}


@router.post("/staff/password")
def change_staff_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    staff: StaffContext = Depends(get_current_staff),
):
    auth_service.change_staff_password(db, staff.staff_id, payload.old_password, payload.new_password)
    return {"status": "ok"}


@router.get("/staff/me", response_model=StaffResponse)
def staff_me(db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    return auth_service.get_staff_profile(db, staff.staff_id)
