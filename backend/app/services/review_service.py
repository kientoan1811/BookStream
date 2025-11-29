"""Review management service."""
from __future__ import annotations

from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.review import ReviewModerationResponse


def list_reviews(db: Session) -> List[ReviewModerationResponse]:
    rows = fetch_all(
        db,
        """
        SELECT
            r.review_id,
            r.rating,
            r.review_date,
            r.content,
            c.full_name AS customer_name,
            p.name AS book_name,
            r.product_id,
            r.order_id
        FROM review r
        JOIN customer c ON c.customer_id = r.customer_id
        JOIN product p ON p.product_id = r.product_id
        ORDER BY r.review_date DESC
        """,
    )
    return [
        ReviewModerationResponse(
            review_id=row["review_id"],
            rating=row["rating"],
            review_date=row["review_date"],
            content=row["content"],
            customer_name=row["customer_name"],
            book_name=row["book_name"],
            product_id=row["product_id"],
            order_id=row["order_id"],
        )
        for row in rows
    ]


def delete_review(db: Session, review_id: int) -> None:
    exists = fetch_one(db, "SELECT review_id FROM review WHERE review_id = :review_id", {"review_id": review_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    execute(db, "DELETE FROM review WHERE review_id = :review_id", {"review_id": review_id})
    db.commit()
