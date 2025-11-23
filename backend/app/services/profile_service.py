from __future__ import annotations

from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..models.context import CustomerContext
from ..views.cart import OrderSummary
from ..views.catalog import ReviewOut
from ..views.profile import CustomerProfile, UpdateProfileRequest
from .cart_service import get_order


def get_profile(db: Session, customer: CustomerContext) -> CustomerProfile:
    row = fetch_one(
        db,
        """
        SELECT customer_id, full_name, username, email, default_address, birthdate, loyalty_points
        FROM customer
        WHERE customer_id = :customer_id
        """,
        {"customer_id": customer.customer_id},
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    phones = [
        entry["phone_number"]
        for entry in fetch_all(
            db,
            "SELECT phone_number FROM customer_phone WHERE customer_id = :customer_id",
            {"customer_id": customer.customer_id},
        )
    ]
    return CustomerProfile(
        customer_id=row["customer_id"],
        full_name=row["full_name"],
        username=row["username"],
        email=row["email"],
        default_address=row["default_address"],
        birthdate=row["birthdate"],
        loyalty_points=row["loyalty_points"],
        phones=phones,
    )


def update_profile(db: Session, customer: CustomerContext, payload: UpdateProfileRequest) -> CustomerProfile:
    execute(
        db,
        """
        UPDATE customer
        SET full_name = COALESCE(:full_name, full_name),
            email = COALESCE(:email, email),
            default_address = COALESCE(:default_address, default_address),
            birthdate = COALESCE(:birthdate, birthdate)
        WHERE customer_id = :customer_id
        """,
        {
            "full_name": payload.full_name,
            "email": payload.email,
            "default_address": payload.default_address,
            "birthdate": payload.birthdate,
            "customer_id": customer.customer_id,
        },
    )
    execute(db, "DELETE FROM customer_phone WHERE customer_id = :customer_id", {"customer_id": customer.customer_id})
    for phone in payload.phones:
        execute(
            db,
            "INSERT INTO customer_phone (customer_id, phone_number) VALUES (:customer_id, :phone_number)",
            {"customer_id": customer.customer_id, "phone_number": phone},
        )
    db.commit()
    return get_profile(db, customer)


def list_orders(db: Session, customer: CustomerContext) -> List[OrderSummary]:
    order_ids = [
        row["order_id"]
        for row in fetch_all(
            db,
            """
            SELECT order_id
            FROM customer_order
            WHERE customer_id = :customer_id AND order_status != 'Pending'
            ORDER BY order_date DESC
            """,
            {"customer_id": customer.customer_id},
        )
    ]
    return [get_order(db, order_id, customer.customer_id) for order_id in order_ids]


def list_reviews_by_customer(db: Session, customer: CustomerContext):
    rows = fetch_all(
        db,
        """
        SELECT
            r.review_id,
            r.rating,
            r.review_date,
            r.content,
            c.full_name AS customer_name,
            r.product_id,
            p.name AS product_name,
            r.order_id
        FROM review r
        JOIN customer c ON c.customer_id = r.customer_id
        JOIN product p ON p.product_id = r.product_id
        WHERE r.customer_id = :customer_id
        ORDER BY r.review_date DESC
        """,
        {"customer_id": customer.customer_id},
    )
    return [
        ReviewOut(
            review_id=row["review_id"],
            rating=row["rating"],
            review_date=row["review_date"],
            content=row["content"],
            customer_name=row["customer_name"],
            product_id=row["product_id"],
            product_name=row["product_name"],
            order_id=row["order_id"],
        )
        for row in rows
    ]


def delete_review(db: Session, customer_id: int, review_id: int) -> None:
    result = execute(
        db,
        "DELETE FROM review WHERE review_id = :review_id AND customer_id = :customer_id",
        {"review_id": review_id, "customer_id": customer_id},
    )
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    db.commit()
