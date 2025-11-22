from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .deps import get_current_customer, get_db
from ...models.context import CustomerContext
from ...views.cart import OrderSummary
from ...views.catalog import ReviewOut
from ...views.profile import CustomerProfile, UpdateProfileRequest
from ...services import profile_service

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=CustomerProfile)
def get_profile(db: Session = Depends(get_db), customer: CustomerContext = Depends(get_current_customer)):
    return profile_service.get_profile(db, customer)


@router.put("", response_model=CustomerProfile)
def update_profile(
    payload: UpdateProfileRequest,
    db: Session = Depends(get_db),
    customer: CustomerContext = Depends(get_current_customer),
):
    return profile_service.update_profile(db, customer, payload)


@router.get("/orders", response_model=list[OrderSummary])
def profile_orders(db: Session = Depends(get_db), customer: CustomerContext = Depends(get_current_customer)):
    return profile_service.list_orders(db, customer)


@router.get("/reviews", response_model=list[ReviewOut])
def profile_reviews(db: Session = Depends(get_db), customer: CustomerContext = Depends(get_current_customer)):
    return profile_service.list_reviews_by_customer(db, customer)


@router.delete("/reviews/{review_id}")
def delete_review(review_id: int, db: Session = Depends(get_db), customer: CustomerContext = Depends(get_current_customer)):
    profile_service.delete_review(db, customer.customer_id, review_id)
    return {"status": "deleted"}
