from __future__ import annotations

from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from ..models.entities import Customer, CustomerPhone, CustomerOrder, Review
from ..schemas.cart import OrderSummary
from ..schemas.profile import CustomerProfile, UpdateProfileRequest
from .cart_service import get_order


def get_profile(db: Session, customer: Customer) -> CustomerProfile:
    phones = [phone.phone_number for phone in customer.phones]
    return CustomerProfile(
        customer_id=customer.customer_id,
        username=customer.username,
        address=customer.address,
        birthdate=customer.birthdate,
        loyalty_points=customer.loyalty_points,
        phones=phones,
    )


def update_profile(db: Session, customer: Customer, payload: UpdateProfileRequest) -> CustomerProfile:
    customer.address = payload.address
    customer.birthdate = payload.birthdate
    db.query(CustomerPhone).filter(CustomerPhone.customer_id == customer.customer_id).delete()
    for phone in payload.phones:
        db.add(CustomerPhone(customer_id=customer.customer_id, phone_number=phone))
    db.commit()
    db.refresh(customer)
    return get_profile(db, customer)


def list_orders(db: Session, customer: Customer) -> List[OrderSummary]:
    orders = (
        db.query(CustomerOrder)
        .filter(CustomerOrder.customer_id == customer.customer_id, CustomerOrder.order_status != "Cart")
        .order_by(CustomerOrder.order_date.desc())
    )
    return [get_order(db, order.order_id, customer) for order in orders]


def list_reviews_by_customer(db: Session, customer: Customer):
    reviews = (
        db.query(Review)
        .options(joinedload(Review.product))
        .filter(Review.customer_id == customer.customer_id)
        .order_by(Review.review_date.desc())
        .all()
    )
    return reviews


def delete_review(db: Session, customer: Customer, review_id: int) -> None:
    review = (
        db.query(Review)
        .filter(Review.review_id == review_id, Review.customer_id == customer.customer_id)
        .first()
    )
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    db.delete(review)
    db.commit()
