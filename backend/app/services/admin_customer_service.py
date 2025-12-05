"""Customer management service."""
from __future__ import annotations

from datetime import date
from typing import List, Optional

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


# =============================================================================
# STORED PROCEDURE INTEGRATIONS
# =============================================================================

def get_young_customers(db: Session, max_age: int) -> List[dict]:
    """
    Get customers younger than specified age.
    Uses stored procedure: sp_get_young_customers
    """
    if max_age < 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Age cannot be negative")
    
    rows = fetch_all(db, "CALL sp_get_young_customers(:max_age)", {"max_age": max_age})
    return [
        {
            "customerId": row["customer_id"],
            "fullName": row["full_name"],
            "email": row["email"],
            "currentAge": row["current_age"],
        }
        for row in rows
    ]


def get_customer_segmentation(
    db: Session,
    start_date: date,
    end_date: date,
    min_total: float = 0,
    min_orders: int = 1
) -> List[dict]:
    """
    Get customer segmentation (Gold/Silver/Bronze) based on spending.
    Uses stored procedure: sp_manager_customer_segmentation
    """
    rows = fetch_all(
        db,
        "CALL sp_manager_customer_segmentation(:start_date, :end_date, :min_total, :min_orders)",
        {
            "start_date": start_date,
            "end_date": end_date,
            "min_total": min_total,
            "min_orders": min_orders,
        },
    )
    return [
        {
            "customerId": row["customer_id"],
            "fullName": row["full_name"],
            "email": row["email"],
            "orderCount": row["order_count"],
            "totalSpent": float(row["total_spent"] or 0),
            "segment": row["segment"],
        }
        for row in rows
    ]
