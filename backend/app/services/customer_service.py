"""Customer management service."""
from __future__ import annotations

from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.customer_admin import AdminCustomerResponse


def list_customers(db: Session) -> List[AdminCustomerResponse]:
    rows = fetch_all(
        db,
        """
        SELECT
            c.customer_id,
            c.full_name,
            c.email,
            c.default_address,
            (
                SELECT GROUP_CONCAT(cp.phone_number SEPARATOR ', ')
                FROM customer_phone cp
                WHERE cp.customer_id = c.customer_id
            ) AS phone,
            (
                SELECT COUNT(*)
                FROM customer_order co
                WHERE co.customer_id = c.customer_id
            ) AS order_count,
            (
                SELECT COALESCE(SUM(func_calculate_order_total(co2.order_id)), 0)
                FROM customer_order co2
                JOIN payment p ON p.order_id = co2.order_id
                WHERE co2.customer_id = c.customer_id AND p.status = 'Completed'
            ) AS total_spent
        FROM customer c
        ORDER BY c.customer_id
        """,
    )
    return [
        AdminCustomerResponse(
            customer_id=row["customer_id"],
            full_name=row["full_name"],
            email=row["email"],
            phone=row["phone"],
            address=row["default_address"],
            order_count=row["order_count"],
            total_spent=float(row["total_spent"] or 0),
        )
        for row in rows
    ]


def delete_customer(db: Session, customer_id: int) -> None:
    exists = fetch_one(db, "SELECT customer_id FROM customer WHERE customer_id = :customer_id", {"customer_id": customer_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    
    # Delete related records first (cascade manually)
    execute(db, "DELETE FROM review WHERE customer_id = :customer_id", {"customer_id": customer_id})
    execute(db, "DELETE FROM order_detail WHERE order_id IN (SELECT order_id FROM customer_order WHERE customer_id = :customer_id)", {"customer_id": customer_id})
    execute(db, "DELETE FROM customer_order WHERE customer_id = :customer_id", {"customer_id": customer_id})
    execute(db, "DELETE FROM cart WHERE customer_id = :customer_id", {"customer_id": customer_id})
    execute(db, "DELETE FROM customer WHERE customer_id = :customer_id", {"customer_id": customer_id})
    db.commit()
