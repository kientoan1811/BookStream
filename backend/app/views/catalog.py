from __future__ import annotations

from datetime import date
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


class CatalogFilters(ORMModel):
    categories: List[str]
    publishers: List[str]
    min_price: float
    max_price: float


class PublisherItem(ORMModel):
    publisher_id: int
    name: str
    address: Optional[str]
    website: Optional[str]
    specialization: Optional[str]


class AuthorItem(ORMModel):
    author_id: int
    full_name: str
    biography: Optional[str]
    genre: Optional[str]


class ManufacturerItem(ORMModel):
    tax_id_number: str
    company_name: str
    address: str
    website: Optional[str]
    phone_no: str


# Create request models
class CreateAuthorRequest(BaseModel):
    full_name: str
    biography: Optional[str] = None
    genre: Optional[str] = None


class CreatePublisherRequest(BaseModel):
    name: str
    address: str
    website: Optional[str] = None
    specialization: Optional[str] = None


class CreateManufacturerRequest(BaseModel):
    tax_id_number: str
    company_name: str
    address: str
    website: Optional[str] = None
    phone_no: str


class CreateCategoryRequest(BaseModel):
    name: str


# Hardcopy and Softcopy items
class HardcopyItem(ORMModel):
    product_id: int
    product_name: str
    print_edition: Optional[str]
    size: Optional[str]
    binding_type: Optional[str]


class SoftcopyItem(ORMModel):
    product_id: int
    product_name: str
    file_format: str
    license_key: Optional[str]


# Update request models
class UpdateAuthorRequest(BaseModel):
    full_name: Optional[str] = None
    biography: Optional[str] = None
    genre: Optional[str] = None


class UpdatePublisherRequest(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    website: Optional[str] = None
    specialization: Optional[str] = None


class UpdateManufacturerRequest(BaseModel):
    company_name: Optional[str] = None
    address: Optional[str] = None
    website: Optional[str] = None
    phone_no: Optional[str] = None


class UpdateHardcopyRequest(BaseModel):
    print_edition: Optional[str] = None
    size: Optional[str] = None
    binding_type: Optional[str] = None


class UpdateSoftcopyRequest(BaseModel):
    file_format: Optional[str] = None
    license_key: Optional[str] = None


# =============================================================================
# QUERY PARAMETERS - for filtering/sorting endpoints
# =============================================================================

class AuthorQueryParams(BaseModel):
    """Parameters for querying authors"""
    search: Optional[str] = None
    sort_by: Optional[str] = 'none'  # 'none', 'authorId', 'fullName', 'genre'
    sort_dir: Optional[str] = 'asc'


class PublisherQueryParams(BaseModel):
    """Parameters for querying publishers"""
    search: Optional[str] = None
    sort_by: Optional[str] = 'none'  # 'none', 'publisherId', 'name', 'specialization'
    sort_dir: Optional[str] = 'asc'


class ManufacturerQueryParams(BaseModel):
    """Parameters for querying manufacturers"""
    search: Optional[str] = None
    sort_by: Optional[str] = 'none'  # 'none', 'taxIdNumber', 'companyName'
    sort_dir: Optional[str] = 'asc'


class HardcopyQueryParams(BaseModel):
    """Parameters for querying hardcopies"""
    search: Optional[str] = None
    sort_by: Optional[str] = 'none'  # 'none', 'productId', 'productName', 'printEdition', 'bindingType'
    sort_dir: Optional[str] = 'asc'


class SoftcopyQueryParams(BaseModel):
    """Parameters for querying softcopies"""
    search: Optional[str] = None
    sort_by: Optional[str] = 'none'  # 'none', 'productId', 'productName', 'fileFormat'
    sort_dir: Optional[str] = 'asc'
