"""Customer management service."""
from __future__ import annotations

from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all
from ..views.customer_admin import AdminCustomerResponse


# =============================================================================
# STORED PROCEDURE CALLS
# =============================================================================

def _call_sp_list_customers(db: Session) -> List[dict]:
    """Call sp_list_customers stored procedure."""
    return fetch_all(db, "CALL sp_list_customers()")


def _call_sp_delete_customer(db: Session, customer_id: int) -> None:
    """Call sp_delete_customer stored procedure."""
    execute(db, "CALL sp_delete_customer(:customer_id)", {"customer_id": customer_id})


# =============================================================================
# PUBLIC FUNCTIONS
# =============================================================================

def list_customers(db: Session) -> List[AdminCustomerResponse]:
    """List all customers using stored procedure."""
    rows = _call_sp_list_customers(db)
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
    """Delete customer using stored procedure."""
    try:
        _call_sp_delete_customer(db, customer_id)
    except Exception as e:
        error_msg = str(e)
        if "Customer not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
        elif "Invalid customer_id" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid customer_id")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
