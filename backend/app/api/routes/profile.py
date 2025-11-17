from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...api.deps import get_current_customer, get_db
from ...models.entities import Customer
from ...schemas.cart import OrderSummary
from ...schemas.catalog import ReviewOut
from ...schemas.profile import CustomerProfile, UpdateProfileRequest
from ...services import profile_service

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=CustomerProfile)
def get_profile(db: Session = Depends(get_db), customer: Customer = Depends(get_current_customer)):
    return profile_service.get_profile(db, customer)


@router.put("", response_model=CustomerProfile)
def update_profile(
    payload: UpdateProfileRequest,
    db: Session = Depends(get_db),
    customer: Customer = Depends(get_current_customer),
):
    return profile_service.update_profile(db, customer, payload)


@router.get("/orders", response_model=list[OrderSummary])
def profile_orders(db: Session = Depends(get_db), customer: Customer = Depends(get_current_customer)):
    return profile_service.list_orders(db, customer)


@router.get("/reviews", response_model=list[ReviewOut])
def profile_reviews(db: Session = Depends(get_db), customer: Customer = Depends(get_current_customer)):
    return [ReviewOut(
        review_id=review.review_id,
        rating=review.rating,
        review_date=review.review_date,
        content=review.content,
        customer_name=review.customer.username if review.customer else customer.username,
        product_id=review.product_id,
        product_name=review.product.name if review.product else None,
    ) for review in profile_service.list_reviews_by_customer(db, customer)]


@router.delete("/reviews/{review_id}")
def delete_review(review_id: int, db: Session = Depends(get_db), customer: Customer = Depends(get_current_customer)):
    profile_service.delete_review(db, customer, review_id)
    return {"status": "deleted"}
