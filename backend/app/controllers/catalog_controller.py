from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .deps import get_current_customer, get_db
from ..models.context import CustomerContext
from ..views.catalog import BookDetail, BookListResponse, BookSummary, CatalogFilters, CategorySummary, ReviewCreate, ReviewOut
from ..services import catalog_service

router = APIRouter(tags=["catalog"])


@router.get("/home")
def home(db: Session = Depends(get_db)):
    featured = catalog_service.featured_books(db)
    best_sellers = catalog_service.best_sellers(db)
    fresh = catalog_service.fresh_press(db)
    categories = catalog_service.list_categories(db)
    non_books = catalog_service.non_book_highlights(db)
    hero = featured[0] if featured else None
    return {
        "hero": hero.model_dump() if hero else None,
        "featuredBooks": [book.model_dump() for book in featured],
        "bestSellers": [book.model_dump() for book in best_sellers],
        "freshPress": [book.model_dump() for book in fresh],
        "topCategories": [category.model_dump() for category in categories[:6]],
        "nonBooks": non_books,
    }


@router.get("/categories", response_model=list[CategorySummary])
def list_categories(db: Session = Depends(get_db)):
    return catalog_service.list_categories(db)


@router.get("/books", response_model=BookListResponse)
def list_books(
    db: Session = Depends(get_db),
    category: list[str] | None = None,
    publisher: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    min_rating: float | None = None,
    search: str | None = None,
    sort: str = "popularity",
    page: int = 1,
    page_size: int = 12,
):
    return catalog_service.list_books(
        db=db,
        categories=category,
        publisher=publisher,
        min_price=min_price,
        max_price=max_price,
        min_rating=min_rating,
        search=search,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/books/{product_id}", response_model=BookDetail)
def book_detail(product_id: int, db: Session = Depends(get_db)):
    try:
        return catalog_service.get_book_detail(db, product_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/non-books/{product_id}", response_model=BookDetail)
def non_book_detail(product_id: int, db: Session = Depends(get_db)):
    try:
        return catalog_service.get_non_book_detail(db, product_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/books/{product_id}/reviews", response_model=list[ReviewOut])
def book_reviews(product_id: int, db: Session = Depends(get_db)):
    return catalog_service.list_reviews(db, product_id)


@router.post("/books/{product_id}/reviews", response_model=ReviewOut)
def add_review(
    product_id: int,
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    customer: CustomerContext = Depends(get_current_customer),
):
    return catalog_service.save_review(db, customer.customer_id, product_id, payload)


@router.get("/books/{product_id}/related", response_model=list[BookSummary])
def related_books(product_id: int, db: Session = Depends(get_db)):
    return catalog_service.get_related_books(db, product_id)


@router.get("/catalog/filters", response_model=CatalogFilters)
def catalog_filter_metadata(db: Session = Depends(get_db)):
    return catalog_service.catalog_filters(db)
