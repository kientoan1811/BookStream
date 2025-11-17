from __future__ import annotations

from math import ceil
from datetime import datetime
from typing import Iterable, List, Optional, Sequence

from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from ..models.entities import (
    Author,
    AuthorBook,
    Book,
    Customer,
    OrderItem,
    Product,
    ProductCategory,
    Review,
)
from ..schemas.catalog import (
    BookDetail,
    BookListResponse,
    BookSummary,
    CategorySummary,
    ReviewCreate,
    ReviewOut,
)


def _rating_subquery():
    return (
        select(
            Review.product_id.label("r_product_id"),
            func.avg(Review.rating).label("avg_rating"),
            func.count(Review.review_id).label("review_count"),
        )
        .group_by(Review.product_id)
        .subquery()
    )


def _base_book_statement():
    rating_sub = _rating_subquery()
    stmt = (
        select(
            Product.product_id,
            Product.name.label("title"),
            Product.price,
            Product.stock_quantity,
            Book.publisher_name.label("publisher"),
            Product.tax_id_number.label("manufacturer"),
            func.coalesce(rating_sub.c.avg_rating, 0).label("rating"),
            func.coalesce(rating_sub.c.review_count, 0).label("review_count"),
            func.group_concat(func.distinct(func.concat("Author #", Author.author_id))).label("author_names"),
            func.group_concat(func.distinct(ProductCategory.category)).label("category_names"),
        )
        .outerjoin(Book, Book.product_id == Product.product_id)
        .outerjoin(AuthorBook, AuthorBook.product_id == Product.product_id)
        .outerjoin(Author, Author.author_id == AuthorBook.author_id)
        .outerjoin(ProductCategory, ProductCategory.product_id == Product.product_id)
        .outerjoin(rating_sub, rating_sub.c.r_product_id == Product.product_id)
        .group_by(
            Product.product_id,
            Product.name,
            Product.price,
            Product.stock_quantity,
            Book.publisher_name,
            Product.tax_id_number,
            rating_sub.c.avg_rating,
            rating_sub.c.review_count,
        )
    )
    return stmt, rating_sub


def list_categories(db: Session) -> List[CategorySummary]:
    stmt = (
        select(ProductCategory.category, func.count(ProductCategory.product_id).label("product_count"))
        .group_by(ProductCategory.category)
        .order_by(desc("product_count"))
    )
    return [
        CategorySummary(name=row.category, product_count=row.product_count) for row in db.execute(stmt).all()
    ]


def _build_book_summary(row) -> BookSummary:
    authors = row.author_names.split(",") if row.author_names else []
    categories = row.category_names.split(",") if row.category_names else []
    return BookSummary(
        product_id=row.product_id,
        title=row.title,
        price=float(row.price),
        rating=float(row.rating or 0),
        review_count=int(row.review_count or 0),
        stock_quantity=row.stock_quantity,
        publisher=row.publisher,
        manufacturer=row.manufacturer,
        authors=authors,
        categories=categories,
    )


def list_books(
    db: Session,
    categories: Optional[List[str]],
    publisher: Optional[str],
    min_price: Optional[float],
    max_price: Optional[float],
    min_rating: Optional[float],
    search: Optional[str],
    sort: str,
    page: int,
    page_size: int,
) -> BookListResponse:
    stmt, rating_sub = _base_book_statement()
    if categories:
        stmt = stmt.where(ProductCategory.category.in_(categories))
    if publisher:
        stmt = stmt.where(Book.publisher_name == publisher)
    if min_price is not None:
        stmt = stmt.where(Product.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.price <= max_price)
    if min_rating is not None:
        stmt = stmt.having(func.coalesce(rating_sub.c.avg_rating, 0) >= min_rating)
    if search:
        stmt = stmt.where(Product.name.ilike(f"%{search}%"))

    sort_mapping = {
        "price_asc": Product.price.asc(),
        "price_desc": Product.price.desc(),
        "newest": Product.product_id.desc(),
        "popularity": rating_sub.c.avg_rating.desc(),
    }
    stmt = stmt.order_by(sort_mapping.get(sort, rating_sub.c.avg_rating.desc()))

    total = db.execute(select(func.count()).select_from(stmt.subquery())).scalar() or 0
    stmt = stmt.limit(page_size).offset((page - 1) * page_size)
    rows = db.execute(stmt).all()
    return BookListResponse(
        items=[_build_book_summary(row) for row in rows],
        total=int(total),
        page=page,
        page_size=page_size,
    )


def get_book_detail(db: Session, product_id: int) -> BookDetail:
    rating_sub = _rating_subquery()
    stmt = (
        select(
            Product.product_id,
            Product.name,
            Product.description,
            Product.price,
            Product.stock_quantity,
            Book.isbn,
            Book.publication_date,
            Book.edition,
            Book.publisher_name.label("publisher"),
            Product.tax_id_number.label("manufacturer"),
            func.coalesce(rating_sub.c.avg_rating, 0).label("average_rating"),
            func.coalesce(rating_sub.c.review_count, 0).label("review_count"),
            func.group_concat(func.distinct(func.concat("Author #", Author.author_id))).label("author_names"),
            func.group_concat(func.distinct(ProductCategory.category)).label("category_names"),
        )
        .outerjoin(Book, Book.product_id == Product.product_id)
        .outerjoin(AuthorBook, AuthorBook.product_id == Product.product_id)
        .outerjoin(Author, Author.author_id == AuthorBook.author_id)
        .outerjoin(ProductCategory, ProductCategory.product_id == Product.product_id)
        .outerjoin(rating_sub, rating_sub.c.r_product_id == Product.product_id)
        .where(Product.product_id == product_id)
        .group_by(
            Product.product_id,
            Product.name,
            Product.description,
            Product.price,
            Product.stock_quantity,
            Book.isbn,
            Book.publication_date,
            Book.edition,
            Book.publisher_name,
            Product.tax_id_number,
            rating_sub.c.avg_rating,
            rating_sub.c.review_count,
        )
    )
    row = db.execute(stmt).first()
    if not row:
        raise ValueError("Product not found")
    return BookDetail(
        product_id=row.product_id,
        name=row.name,
        description=row.description,
        price=float(row.price),
        stock_quantity=row.stock_quantity,
        isbn=row.isbn,
        publication_date=row.publication_date,
        edition=row.edition,
        publisher=row.publisher,
        manufacturer=row.manufacturer,
        categories=row.category_names.split(",") if row.category_names else [],
        authors=row.author_names.split(",") if row.author_names else [],
        average_rating=float(row.average_rating or 0),
        review_count=int(row.review_count or 0),
    )


def list_reviews(db: Session, product_id: int) -> List[ReviewOut]:
    stmt = (
        select(
            Review.review_id,
            Review.rating,
            Review.review_date,
            Review.content,
            Customer.username.label("customer_name"),
            Product.name.label("product_name"),
            Product.product_id,
        )
        .join(Customer, Customer.customer_id == Review.customer_id)
        .join(Product, Product.product_id == Review.product_id)
        .where(Review.product_id == product_id)
        .order_by(desc(Review.review_date))
    )
    return [ReviewOut(**row._mapping) for row in db.execute(stmt).all()]


def save_review(db: Session, customer_id: int, product_id: int, payload: ReviewCreate) -> ReviewOut:
    review = (
        db.query(Review)
        .filter(Review.product_id == product_id, Review.customer_id == customer_id)
        .first()
    )
    if review:
        review.rating = payload.rating
        review.content = payload.content
    else:
        review = Review(
            customer_id=customer_id,
            product_id=product_id,
            rating=payload.rating,
            content=payload.content,
            review_date=datetime.utcnow().date(),
        )
        db.add(review)
    if not review.review_date:
        review.review_date = datetime.utcnow().date()
    db.commit()
    db.refresh(review)
    customer = db.get(Customer, customer_id)
    return ReviewOut(
        review_id=review.review_id,
        rating=review.rating,
        review_date=review.review_date,
        content=review.content,
        customer_name=customer.username if customer else "Customer",
        product_name=review.product.name if review.product else None,
        product_id=review.product_id,
    )


def get_related_books(db: Session, product_id: int) -> List[BookSummary]:
    categories_stmt = select(ProductCategory.category).where(ProductCategory.product_id == product_id)
    categories = [row.category for row in db.execute(categories_stmt)]
    if not categories:
        return []
    response = list_books(
        db=db,
        categories=categories[:1],
        publisher=None,
        min_price=None,
        max_price=None,
        min_rating=None,
        search=None,
        sort="popularity",
        page=1,
        page_size=4,
    )
    return [item for item in response.items if item.product_id != product_id][:4]


def featured_books(db: Session) -> List[BookSummary]:
    stmt, _ = _base_book_statement()
    stmt = stmt.order_by(desc("rating")).limit(4)
    return [_build_book_summary(row) for row in db.execute(stmt).all()]


def best_sellers(db: Session) -> List[BookSummary]:
    sales_sub = (
        select(OrderItem.product_id, func.sum(OrderItem.quantity).label("sold"))
        .group_by(OrderItem.product_id)
        .subquery()
    )
    stmt, _ = _base_book_statement()
    stmt = (
        stmt.join(sales_sub, sales_sub.c.product_id == Product.product_id)
        .order_by(desc(sales_sub.c.sold))
        .limit(4)
    )
    return [_build_book_summary(row) for row in db.execute(stmt).all()]


def fresh_press(db: Session) -> List[BookSummary]:
    stmt, _ = _base_book_statement()
    stmt = stmt.order_by(desc(Book.publication_date)).limit(4)
    return [_build_book_summary(row) for row in db.execute(stmt).all()]
