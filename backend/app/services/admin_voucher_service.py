"""Voucher management service."""
from __future__ import annotations

from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.voucher import VoucherCreateRequest, VoucherResponse, VoucherUpdateRequest


def list_vouchers(db: Session) -> List[VoucherResponse]:
    rows = fetch_all(
        db,
        """
        SELECT voucher_id, code, expiration_date, discount_percentage, date_issued
        FROM voucher
        ORDER BY voucher_id DESC
        """,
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


def create_voucher(db: Session, payload: VoucherCreateRequest) -> VoucherResponse:
    result = execute(
        db,
        """
        INSERT INTO voucher (code, expiration_date, discount_percentage, date_issued)
        VALUES (:code, :expiration_date, :discount_percentage, :date_issued)
        """,
        {
            "code": payload.code,
            "expiration_date": payload.expiration_date,
            "discount_percentage": payload.discount_percentage,
            "date_issued": payload.date_issued,
        },
    )
    db.commit()
    voucher_id = int(result.lastrowid)
    row = fetch_one(
        db,
        "SELECT voucher_id, code, expiration_date, discount_percentage, date_issued FROM voucher WHERE voucher_id = :voucher_id",
        {"voucher_id": voucher_id},
    )
    return VoucherResponse(
        voucher_id=voucher_id,
        code=row["code"] if row else payload.code,
        expiration_date=row["expiration_date"] if row else payload.expiration_date,
        discount_percentage=float(row["discount_percentage"] or payload.discount_percentage),
        date_issued=row["date_issued"] if row else payload.date_issued,
    )


def update_voucher(db: Session, voucher_id: int, payload: VoucherUpdateRequest) -> VoucherResponse:
    exists = fetch_one(db, "SELECT voucher_id FROM voucher WHERE voucher_id = :voucher_id", {"voucher_id": voucher_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher not found")
    execute(
        db,
        """
        UPDATE voucher
        SET code = COALESCE(:code, code),
            expiration_date = COALESCE(:expiration_date, expiration_date),
            discount_percentage = COALESCE(:discount_percentage, discount_percentage),
            date_issued = COALESCE(:date_issued, date_issued)
        WHERE voucher_id = :voucher_id
        """,
        {
            "code": payload.code,
            "expiration_date": payload.expiration_date,
            "discount_percentage": payload.discount_percentage,
            "date_issued": payload.date_issued,
            "voucher_id": voucher_id,
        },
    )
    db.commit()
    row = fetch_one(
        db,
        "SELECT voucher_id, code, expiration_date, discount_percentage, date_issued FROM voucher WHERE voucher_id = :voucher_id",
        {"voucher_id": voucher_id},
    )
    return VoucherResponse(
        voucher_id=voucher_id,
        code=row["code"],
        expiration_date=row["expiration_date"],
        discount_percentage=float(row["discount_percentage"] or 0),
        date_issued=row["date_issued"],
    )


def delete_voucher(db: Session, voucher_id: int) -> None:
    exists = fetch_one(db, "SELECT voucher_id FROM voucher WHERE voucher_id = :voucher_id", {"voucher_id": voucher_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher not found")
    execute(db, "DELETE FROM customer_voucher WHERE voucher_id = :voucher_id", {"voucher_id": voucher_id})
    execute(db, "DELETE FROM voucher WHERE voucher_id = :voucher_id", {"voucher_id": voucher_id})
    db.commit()


def list_vouchers_for_customer(db: Session, customer_id: int) -> List[VoucherResponse]:
    """Get vouchers available to a specific customer (assigned via customer_voucher table with quantity > 0)."""
    rows = fetch_all(
        db,
        """
        SELECT v.voucher_id, v.code, v.expiration_date, v.discount_percentage, v.date_issued, cv.quantity
        FROM voucher v
        JOIN customer_voucher cv ON v.voucher_id = cv.voucher_id
        WHERE cv.customer_id = :customer_id AND cv.quantity > 0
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
