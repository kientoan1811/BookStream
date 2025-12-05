from __future__ import annotations

from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .deps import get_db
from ..views.catalog import (
    BookDetail, BookListResponse, BookSummary, CatalogFilters, CategorySummary, 
    ReviewOut, PublisherItem, AuthorItem, ManufacturerItem, HardcopyItem, SoftcopyItem,
    CreateAuthorRequest, CreatePublisherRequest, CreateManufacturerRequest,
    UpdateAuthorRequest, UpdatePublisherRequest, UpdateManufacturerRequest,
    UpdateHardcopyRequest, UpdateSoftcopyRequest
)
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
    category: Optional[List[str]] = Query(None),
    publisher: Optional[List[str]] = Query(None),
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    min_rating: Optional[float] = None,
    search: Optional[str] = None,
    sort: str = "popularity",
    page: int = 1,
    page_size: int = 12,
):
    return catalog_service.list_books(
        db=db,
        categories=category,
        publishers=publisher,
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


@router.get("/books/{product_id}/related", response_model=list[BookSummary])
def related_books(product_id: int, db: Session = Depends(get_db)):
    return catalog_service.get_related_books(db, product_id)


@router.get("/catalog/filters", response_model=CatalogFilters)
def catalog_filter_metadata(db: Session = Depends(get_db)):
    return catalog_service.catalog_filters(db)


@router.get("/publishers", response_model=list[PublisherItem])
def list_publishers(db: Session = Depends(get_db)):
    return catalog_service.list_publishers(db)


@router.get("/authors", response_model=list[AuthorItem])
def list_authors(db: Session = Depends(get_db)):
    return catalog_service.list_authors(db)


@router.get("/manufacturers", response_model=list[ManufacturerItem])
def list_manufacturers(db: Session = Depends(get_db)):
    return catalog_service.list_manufacturers(db)


@router.get("/categories/all", response_model=list[str])
def list_all_categories(db: Session = Depends(get_db)):
    return catalog_service.list_all_categories(db)


@router.post("/authors", response_model=AuthorItem)
def create_author(data: CreateAuthorRequest, db: Session = Depends(get_db)):
    """Create a new author."""
    try:
        return catalog_service.create_author(db, data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/publishers", response_model=PublisherItem)
def create_publisher(data: CreatePublisherRequest, db: Session = Depends(get_db)):
    """Create a new publisher."""
    try:
        return catalog_service.create_publisher(db, data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/manufacturers", response_model=ManufacturerItem)
def create_manufacturer(data: CreateManufacturerRequest, db: Session = Depends(get_db)):
    """Create a new manufacturer."""
    try:
        return catalog_service.create_manufacturer(db, data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# Hardcopy endpoints
@router.get("/hardcopies", response_model=list[HardcopyItem])
def list_hardcopies(db: Session = Depends(get_db)):
    return catalog_service.list_hardcopies(db)


@router.put("/hardcopies/{product_id}", response_model=HardcopyItem)
def update_hardcopy(product_id: int, data: UpdateHardcopyRequest, db: Session = Depends(get_db)):
    try:
        return catalog_service.update_hardcopy(db, product_id, data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/hardcopies/{product_id}")
def delete_hardcopy(product_id: int, db: Session = Depends(get_db)):
    try:
        catalog_service.delete_hardcopy(db, product_id)
        return {"status": "deleted"}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# Softcopy endpoints
@router.get("/softcopies", response_model=list[SoftcopyItem])
def list_softcopies(db: Session = Depends(get_db)):
    return catalog_service.list_softcopies(db)


@router.put("/softcopies/{product_id}", response_model=SoftcopyItem)
def update_softcopy(product_id: int, data: UpdateSoftcopyRequest, db: Session = Depends(get_db)):
    try:
        return catalog_service.update_softcopy(db, product_id, data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/softcopies/{product_id}")
def delete_softcopy(product_id: int, db: Session = Depends(get_db)):
    try:
        catalog_service.delete_softcopy(db, product_id)
        return {"status": "deleted"}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# Author update/delete endpoints
@router.put("/authors/{author_id}", response_model=AuthorItem)
def update_author(author_id: int, data: UpdateAuthorRequest, db: Session = Depends(get_db)):
    try:
        return catalog_service.update_author(db, author_id, data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/authors/{author_id}")
def delete_author(author_id: int, db: Session = Depends(get_db)):
    try:
        catalog_service.delete_author(db, author_id)
        return {"status": "deleted"}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# Publisher update/delete endpoints
@router.put("/publishers/{publisher_id}", response_model=PublisherItem)
def update_publisher(publisher_id: int, data: UpdatePublisherRequest, db: Session = Depends(get_db)):
    try:
        return catalog_service.update_publisher(db, publisher_id, data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/publishers/{publisher_id}")
def delete_publisher(publisher_id: int, force: bool = False, db: Session = Depends(get_db)):
    try:
        catalog_service.delete_publisher(db, publisher_id, force=force)
        return {"status": "deleted"}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# Manufacturer update/delete endpoints
@router.put("/manufacturers/{tax_id_number}", response_model=ManufacturerItem)
def update_manufacturer(tax_id_number: str, data: UpdateManufacturerRequest, db: Session = Depends(get_db)):
    try:
        return catalog_service.update_manufacturer(db, tax_id_number, data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/manufacturers/{tax_id_number}")
def delete_manufacturer(tax_id_number: str, db: Session = Depends(get_db)):
    try:
        catalog_service.delete_manufacturer(db, tax_id_number)
        return {"status": "deleted"}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
