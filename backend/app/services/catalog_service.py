from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Mapping, Optional, Sequence

from fastapi import HTTPException
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.catalog import (
    BookDetail,
    BookListResponse,
    BookSummary,
    CatalogFilters,
    CategorySummary,
    ReviewCreate,
    ReviewOut,
)

_BOOK_BASE_SELECT = """
SELECT
    p.product_id,
    p.name AS title,
    p.price,
    p.stock_quantity,
    pub.name AS publisher,
    m.company_name AS manufacturer,
    COALESCE(r.avg_rating, 0) AS rating,
    COALESCE(r.review_count, 0) AS review_count,
    GROUP_CONCAT(DISTINCT a.full_name) AS author_names,
    GROUP_CONCAT(DISTINCT pc.category) AS category_names,
    b.publication_date
FROM product p
LEFT JOIN book b ON b.product_id = p.product_id
LEFT JOIN publisher pub ON pub.publisher_id = b.publisher_id
LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
LEFT JOIN book_author ba ON ba.book_id = p.product_id
LEFT JOIN authors a ON a.author_id = ba.author_id
LEFT JOIN product_category pc ON pc.product_id = p.product_id
LEFT JOIN (
    SELECT
        product_id,
        AVG(rating) AS avg_rating,
        COUNT(review_id) AS review_count
    FROM review
    GROUP BY product_id
) r ON r.product_id = p.product_id
"""

_BOOK_GROUP_BY = """
GROUP BY
    p.product_id,
    p.name,
    p.price,
    p.stock_quantity,
    pub.name,
    m.company_name,
    r.avg_rating,
    r.review_count,
    b.publication_date
"""


def _expand_in_clause(column: str, values: Sequence[str], params: Dict[str, Any], prefix: str) -> str:
    placeholders: List[str] = []
    for index, value in enumerate(values):
        key = f"{prefix}_{index}"
        params[key] = value
        placeholders.append(f":{key}")
    return f"{column} IN ({', '.join(placeholders)})"


def _build_book_query(
    where_clauses: Sequence[str],
    having_clauses: Sequence[str],
    order_clause: Optional[str],
    *,
    include_limit: bool = False,
    include_offset: bool = False,
) -> str:
    sql = _BOOK_BASE_SELECT
    if where_clauses:
        sql += " WHERE " + " AND ".join(where_clauses)
    sql += f"\n{_BOOK_GROUP_BY}\n"
    if having_clauses:
        sql += "HAVING " + " AND ".join(having_clauses) + "\n"
    if order_clause:
        sql += f"{order_clause}\n"
    if include_limit:
        sql += "LIMIT :limit\n"
    if include_offset:
        sql += "OFFSET :offset\n"
    return sql


def list_categories(db: Session) -> List[CategorySummary]:
    rows = fetch_all(
        db,
        """
        SELECT category, COUNT(product_id) AS product_count
        FROM product_category
        GROUP BY category
        ORDER BY product_count DESC
        """,
    )
    return [CategorySummary(name=row["category"], product_count=row["product_count"]) for row in rows]


def _build_book_summary(row: Mapping[str, Any]) -> BookSummary:
    authors = row["author_names"].split(",") if row["author_names"] else []
    categories = row["category_names"].split(",") if row["category_names"] else []
    return BookSummary(
        product_id=row["product_id"],
        title=row["title"],
        price=float(row["price"] or 0),
        rating=float(row["rating"] or 0),
        review_count=int(row["review_count"] or 0),
        stock_quantity=row["stock_quantity"],
        publisher=row["publisher"],
        manufacturer=row["manufacturer"],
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
    params: Dict[str, Any] = {}
    where_clauses: List[str] = []
    having_clauses: List[str] = []

    if categories:
        where_clauses.append(_expand_in_clause("pc.category", categories, params, "category"))
    if publisher:
        where_clauses.append("pub.name = :publisher")
        params["publisher"] = publisher
    if min_price is not None:
        where_clauses.append("p.price >= :min_price")
        params["min_price"] = min_price
    if max_price is not None:
        where_clauses.append("p.price <= :max_price")
        params["max_price"] = max_price
    if min_rating is not None:
        having_clauses.append("COALESCE(r.avg_rating, 0) >= :min_rating")
        params["min_rating"] = min_rating
    if search:
        where_clauses.append("p.name LIKE :search")
        params["search"] = f"%{search}%"

    sort_mapping = {
        "price_asc": "ORDER BY p.price ASC",
        "price_desc": "ORDER BY p.price DESC",
        "newest": "ORDER BY p.product_id DESC",
        "popularity": "ORDER BY rating DESC",
    }
    order_clause = sort_mapping.get(sort, "ORDER BY rating DESC")

    base_sql = _build_book_query(where_clauses, having_clauses, None)
    total_row = fetch_one(db, f"SELECT COUNT(*) AS total_count FROM ({base_sql}) AS base", params) or {"total_count": 0}
    total = int(total_row["total_count"] or 0)

    data_params = dict(params)
    data_params["limit"] = page_size
    data_params["offset"] = max(page - 1, 0) * page_size
    data_sql = _build_book_query(where_clauses, having_clauses, order_clause, include_limit=True, include_offset=True)
    rows = fetch_all(db, data_sql, data_params)
    return BookListResponse(
        items=[_build_book_summary(row) for row in rows],
        total=total,
        page=page,
        page_size=page_size,
    )


def get_book_detail(db: Session, product_id: int) -> BookDetail:
    row = fetch_one(
        db,
        """
        SELECT
            p.product_id,
            p.name,
            p.description,
            p.price,
            p.stock_quantity,
            CASE WHEN nb.product_id IS NULL THEN 'book' ELSE 'non_book' END AS product_type,
            b.isbn,
            b.publication_date,
            b.edition,
            pub.name AS publisher,
            m.company_name AS manufacturer,
            nb.item_type,
            nb.material AS non_book_material,
            nb.brand AS non_book_brand,
            COALESCE(r.avg_rating, 0) AS average_rating,
            COALESCE(r.review_count, 0) AS review_count,
            GROUP_CONCAT(DISTINCT pc.category) AS category_names,
            GROUP_CONCAT(DISTINCT a.full_name) AS author_names
        FROM product p
        LEFT JOIN book b ON b.product_id = p.product_id
        LEFT JOIN non_book nb ON nb.product_id = p.product_id
        LEFT JOIN publisher pub ON pub.publisher_id = b.publisher_id
        LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
        LEFT JOIN book_author ba ON ba.book_id = p.product_id
        LEFT JOIN authors a ON a.author_id = ba.author_id
        LEFT JOIN product_category pc ON pc.product_id = p.product_id
        LEFT JOIN (
            SELECT
                product_id,
                AVG(rating) AS avg_rating,
                COUNT(review_id) AS review_count
            FROM review
            GROUP BY product_id
        ) r ON r.product_id = p.product_id
        WHERE p.product_id = :product_id
        GROUP BY
            p.product_id,
            p.name,
            p.description,
            p.price,
            p.stock_quantity,
            b.isbn,
            b.publication_date,
            b.edition,
            pub.name,
            m.company_name,
            r.avg_rating,
            r.review_count
        """,
        {"product_id": product_id},
    )
    if not row:
        raise ValueError("Product not found")
    categories = row["category_names"].split(",") if row["category_names"] else []
    authors = row["author_names"].split(",") if row["author_names"] else []
    return BookDetail(
        product_id=row["product_id"],
        name=row["name"],
        description=row["description"],
        price=float(row["price"] or 0),
        stock_quantity=row["stock_quantity"],
        product_type=row.get("product_type"),
        isbn=row["isbn"],
        publication_date=row["publication_date"],
        edition=row["edition"],
        publisher=row["publisher"],
        manufacturer=row["manufacturer"],
        non_book_type=row.get("item_type"),
        non_book_material=row.get("non_book_material"),
        non_book_brand=row.get("non_book_brand"),
        categories=categories,
        authors=authors,
        average_rating=float(row["average_rating"] or 0),
        review_count=int(row["review_count"] or 0),
    )


def get_non_book_detail(db: Session, product_id: int) -> BookDetail:
    row = fetch_one(
        db,
        """
        SELECT
            p.product_id,
            p.name,
            p.description,
            p.price,
            p.stock_quantity,
            nb.item_type,
            nb.material AS non_book_material,
            nb.brand AS non_book_brand,
            m.company_name AS manufacturer,
            COALESCE(r.avg_rating, 0) AS average_rating,
            COALESCE(r.review_count, 0) AS review_count,
            GROUP_CONCAT(DISTINCT pc.category) AS category_names
        FROM product p
        JOIN non_book nb ON nb.product_id = p.product_id
        LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
        LEFT JOIN product_category pc ON pc.product_id = p.product_id
        LEFT JOIN (
            SELECT
                product_id,
                AVG(rating) AS avg_rating,
                COUNT(review_id) AS review_count
            FROM review
            GROUP BY product_id
        ) r ON r.product_id = p.product_id
        WHERE p.product_id = :product_id
        GROUP BY
            p.product_id,
            p.name,
            p.description,
            p.price,
            p.stock_quantity,
            nb.item_type,
            nb.material,
            nb.brand,
            m.company_name,
            r.avg_rating,
            r.review_count
        """,
        {"product_id": product_id},
    )
    if not row:
        raise ValueError("Product not found")
    categories = row["category_names"].split(",") if row["category_names"] else []
    return BookDetail(
        product_id=row["product_id"],
        name=row["name"],
        description=row["description"],
        price=float(row["price"] or 0),
        stock_quantity=row["stock_quantity"],
        product_type="non_book",
        isbn=None,
        publication_date=None,
        edition=None,
        publisher=None,
        manufacturer=row["manufacturer"],
        non_book_type=row.get("item_type"),
        non_book_material=row.get("non_book_material"),
        non_book_brand=row.get("non_book_brand"),
        categories=categories,
        authors=[],
        average_rating=float(row["average_rating"] or 0),
        review_count=int(row["review_count"] or 0),
    )


def list_reviews(db: Session, product_id: int) -> List[ReviewOut]:
    rows = fetch_all(
        db,
        """
        SELECT
            r.review_id,
            r.rating,
            r.review_date,
            r.content,
            c.full_name AS customer_name,
            p.name AS product_name,
            r.product_id,
            r.order_id
        FROM review r
        JOIN customer c ON c.customer_id = r.customer_id
        JOIN product p ON p.product_id = r.product_id
        WHERE r.product_id = :product_id
        ORDER BY r.review_date DESC
        """,
        {"product_id": product_id},
    )
    return [
        ReviewOut(
            review_id=row["review_id"],
            rating=row["rating"],
            review_date=row["review_date"],
            content=row["content"],
            customer_name=row["customer_name"],
            product_name=row["product_name"],
            product_id=row["product_id"],
            order_id=row["order_id"],
        )
        for row in rows
    ]


def save_review(db: Session, customer_id: int, product_id: int, payload: ReviewCreate) -> ReviewOut:
    order = fetch_one(
        db,
        """
        SELECT co.order_id
        FROM customer_order co
        JOIN order_product op ON op.order_id = co.order_id AND op.product_id = :product_id
        WHERE co.customer_id = :customer_id
        ORDER BY co.order_date DESC
        LIMIT 1
        """,
        {"customer_id": customer_id, "product_id": product_id},
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Purchase required before reviewing")
    existing = fetch_one(
        db,
        """
        SELECT review_id, review_date
        FROM review
        WHERE product_id = :product_id AND customer_id = :customer_id
        """,
        {"product_id": product_id, "customer_id": customer_id},
    )
    today = datetime.utcnow().date()
    if existing:
        execute(
            db,
            """
            UPDATE review
            SET rating = :rating,
                content = :content,
                review_date = COALESCE(review_date, :today)
            WHERE review_id = :review_id
            """,
            {
                "rating": payload.rating,
                "content": payload.content,
                "today": today,
                "review_id": existing["review_id"],
            },
        )
        review_id = existing["review_id"]
    else:
        result = execute(
            db,
            """
            INSERT INTO review (customer_id, order_id, product_id, rating, content, review_date)
            VALUES (:customer_id, :order_id, :product_id, :rating, :content, :review_date)
            """,
            {
                "customer_id": customer_id,
                "order_id": order["order_id"],
                "product_id": product_id,
                "rating": payload.rating,
                "content": payload.content,
                "review_date": today,
            },
        )
        review_id = int(result.lastrowid)
    db.commit()
    review_row = fetch_one(
        db,
        """
        SELECT review_id, rating, review_date, content
        FROM review
        WHERE review_id = :review_id
        """,
        {"review_id": review_id},
    )
    customer = fetch_one(
        db,
        "SELECT username FROM customer WHERE customer_id = :customer_id",
        {"customer_id": customer_id},
    )
    product = fetch_one(
        db,
        "SELECT name FROM product WHERE product_id = :product_id",
        {"product_id": product_id},
    )
    return ReviewOut(
        review_id=review_id,
        rating=review_row["rating"] if review_row else payload.rating,
        review_date=review_row["review_date"] if review_row else today,
        content=review_row["content"] if review_row else payload.content,
        customer_name=customer["username"] if customer else "Customer",
        product_name=product["name"] if product else None,
        product_id=product_id,
    )


def get_related_books(db: Session, product_id: int) -> List[BookSummary]:
    categories = [
        row["category"]
        for row in fetch_all(
            db,
            "SELECT category FROM product_category WHERE product_id = :product_id",
            {"product_id": product_id},
        )
    ]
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
    sql = _build_book_query([], [], "ORDER BY rating DESC", include_limit=True)
    rows = fetch_all(db, sql, {"limit": 4})
    return [_build_book_summary(row) for row in rows]


def best_sellers(db: Session) -> List[BookSummary]:
    sales_sql = """
    SELECT op.product_id, SUM(op.quantity) AS sold
    FROM order_product op
    JOIN customer_order co ON co.order_id = op.order_id
    WHERE co.order_status != 'Pending'
    GROUP BY op.product_id
    """
    sql = f"""
    SELECT summary.*, sales.sold
    FROM (
        {_BOOK_BASE_SELECT}
        {_BOOK_GROUP_BY}
    ) summary
    JOIN ({sales_sql}) sales ON sales.product_id = summary.product_id
    ORDER BY sales.sold DESC
    LIMIT 4
    """
    rows = fetch_all(db, sql)
    return [_build_book_summary(row) for row in rows]


def fresh_press(db: Session) -> List[BookSummary]:
    sql = _build_book_query([], [], "ORDER BY b.publication_date DESC", include_limit=True)
    rows = fetch_all(db, sql, {"limit": 4})
    return [_build_book_summary(row) for row in rows]


def non_book_highlights(db: Session) -> list[dict]:
    rows = fetch_all(
        db,
        """
        SELECT
            p.product_id,
            p.name,
            p.price,
            p.stock_quantity,
            nb.item_type,
            nb.brand
        FROM product p
        JOIN non_book nb ON nb.product_id = p.product_id
        ORDER BY p.product_id DESC
        LIMIT 4
        """,
    )
    return [
        {
            "product_id": row["product_id"],
            "name": row["name"],
            "price": float(row["price"] or 0),
            "stock_quantity": row["stock_quantity"] or 0,
            "item_type": row.get("item_type"),
            "brand": row.get("brand"),
        }
        for row in rows
    ]


def catalog_filters(db: Session) -> CatalogFilters:
    category_rows = fetch_all(
        db,
        """
        SELECT DISTINCT category
        FROM product_category
        ORDER BY category ASC
        """,
    )
    categories = [row["category"] for row in category_rows]

    publisher_rows = fetch_all(
        db,
        """
        SELECT DISTINCT pub.name AS publisher
        FROM product p
        JOIN book b ON b.product_id = p.product_id
        JOIN publisher pub ON pub.publisher_id = b.publisher_id
        WHERE pub.name IS NOT NULL
        ORDER BY pub.name ASC
        """,
    )
    publishers = [row["publisher"] for row in publisher_rows]

    price_range = fetch_one(
        db,
        """
        SELECT COALESCE(MIN(price), 0) AS min_price, COALESCE(MAX(price), 0) AS max_price
        FROM product
        """,
    )
    return CatalogFilters(
        categories=categories,
        publishers=publishers,
        min_price=float(price_range["min_price"] or 0),
        max_price=float(price_range["max_price"] or 0),
    )
