"""Voucher management service."""
from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.voucher import VoucherCreateRequest, VoucherResponse, VoucherUpdateRequest


@dataclass
class VoucherQueryParams:
    search: Optional[str] = None
    status_filter: Optional[str] = "all"  # all, active, expired
    sort_by: Optional[str] = "none"  # none, voucherId, code, discountPercentage, expirationDate
    sort_dir: Optional[str] = "asc"


# =============================================================================
# STORED PROCEDURE CALLS
# =============================================================================

def _call_sp_list_vouchers(db: Session) -> List[dict]:
    """Call sp_list_vouchers stored procedure."""
    return fetch_all(db, "CALL sp_list_vouchers()")


def _call_sp_query_vouchers(
    db: Session,
    search: Optional[str],
    status_filter: Optional[str],
    sort_by: Optional[str],
    sort_dir: Optional[str]
) -> List[dict]:
    """Call sp_query_vouchers stored procedure."""
    return fetch_all(
        db,
        "CALL sp_query_vouchers(:search, :status_filter, :sort_by, :sort_dir)",
        {
            "search": search,
            "status_filter": status_filter,
            "sort_by": sort_by,
            "sort_dir": sort_dir
        }
    )


def _call_sp_create_voucher(
    db: Session,
    code: str,
    expiration_date,
    discount_percentage: float,
    date_issued
) -> dict:
    """Call sp_create_voucher stored procedure."""
    execute(db, "SET @new_voucher_id = 0")
    rows = fetch_all(
        db,
        "CALL sp_create_voucher(:code, :expiration_date, :discount_percentage, :date_issued, @new_voucher_id)",
        {
            "code": code,
            "expiration_date": expiration_date,
            "discount_percentage": discount_percentage,
            "date_issued": date_issued
        }
    )
    return rows[0] if rows else None


def _call_sp_update_voucher(
    db: Session,
    voucher_id: int,
    code: Optional[str],
    expiration_date,
    discount_percentage: Optional[float],
    date_issued
) -> dict:
    """Call sp_update_voucher stored procedure."""
    rows = fetch_all(
        db,
        "CALL sp_update_voucher(:voucher_id, :code, :expiration_date, :discount_percentage, :date_issued)",
        {
            "voucher_id": voucher_id,
            "code": code,
            "expiration_date": expiration_date,
            "discount_percentage": discount_percentage,
            "date_issued": date_issued
        }
    )
    return rows[0] if rows else None


def _call_sp_delete_voucher(db: Session, voucher_id: int, force: bool) -> None:
    """Call sp_delete_voucher stored procedure."""
    execute(
        db,
        "CALL sp_delete_voucher(:voucher_id, :force)",
        {"voucher_id": voucher_id, "force": force}
    )


def _call_sp_assign_voucher(db: Session, voucher_id: int, customer_id: int, quantity: int) -> dict:
    """Call sp_assign_voucher_to_customer stored procedure."""
    rows = fetch_all(
        db,
        "CALL sp_assign_voucher_to_customer(:voucher_id, :customer_id, :quantity)",
        {"voucher_id": voucher_id, "customer_id": customer_id, "quantity": quantity}
    )
    return rows[0] if rows else None


def _call_sp_unassign_voucher(db: Session, voucher_id: int, customer_id: int) -> None:
    """Call sp_unassign_voucher_from_customer stored procedure."""
    execute(
        db,
        "CALL sp_unassign_voucher_from_customer(:voucher_id, :customer_id)",
        {"voucher_id": voucher_id, "customer_id": customer_id}
    )


# =============================================================================
# PUBLIC FUNCTIONS
# =============================================================================

def query_vouchers(db: Session, params: VoucherQueryParams) -> List[dict]:
    """Query vouchers with filtering, searching, and sorting using stored procedure."""
    rows = _call_sp_query_vouchers(
        db,
        search=params.search,
        status_filter=params.status_filter,
        sort_by=params.sort_by,
        sort_dir=params.sort_dir
    )
    return [
        {
            "voucherId": row["voucher_id"],
            "code": row["code"],
            "expirationDate": str(row["expiration_date"]) if row["expiration_date"] else None,
            "discountPercentage": float(row["discount_percentage"] or 0),
            "dateIssued": str(row["date_issued"]) if row["date_issued"] else None,
            "status": row["status"],
        }
        for row in rows
    ]


def list_vouchers(db: Session) -> List[VoucherResponse]:
    """List all vouchers using stored procedure."""
    rows = _call_sp_list_vouchers(db)
    return [
        VoucherResponse(
            voucher_id=row["voucher_id"],
            code=row["code"],
            expiration_date=row["expiration_date"],
            discount_percentage=float(row["discount_percentage"] or 0),
            date_issued=row["date_issued"],
        )
        for row in rows
    ]


def create_voucher(db: Session, payload: VoucherCreateRequest) -> VoucherResponse:
    """Create a new voucher using stored procedure."""
    try:
        row = _call_sp_create_voucher(
            db,
            code=payload.code,
            expiration_date=payload.expiration_date,
            discount_percentage=payload.discount_percentage,
            date_issued=payload.date_issued
        )
        if not row:
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to create voucher")
        return VoucherResponse(
            voucher_id=row["voucher_id"],
            code=row["code"],
            expiration_date=row["expiration_date"],
            discount_percentage=float(row["discount_percentage"] or 0),
            date_issued=row["date_issued"],
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


def update_voucher(db: Session, voucher_id: int, payload: VoucherUpdateRequest) -> VoucherResponse:
    """Update a voucher using stored procedure."""
    try:
        row = _call_sp_update_voucher(
            db,
            voucher_id=voucher_id,
            code=payload.code,
            expiration_date=payload.expiration_date,
            discount_percentage=payload.discount_percentage,
            date_issued=payload.date_issued
        )
        if not row:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher not found")
        return VoucherResponse(
            voucher_id=row["voucher_id"],
            code=row["code"],
            expiration_date=row["expiration_date"],
            discount_percentage=float(row["discount_percentage"] or 0),
            date_issued=row["date_issued"],
        )
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "not found" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher not found")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


def delete_voucher(db: Session, voucher_id: int, force: bool = False) -> None:
    """Delete a voucher using stored procedure."""
    try:
        _call_sp_delete_voucher(db, voucher_id, force)
    except Exception as e:
        error_msg = str(e)
        if "not found" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher not found")
        elif "used in orders" in error_msg.lower() or "force=true" in error_msg.lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Voucher is used in orders. Use force=true to delete."
            )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


def list_vouchers_for_customer(db: Session, customer_id: int) -> List[VoucherResponse]:
    """Get vouchers available to a specific customer (assigned via customer_voucher table with quantity > 0 and not expired)."""
    rows = fetch_all(
        db,
        """
        SELECT v.voucher_id, v.code, v.expiration_date, v.discount_percentage, v.date_issued, cv.quantity
        FROM voucher v
        JOIN customer_voucher cv ON v.voucher_id = cv.voucher_id
        WHERE cv.customer_id = :customer_id 
          AND cv.quantity > 0
          AND v.expiration_date >= CURDATE()
        ORDER BY v.voucher_id DESC
        """,
        {"customer_id": customer_id},
    )
    return [
        VoucherResponse(
            voucher_id=row["voucher_id"],
            code=row["code"],
            expiration_date=row["expiration_date"],
            discount_percentage=float(row["discount_percentage"] or 0),
            date_issued=row["date_issued"],
        )
        for row in rows
    ]


def get_voucher_assignments(db: Session, voucher_id: int) -> List[dict]:
    """Get all customers assigned to a voucher."""
    rows = fetch_all(
        db,
        """
        SELECT cv.customer_id, c.full_name, c.email, cv.quantity
        FROM customer_voucher cv
        JOIN customer c ON cv.customer_id = c.customer_id
        WHERE cv.voucher_id = :voucher_id
        ORDER BY c.full_name
        """,
        {"voucher_id": voucher_id},
    )
    return [
        {
            "customerId": row["customer_id"],
            "fullName": row["full_name"],
            "email": row["email"],
            "quantity": row["quantity"],
        }
        for row in rows
    ]


def assign_voucher_to_customer(db: Session, voucher_id: int, customer_id: int, quantity: int = 1) -> dict:
    """Assign a voucher to a customer using stored procedure."""
    try:
        row = _call_sp_assign_voucher(db, voucher_id, customer_id, quantity)
        if not row:
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to assign voucher")
        return {
            "customerId": row["customer_id"],
            "fullName": row["full_name"],
            "email": row["email"],
            "quantity": row["quantity"],
        }
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "Voucher not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher not found")
        elif "Customer not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


def unassign_voucher_from_customer(db: Session, voucher_id: int, customer_id: int) -> None:
    """Remove a voucher assignment from a customer using stored procedure."""
    try:
        _call_sp_unassign_voucher(db, voucher_id, customer_id)
    except Exception as e:
        error_msg = str(e)
        if "Assignment not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
