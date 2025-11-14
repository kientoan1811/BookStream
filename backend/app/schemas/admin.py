from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel

from .base import ORMModel


class AdminProduct(ORMModel):
    product_id: int
    name: str
    price: float
    stock_quantity: int
    publisher: Optional[str]
    manufacturer: Optional[str]
    categories: List[str]
    authors: List[str]


class UpsertProductRequest(BaseModel):
    name: str
    description: Optional[str] = None
    price: float
    stock_quantity: int
    tax_id_number: Optional[str] = None
    product_type: str = "book"  # book | non_book
    publisher_name: Optional[str] = None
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
    softcopy_license: Optional[str] = None
    softcopy_file_format: Optional[str] = None
    non_book_type: Optional[str] = None
    non_book_material: Optional[str] = None
    non_book_brand: Optional[str] = None
