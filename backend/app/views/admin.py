from __future__ import annotations

from datetime import date
from typing import List, Optional

from pydantic import BaseModel

from .base import ORMModel


class AdminProduct(ORMModel):
    product_id: int
    name: str
    price: float
    stock_quantity: int
    product_type: Optional[str] = None
    publisher: Optional[str]
    manufacturer: Optional[str]
    tax_id_number: Optional[str] = None
    non_book_type: Optional[str] = None
    non_book_brand: Optional[str] = None
    non_book_material: Optional[str] = None
    categories: List[str]
    authors: List[str]
    stock_status: Optional[str] = None
    sold: Optional[int] = None


class AdminOrderItem(ORMModel):
    product_id: int
    name: str
    quantity: int
    price: float


class AdminOrderSummary(ORMModel):
    order_id: int
    order_status: str
    order_date: date
    customer_name: str
    customer_email: Optional[str] = None
    customer_address: Optional[str] = None
    total: float
    payment_status: Optional[str] = None
    payment_provider: Optional[str] = None
    payment_reference: Optional[str] = None
    payment_bank: Optional[str] = None
    shipping_address: Optional[str] = None
    shipping_method: Optional[str] = None
    items: List[AdminOrderItem]
    item_count: int = 0
    items_total: float = 0.0


class UpsertProductRequest(BaseModel):
    name: str
    description: Optional[str] = None
    price: float
    stock_quantity: int
    tax_id_number: Optional[str] = None
    product_type: str = "book"  # book | non_book
    publisher_id: Optional[int] = None
    isbn: Optional[str] = None
    publication_date: Optional[str] = None
    edition: Optional[str] = None
    author_ids: List[int] = []
    categories: List[str] = []
    is_hardcopy: bool = False
    hardcopy_binding: Optional[str] = None
    hardcopy_size: Optional[str] = None
    hardcopy_print_edition: Optional[str] = None
    has_softcopy: bool = False
    softcopy_license_key: Optional[str] = None
    softcopy_file_format: Optional[str] = None
    non_book_type: Optional[str] = None
    non_book_material: Optional[str] = None
    non_book_brand: Optional[str] = None
