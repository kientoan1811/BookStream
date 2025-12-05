from __future__ import annotations

from datetime import date
from typing import List, Optional

from pydantic import BaseModel, Field

from .base import ORMModel


class AdminProduct(ORMModel):
    product_id: int
    name: str = Field(..., max_length=255)
    price: float
    stock_quantity: int
    product_type: Optional[str] = None
    publisher: Optional[str] = Field(default=None, max_length=150)
    manufacturer: Optional[str] = Field(default=None, max_length=150)
    tax_id_number: Optional[str] = Field(default=None, max_length=20)
    non_book_type: Optional[str] = Field(default=None, max_length=100)
    non_book_brand: Optional[str] = Field(default=None, max_length=100)
    non_book_material: Optional[str] = Field(default=None, max_length=100)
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
    payment_method: Optional[str] = None  # "Online Payment" or "In-person"
    payment_provider: Optional[str] = None  # Momo, VNPay, etc.
    payment_reference: Optional[str] = None
    payment_bank: Optional[str] = None
    shipping_address: Optional[str] = None
    shipping_method: Optional[str] = None
    voucher_code: Optional[str] = None
    voucher_discount: Optional[float] = None  # discount percentage
    items: List[AdminOrderItem]
    item_count: int = 0
    items_total: float = 0.0


class UpsertProductRequest(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = None
    price: float = Field(..., ge=0)
    stock_quantity: int = Field(..., ge=0)
    tax_id_number: Optional[str] = Field(default=None, max_length=20)
    product_type: str = "book"  # book | non_book
    publisher_id: Optional[int] = None
    isbn: Optional[str] = Field(default=None, max_length=20)
    publication_date: Optional[str] = None
    edition: Optional[str] = Field(default=None, max_length=50)
    author_ids: List[int] = []
    categories: List[str] = Field(default=[], max_length=20)  # max 20 categories
    is_hardcopy: bool = False
    hardcopy_binding: Optional[str] = Field(default=None, max_length=50)
    hardcopy_size: Optional[str] = Field(default=None, max_length=50)
    hardcopy_print_edition: Optional[str] = Field(default=None, max_length=100)
    has_softcopy: bool = False
    softcopy_license_key: Optional[str] = Field(default=None, max_length=100)
    softcopy_file_format: Optional[str] = Field(default=None, max_length=50)
    non_book_type: Optional[str] = Field(default=None, max_length=100)
    non_book_material: Optional[str] = Field(default=None, max_length=100)
    non_book_brand: Optional[str] = Field(default=None, max_length=100)


# =============================================================================
# QUERY PARAMETERS - for filtering/sorting endpoints
# =============================================================================

class ProductQueryParams(BaseModel):
    """Parameters for querying products (books/non-books)"""
    search: Optional[str] = None
    category: Optional[str] = None
    stock_filter: Optional[str] = None  # 'all', 'in', 'low', 'out'
    sort_by: Optional[str] = 'name'  # 'name', 'price', 'stock', 'sold'
    sort_dir: Optional[str] = 'asc'  # 'asc', 'desc'


class OrderQueryParams(BaseModel):
    """Parameters for querying orders"""
    search: Optional[str] = None
    status_filter: Optional[str] = 'all'  # 'all', 'Pending', 'Processing', 'Completed', 'Cancelled'
    sort_by: Optional[str] = 'none'  # 'none', 'orderId', 'orderDate', 'total', 'customerName'
    sort_dir: Optional[str] = 'desc'


class OrderCalculationRequest(BaseModel):
    """Request to calculate order totals"""
    items: List[dict]  # [{ productId: int, quantity: int }]
    voucher_id: Optional[int] = None


class OrderCalculationResponse(BaseModel):
    """Response with calculated order totals"""
    subtotal: float
    subtotal_formatted: str
    discount_amount: float
    discount_amount_formatted: str
    discount_percentage: float
    total: float
    total_formatted: str
    item_count: int
    unit_count: int
    voucher_code: Optional[str] = None
