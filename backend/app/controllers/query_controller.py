"""
Query Controller - API endpoints for filtering, sorting, searching.
Business logic is distributed across service modules:
  - admin_product_service: query_books, query_non_books
  - admin_order_service: query_orders, calculate_order_totals
  - catalog_service: query_authors, query_publishers, query_manufacturers, etc.
Frontend calls these endpoints and ONLY displays the results.
"""
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..controllers.deps import get_db
from ..views.admin import (
    OrderCalculationRequest,
    OrderCalculationResponse,
    OrderQueryParams,
    ProductQueryParams,
)
from ..views.catalog import (
    AuthorQueryParams,
    HardcopyQueryParams,
    ManufacturerQueryParams,
    PublisherQueryParams,
    SoftcopyQueryParams,
)
from ..services.admin_product_service import (
    query_books,
    query_non_books,
)
from ..services.admin_order_service import (
    calculate_order_totals,
    query_orders,
)
from ..services.catalog_service import (
    query_authors,
    query_hardcopies,
    query_manufacturers,
    query_publishers,
    query_softcopies,
)

router = APIRouter(prefix="/query", tags=["Query"])


# =============================================================================
# PRODUCT QUERIES
# =============================================================================

@router.get("/books")
def get_filtered_books(
    search: Optional[str] = Query(None, description="Search by product name"),
    category: Optional[str] = Query(None, description="Filter by category"),
    stock_filter: Optional[str] = Query("all", description="Stock filter: all, in, low, out"),
    sort_by: Optional[str] = Query("name", description="Sort by: name, price, stock, sold"),
    sort_dir: Optional[str] = Query("asc", description="Sort direction: asc, desc"),
    db: Session = Depends(get_db),
):
    """
    Get books with filtering, searching, and sorting.
    ALL logic is handled in backend - frontend just displays results.
    """
    params = ProductQueryParams(
        search=search,
        category=category,
        stock_filter=stock_filter,
        sort_by=sort_by,
        sort_dir=sort_dir,
    )
    return query_books(db, params)


@router.get("/non-books")
def get_filtered_non_books(
    search: Optional[str] = Query(None, description="Search by product name"),
    category: Optional[str] = Query(None, description="Filter by category"),
    stock_filter: Optional[str] = Query("all", description="Stock filter: all, in, low, out"),
    sort_by: Optional[str] = Query("name", description="Sort by: name, price, stock, sold"),
    sort_dir: Optional[str] = Query("asc", description="Sort direction: asc, desc"),
    db: Session = Depends(get_db),
):
    """
    Get non-books with filtering, searching, and sorting.
    ALL logic is handled in backend - frontend just displays results.
    """
    params = ProductQueryParams(
        search=search,
        category=category,
        stock_filter=stock_filter,
        sort_by=sort_by,
        sort_dir=sort_dir,
    )
    return query_non_books(db, params)


# =============================================================================
# ENTITY QUERIES
# =============================================================================

@router.get("/authors")
def get_filtered_authors(
    search: Optional[str] = Query(None),
    sort_by: Optional[str] = Query("none"),
    sort_dir: Optional[str] = Query("asc"),
    db: Session = Depends(get_db),
):
    """Get authors with filtering and sorting - ALL in backend"""
    params = AuthorQueryParams(search=search, sort_by=sort_by, sort_dir=sort_dir)
    return query_authors(db, params)


@router.get("/publishers")
def get_filtered_publishers(
    search: Optional[str] = Query(None),
    sort_by: Optional[str] = Query("none"),
    sort_dir: Optional[str] = Query("asc"),
    db: Session = Depends(get_db),
):
    """Get publishers with filtering and sorting - ALL in backend"""
    params = PublisherQueryParams(search=search, sort_by=sort_by, sort_dir=sort_dir)
    return query_publishers(db, params)


@router.get("/manufacturers")
def get_filtered_manufacturers(
    search: Optional[str] = Query(None),
    sort_by: Optional[str] = Query("none"),
    sort_dir: Optional[str] = Query("asc"),
    db: Session = Depends(get_db),
):
    """Get manufacturers with filtering and sorting - ALL in backend"""
    params = ManufacturerQueryParams(search=search, sort_by=sort_by, sort_dir=sort_dir)
    return query_manufacturers(db, params)


@router.get("/hardcopies")
def get_filtered_hardcopies(
    search: Optional[str] = Query(None),
    sort_by: Optional[str] = Query("none"),
    sort_dir: Optional[str] = Query("asc"),
    db: Session = Depends(get_db),
):
    """Get hardcopies with filtering and sorting - ALL in backend"""
    params = HardcopyQueryParams(search=search, sort_by=sort_by, sort_dir=sort_dir)
    return query_hardcopies(db, params)


@router.get("/softcopies")
def get_filtered_softcopies(
    search: Optional[str] = Query(None),
    sort_by: Optional[str] = Query("none"),
    sort_dir: Optional[str] = Query("asc"),
    db: Session = Depends(get_db),
):
    """Get softcopies with filtering and sorting - ALL in backend"""
    params = SoftcopyQueryParams(search=search, sort_by=sort_by, sort_dir=sort_dir)
    return query_softcopies(db, params)


# =============================================================================
# ORDER QUERIES
# =============================================================================

@router.get("/orders")
def get_filtered_orders(
    search: Optional[str] = Query(None),
    status_filter: Optional[str] = Query("all"),
    sort_by: Optional[str] = Query("none"),
    sort_dir: Optional[str] = Query("desc"),
    db: Session = Depends(get_db),
):
    """Get orders with filtering and sorting - ALL in backend"""
    params = OrderQueryParams(
        search=search,
        status_filter=status_filter,
        sort_by=sort_by,
        sort_dir=sort_dir,
    )
    return query_orders(db, params)


# =============================================================================
# CALCULATIONS
# =============================================================================

@router.post("/calculate-order", response_model=OrderCalculationResponse)
def calculate_order(
    request: OrderCalculationRequest,
    db: Session = Depends(get_db),
):
    """
    Calculate order totals including subtotal, discount, and final total.
    ALL calculation logic is in backend - frontend just displays formatted results.
    """
    return calculate_order_totals(db, request)
