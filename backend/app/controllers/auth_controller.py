from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .deps import get_current_staff, get_db
from ..views.auth import ChangePasswordRequest, LoginRequest
from ..views.staff import StaffResponse
from ..services import auth_service
from ..models.context import StaffContext

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/staff/login", response_model=StaffResponse)
def login_staff(payload: LoginRequest, db: Session = Depends(get_db)):
    return auth_service.authenticate_staff(db, payload.username, payload.password)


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
