from __future__ import annotations

from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from .base import ORMModel


class CategorySummary(ORMModel):
    name: str
    product_count: int = Field(default=0)


class BookSummary(ORMModel):
    product_id: int
    title: str
    price: float
    rating: float
    review_count: int
    stock_quantity: int
    publisher: Optional[str]
    manufacturer: Optional[str]
    categories: List[str]
    authors: List[str]


class BookListResponse(BaseModel):
    items: List[BookSummary]
    total: int
    page: int
    page_size: int


class BookDetail(ORMModel):
    product_id: int
    name: str
    description: Optional[str]
    price: float
    stock_quantity: int
    product_type: Optional[str] = None
    isbn: Optional[str]
    publication_date: Optional[date]
    edition: Optional[str]
    publisher: Optional[str]
    manufacturer: Optional[str]
    non_book_type: Optional[str] = None
    non_book_material: Optional[str] = None
    non_book_brand: Optional[str] = None
    categories: List[str]
    authors: List[str]
    average_rating: float
    review_count: int


class ReviewOut(ORMModel):
    review_id: int
    rating: int
    review_date: date
    content: Optional[str]
    customer_name: str
    product_id: int
    order_id: int
    product_name: Optional[str]


class ReviewCreate(BaseModel):
    rating: int
    content: Optional[str]


class CatalogFilters(ORMModel):
    categories: List[str]
    publishers: List[str]
    min_price: float
    max_price: float
