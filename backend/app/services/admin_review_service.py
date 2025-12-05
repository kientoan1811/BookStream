"""Review management service."""
from __future__ import annotations

from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.review import ReviewModerationResponse


# =============================================================================
# STORED PROCEDURE CALLS
# =============================================================================

def _call_sp_list_reviews(db: Session) -> List[dict]:
    """Call sp_list_reviews stored procedure."""
    return fetch_all(db, "CALL sp_list_reviews()")


def _call_sp_delete_review(db: Session, review_id: int) -> None:
    """Call sp_delete_review stored procedure."""
    execute(db, "CALL sp_delete_review(:review_id)", {"review_id": review_id})


# =============================================================================
# PUBLIC FUNCTIONS
# =============================================================================

def list_reviews(db: Session) -> List[ReviewModerationResponse]:
    """List all reviews using stored procedure."""
    rows = _call_sp_list_reviews(db)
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
    """Delete a review using stored procedure."""
    try:
        _call_sp_delete_review(db, review_id)
    except Exception as e:
        error_msg = str(e)
        if "Review not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
        elif "Invalid review_id" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid review_id")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
