from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .deps import get_db
from ..views.auth import ChangePasswordRequest, LoginRequest
from ..views.staff import StaffResponse
from ..services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/staff/login", response_model=StaffResponse)
def login_staff(payload: LoginRequest, db: Session = Depends(get_db)):
    return auth_service.authenticate_staff(db, payload.username, payload.password)


@router.post("/staff/password/{staff_id}")
def change_staff_password(
    staff_id: str,
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
):
    auth_service.change_staff_password(db, staff_id, payload.old_password, payload.new_password)
    return {"status": "ok"}


@router.get("/staff/profile/{staff_id}", response_model=StaffResponse)
def get_staff_profile(staff_id: str, db: Session = Depends(get_db)):
    return auth_service.get_staff_profile(db, staff_id)


@router.put("/staff/profile/{staff_id}", response_model=StaffResponse)
def update_staff_profile_route(
    staff_id: str,
    payload: dict,
    db: Session = Depends(get_db),
):
    return auth_service.update_staff_profile(
        db,
        staff_id,
        full_name=payload.get("full_name"),
        email=payload.get("email"),
        salary=payload.get("salary"),
    )
