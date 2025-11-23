from __future__ import annotations

from datetime import date

from pydantic import BaseModel


class ReviewModerationResponse(BaseModel):
    review_id: int
    rating: int
    review_date: date | None = None
    content: str | None = None
    customer_name: str
    book_name: str
    product_id: int
    order_id: int

    class Config:
        from_attributes = True
