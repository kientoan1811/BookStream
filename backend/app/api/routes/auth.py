from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...api.deps import get_db
from ...schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from ...services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/customer/register", response_model=TokenResponse)
def register_customer(payload: RegisterRequest, db: Session = Depends(get_db)):
    customer = auth_service.register_customer(
        db=db, username=payload.username, password=payload.password, address=payload.address, birthdate=payload.birthdate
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
