from __future__ import annotations

from typing import Any, Dict, List, Mapping, Optional, Sequence

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.catalog import (
    BookDetail, BookListResponse, BookSummary, CatalogFilters, CategorySummary, 
    ReviewOut, PublisherItem, AuthorItem, ManufacturerItem, HardcopyItem, SoftcopyItem,
    CreateAuthorRequest, CreatePublisherRequest, CreateManufacturerRequest,
    UpdateAuthorRequest, UpdatePublisherRequest, UpdateManufacturerRequest,
    UpdateHardcopyRequest, UpdateSoftcopyRequest,
    AuthorQueryParams, PublisherQueryParams, ManufacturerQueryParams,
    HardcopyQueryParams, SoftcopyQueryParams
)

# Using get_avg_rating SQL function for average rating calculation
_BOOK_BASE_SELECT = """
SELECT
    p.product_id,
    p.name AS title,
    p.price,
    p.stock_quantity,
    pub.name AS publisher,
    m.company_name AS manufacturer,
    COALESCE(get_avg_rating(p.product_id), 0) AS rating,
    COALESCE(r.review_count, 0) AS review_count,
    GROUP_CONCAT(DISTINCT a.full_name) AS author_names,
    GROUP_CONCAT(DISTINCT pc.category) AS category_names,
    b.publication_date
FROM product p
LEFT JOIN book b ON b.product_id = p.product_id
LEFT JOIN publisher pub ON pub.publisher_id = b.publisher_id
LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
LEFT JOIN book_author ba ON ba.product_id = p.product_id
LEFT JOIN authors a ON a.author_id = ba.author_id
LEFT JOIN product_category pc ON pc.product_id = p.product_id
LEFT JOIN (
    SELECT
        product_id,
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
    publishers: Optional[List[str]],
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
    if publishers:
        where_clauses.append(_expand_in_clause("pub.name", publishers, params, "publisher"))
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
    # Using get_avg_rating SQL function for average rating calculation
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
            COALESCE(get_avg_rating(p.product_id), 0) AS average_rating,
            COALESCE(r.review_count, 0) AS review_count,
            GROUP_CONCAT(DISTINCT pc.category) AS category_names,
            GROUP_CONCAT(DISTINCT a.full_name) AS author_names
        FROM product p
        LEFT JOIN book b ON b.product_id = p.product_id
        LEFT JOIN non_book nb ON nb.product_id = p.product_id
        LEFT JOIN publisher pub ON pub.publisher_id = b.publisher_id
        LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
        LEFT JOIN book_author ba ON ba.product_id = p.product_id
        LEFT JOIN authors a ON a.author_id = ba.author_id
        LEFT JOIN product_category pc ON pc.product_id = p.product_id
        LEFT JOIN (
            SELECT
                product_id,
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
    # Using get_avg_rating SQL function for average rating calculation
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
            COALESCE(get_avg_rating(p.product_id), 0) AS average_rating,
            COALESCE(r.review_count, 0) AS review_count,
            GROUP_CONCAT(DISTINCT pc.category) AS category_names
        FROM product p
        JOIN non_book nb ON nb.product_id = p.product_id
        LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
        LEFT JOIN product_category pc ON pc.product_id = p.product_id
        LEFT JOIN (
            SELECT
                product_id,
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
        publishers=None,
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


def list_publishers(db: Session) -> List[PublisherItem]:
    rows = fetch_all(
        db,
        """
        SELECT publisher_id, name, address, website, specialization
        FROM publisher
        ORDER BY name ASC
        """,
    )
    return [PublisherItem(
        publisher_id=row["publisher_id"],
        name=row["name"],
        address=row["address"],
        website=row["website"],
        specialization=row["specialization"],
    ) for row in rows]


def list_authors(db: Session) -> List[AuthorItem]:
    rows = fetch_all(
        db,
        """
        SELECT author_id, full_name, biography, genre
        FROM authors
        ORDER BY full_name ASC
        """,
    )
    return [AuthorItem(
        author_id=row["author_id"],
        full_name=row["full_name"],
        biography=row["biography"],
        genre=row["genre"],
    ) for row in rows]


def list_manufacturers(db: Session) -> List[ManufacturerItem]:
    rows = fetch_all(
        db,
        """
        SELECT tax_id_number, company_name, address, website, phone_no
        FROM manufacturer
        ORDER BY company_name ASC
        """,
    )
    return [ManufacturerItem(
        tax_id_number=row["tax_id_number"],
        company_name=row["company_name"],
        address=row["address"],
        website=row["website"],
        phone_no=row["phone_no"],
    ) for row in rows]


def list_all_categories(db: Session) -> List[str]:
    rows = fetch_all(
        db,
        """
        SELECT DISTINCT category
        FROM product_category
        ORDER BY category ASC
        """,
    )
    return [row["category"] for row in rows]


def create_author(db: Session, data: CreateAuthorRequest) -> AuthorItem:
    """Create a new author and return the created author."""
    execute(
        db,
        """
        INSERT INTO authors (full_name, biography, genre)
        VALUES (:full_name, :biography, :genre)
        """,
        {
            "full_name": data.full_name,
            "biography": data.biography,
            "genre": data.genre,
        },
    )
    db.commit()
    
    # Fetch the newly created author
    row = fetch_one(
        db,
        """
        SELECT author_id, full_name, biography, genre
        FROM authors
        WHERE full_name = :full_name
        ORDER BY author_id DESC
        LIMIT 1
        """,
        {"full_name": data.full_name},
    )
    return AuthorItem(
        author_id=row["author_id"],
        full_name=row["full_name"],
        biography=row["biography"],
        genre=row["genre"],
    )


def create_publisher(db: Session, data: CreatePublisherRequest) -> PublisherItem:
    """Create a new publisher and return the created publisher."""
    execute(
        db,
        """
        INSERT INTO publisher (name, address, website, specialization)
        VALUES (:name, :address, :website, :specialization)
        """,
        {
            "name": data.name,
            "address": data.address,
            "website": data.website,
            "specialization": data.specialization,
        },
    )
    db.commit()
    
    # Fetch the newly created publisher
    row = fetch_one(
        db,
        """
        SELECT publisher_id, name, address, website, specialization
        FROM publisher
        WHERE name = :name
        ORDER BY publisher_id DESC
        LIMIT 1
        """,
        {"name": data.name},
    )
    return PublisherItem(
        publisher_id=row["publisher_id"],
        name=row["name"],
        address=row["address"],
        website=row["website"],
        specialization=row["specialization"],
    )


def create_manufacturer(db: Session, data: CreateManufacturerRequest) -> ManufacturerItem:
    """Create a new manufacturer and return the created manufacturer."""
    execute(
        db,
        """
        INSERT INTO manufacturer (tax_id_number, company_name, address, website, phone_no)
        VALUES (:tax_id_number, :company_name, :address, :website, :phone_no)
        """,
        {
            "tax_id_number": data.tax_id_number,
            "company_name": data.company_name,
            "address": data.address,
            "website": data.website,
            "phone_no": data.phone_no,
        },
    )
    db.commit()
    
    return ManufacturerItem(
        tax_id_number=data.tax_id_number,
        company_name=data.company_name,
        address=data.address,
        website=data.website,
        phone_no=data.phone_no,
    )


# Hardcopy functions
def list_hardcopies(db: Session) -> List[HardcopyItem]:
    rows = fetch_all(
        db,
        """
        SELECT h.product_id, p.name AS product_name, h.print_edition, h.size, h.binding_type
        FROM hardcopy h
        JOIN product p ON p.product_id = h.product_id
        ORDER BY p.name
        """,
    )
    return [HardcopyItem(
        product_id=row["product_id"],
        product_name=row["product_name"],
        print_edition=row["print_edition"],
        size=row["size"],
        binding_type=row["binding_type"],
    ) for row in rows]


def update_hardcopy(db: Session, product_id: int, data: UpdateHardcopyRequest) -> HardcopyItem:
    """Update a hardcopy entry."""
    updates = []
    params = {"product_id": product_id}
    
    if data.print_edition is not None:
        updates.append("print_edition = :print_edition")
        params["print_edition"] = data.print_edition
    if data.size is not None:
        updates.append("size = :size")
        params["size"] = data.size
    if data.binding_type is not None:
        updates.append("binding_type = :binding_type")
        params["binding_type"] = data.binding_type
    
    if updates:
        execute(db, f"UPDATE hardcopy SET {', '.join(updates)} WHERE product_id = :product_id", params)
        db.commit()
    
    row = fetch_one(
        db,
        """
        SELECT h.product_id, p.name AS product_name, h.print_edition, h.size, h.binding_type
        FROM hardcopy h
        JOIN product p ON p.product_id = h.product_id
        WHERE h.product_id = :product_id
        """,
        {"product_id": product_id},
    )
    return HardcopyItem(
        product_id=row["product_id"],
        product_name=row["product_name"],
        print_edition=row["print_edition"],
        size=row["size"],
        binding_type=row["binding_type"],
    )


def delete_hardcopy(db: Session, product_id: int) -> None:
    """Delete a hardcopy entry."""
    execute(db, "DELETE FROM hardcopy WHERE product_id = :product_id", {"product_id": product_id})
    db.commit()


# Softcopy functions
def list_softcopies(db: Session) -> List[SoftcopyItem]:
    rows = fetch_all(
        db,
        """
        SELECT s.product_id, p.name AS product_name, s.file_format, s.license_key
        FROM softcopy s
        JOIN product p ON p.product_id = s.product_id
        ORDER BY p.name
        """,
    )
    return [SoftcopyItem(
        product_id=row["product_id"],
        product_name=row["product_name"],
        file_format=row["file_format"],
        license_key=row["license_key"],
    ) for row in rows]


def update_softcopy(db: Session, product_id: int, data: UpdateSoftcopyRequest) -> SoftcopyItem:
    """Update a softcopy entry."""
    updates = []
    params = {"product_id": product_id}
    
    if data.file_format is not None:
        updates.append("file_format = :file_format")
        params["file_format"] = data.file_format
    if data.license_key is not None:
        updates.append("license_key = :license_key")
        params["license_key"] = data.license_key
    
    if updates:
        execute(db, f"UPDATE softcopy SET {', '.join(updates)} WHERE product_id = :product_id", params)
        db.commit()
    
    row = fetch_one(
        db,
        """
        SELECT s.product_id, p.name AS product_name, s.file_format, s.license_key
        FROM softcopy s
        JOIN product p ON p.product_id = s.product_id
        WHERE s.product_id = :product_id
        """,
        {"product_id": product_id},
    )
    return SoftcopyItem(
        product_id=row["product_id"],
        product_name=row["product_name"],
        file_format=row["file_format"],
        license_key=row["license_key"],
    )


def delete_softcopy(db: Session, product_id: int) -> None:
    """Delete a softcopy entry."""
    execute(db, "DELETE FROM softcopy WHERE product_id = :product_id", {"product_id": product_id})
    db.commit()


# Update/Delete Authors
def update_author(db: Session, author_id: int, data: UpdateAuthorRequest) -> AuthorItem:
    """Update an author."""
    updates = []
    params = {"author_id": author_id}
    
    if data.full_name is not None:
        updates.append("full_name = :full_name")
        params["full_name"] = data.full_name
    if data.biography is not None:
        updates.append("biography = :biography")
        params["biography"] = data.biography
    if data.genre is not None:
        updates.append("genre = :genre")
        params["genre"] = data.genre
    
    if updates:
        execute(db, f"UPDATE authors SET {', '.join(updates)} WHERE author_id = :author_id", params)
        db.commit()
    
    row = fetch_one(
        db,
        "SELECT author_id, full_name, biography, genre FROM authors WHERE author_id = :author_id",
        {"author_id": author_id},
    )
    return AuthorItem(
        author_id=row["author_id"],
        full_name=row["full_name"],
        biography=row["biography"],
        genre=row["genre"],
    )


def delete_author(db: Session, author_id: int) -> None:
    """Delete an author."""
    execute(db, "DELETE FROM authors WHERE author_id = :author_id", {"author_id": author_id})
    db.commit()


# Update/Delete Publishers
def update_publisher(db: Session, publisher_id: int, data: UpdatePublisherRequest) -> PublisherItem:
    """Update a publisher."""
    updates = []
    params = {"publisher_id": publisher_id}
    
    if data.name is not None:
        updates.append("name = :name")
        params["name"] = data.name
    if data.address is not None:
        updates.append("address = :address")
        params["address"] = data.address
    if data.website is not None:
        updates.append("website = :website")
        params["website"] = data.website
    if data.specialization is not None:
        updates.append("specialization = :specialization")
        params["specialization"] = data.specialization
    
    if updates:
        execute(db, f"UPDATE publisher SET {', '.join(updates)} WHERE publisher_id = :publisher_id", params)
        db.commit()
    
    row = fetch_one(
        db,
        "SELECT publisher_id, name, address, website, specialization FROM publisher WHERE publisher_id = :publisher_id",
        {"publisher_id": publisher_id},
    )
    return PublisherItem(
        publisher_id=row["publisher_id"],
        name=row["name"],
        address=row["address"],
        website=row["website"],
        specialization=row["specialization"],
    )


def delete_publisher(db: Session, publisher_id: int, force: bool = False) -> None:
    """
    Delete a publisher.
    
    If force=False and publisher has books, raise an error with book info.
    If force=True, delete anyway (CASCADE will remove books).
    """
    # Check if publisher has any books
    book_check = fetch_all(
        db,
        """
        SELECT b.product_id, p.name 
        FROM book b
        JOIN product p ON b.product_id = p.product_id
        WHERE b.publisher_id = :publisher_id
        ORDER BY p.name
        LIMIT 10
        """,
        {"publisher_id": publisher_id}
    )
    
    if book_check and not force:
        book_names = [f"'{row['name']}'" for row in book_check]
        book_list = ", ".join(book_names)
        if len(book_check) >= 10:
            book_list += "..."
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Publisher has books: {book_list}"
        )
    
    execute(db, "DELETE FROM publisher WHERE publisher_id = :publisher_id", {"publisher_id": publisher_id})
    db.commit()


# Update/Delete Manufacturers
def update_manufacturer(db: Session, tax_id_number: str, data: UpdateManufacturerRequest) -> ManufacturerItem:
    """Update a manufacturer."""
    updates = []
    params = {"tax_id_number": tax_id_number}
    
    if data.company_name is not None:
        updates.append("company_name = :company_name")
        params["company_name"] = data.company_name
    if data.address is not None:
        updates.append("address = :address")
        params["address"] = data.address
    if data.website is not None:
        updates.append("website = :website")
        params["website"] = data.website
    if data.phone_no is not None:
        updates.append("phone_no = :phone_no")
        params["phone_no"] = data.phone_no
    
    if updates:
        execute(db, f"UPDATE manufacturer SET {', '.join(updates)} WHERE tax_id_number = :tax_id_number", params)
        db.commit()
    
    row = fetch_one(
        db,
        "SELECT tax_id_number, company_name, address, website, phone_no FROM manufacturer WHERE tax_id_number = :tax_id_number",
        {"tax_id_number": tax_id_number},
    )
    return ManufacturerItem(
        tax_id_number=row["tax_id_number"],
        company_name=row["company_name"],
        address=row["address"],
        website=row["website"],
        phone_no=row["phone_no"],
    )


def delete_manufacturer(db: Session, tax_id_number: str) -> None:
    """Delete a manufacturer."""
    execute(db, "DELETE FROM manufacturer WHERE tax_id_number = :tax_id_number", {"tax_id_number": tax_id_number})
    db.commit()


# =============================================================================
# ENTITY QUERY FUNCTIONS (filtering/sorting/searching)
# =============================================================================

def query_authors(db: Session, params: AuthorQueryParams) -> List[dict]:
    """Query authors with filtering and sorting - ALL in SQL"""
    where_clause = "1=1"
    query_params = {}
    
    if params.search:
        where_clause = "LOWER(full_name) LIKE LOWER(:search)"
        query_params["search"] = f"%{params.search}%"
    
    order_clause = "author_id"
    if params.sort_by == 'fullName':
        order_clause = "full_name"
    elif params.sort_by == 'genre':
        order_clause = "genre"
    elif params.sort_by == 'authorId':
        order_clause = "author_id"
    
    sort_dir = "DESC" if params.sort_dir == "desc" else "ASC"
    
    sql = f"""
        SELECT author_id, full_name, biography, genre
        FROM authors
        WHERE {where_clause}
        ORDER BY {order_clause} {sort_dir}
    """
    
    rows = fetch_all(db, sql, query_params)
    return [{
        "authorId": r["author_id"],
        "fullName": r["full_name"],
        "biography": r.get("biography"),
        "genre": r.get("genre")
    } for r in rows]


def query_publishers(db: Session, params: PublisherQueryParams) -> List[dict]:
    """Query publishers with filtering and sorting - ALL in SQL"""
    where_clause = "1=1"
    query_params = {}
    
    if params.search:
        where_clause = "LOWER(name) LIKE LOWER(:search)"
        query_params["search"] = f"%{params.search}%"
    
    order_clause = "publisher_id"
    if params.sort_by == 'name':
        order_clause = "name"
    elif params.sort_by == 'specialization':
        order_clause = "specialization"
    elif params.sort_by == 'publisherId':
        order_clause = "publisher_id"
    
    sort_dir = "DESC" if params.sort_dir == "desc" else "ASC"
    
    sql = f"""
        SELECT publisher_id, name, address, website, specialization
        FROM publisher
        WHERE {where_clause}
        ORDER BY {order_clause} {sort_dir}
    """
    
    rows = fetch_all(db, sql, query_params)
    return [{
        "publisherId": r["publisher_id"],
        "name": r["name"],
        "address": r.get("address"),
        "website": r.get("website"),
        "specialization": r.get("specialization")
    } for r in rows]


def query_manufacturers(db: Session, params: ManufacturerQueryParams) -> List[dict]:
    """Query manufacturers with filtering and sorting - ALL in SQL"""
    where_clause = "1=1"
    query_params = {}
    
    if params.search:
        where_clause = "LOWER(company_name) LIKE LOWER(:search)"
        query_params["search"] = f"%{params.search}%"
    
    order_clause = "tax_id_number"
    if params.sort_by == 'companyName':
        order_clause = "company_name"
    elif params.sort_by == 'taxIdNumber':
        order_clause = "tax_id_number"
    
    sort_dir = "DESC" if params.sort_dir == "desc" else "ASC"
    
    sql = f"""
        SELECT tax_id_number, company_name, address, website, phone_no
        FROM manufacturer
        WHERE {where_clause}
        ORDER BY {order_clause} {sort_dir}
    """
    
    rows = fetch_all(db, sql, query_params)
    return [{
        "taxIdNumber": r["tax_id_number"],
        "companyName": r["company_name"],
        "address": r.get("address"),
        "website": r.get("website"),
        "phoneNo": r.get("phone_no")
    } for r in rows]


def query_hardcopies(db: Session, params: HardcopyQueryParams) -> List[dict]:
    """Query hardcopies with filtering and sorting - ALL in SQL"""
    where_clause = "1=1"
    query_params = {}
    
    if params.search:
        where_clause = "LOWER(p.name) LIKE LOWER(:search)"
        query_params["search"] = f"%{params.search}%"
    
    order_clause = "h.product_id"
    if params.sort_by == 'productName':
        order_clause = "p.name"
    elif params.sort_by == 'printEdition':
        order_clause = "h.print_edition"
    elif params.sort_by == 'bindingType':
        order_clause = "h.binding_type"
    elif params.sort_by == 'productId':
        order_clause = "h.product_id"
    
    sort_dir = "DESC" if params.sort_dir == "desc" else "ASC"
    
    sql = f"""
        SELECT h.product_id, p.name AS product_name, 
               h.print_edition, h.binding_type, h.size
        FROM hardcopy h
        JOIN product p ON p.product_id = h.product_id
        WHERE {where_clause}
        ORDER BY {order_clause} {sort_dir}
    """
    
    rows = fetch_all(db, sql, query_params)
    return [{
        "productId": r["product_id"],
        "productName": r["product_name"],
        "printEdition": r.get("print_edition"),
        "bindingType": r.get("binding_type"),
        "size": r.get("size")
    } for r in rows]


def query_softcopies(db: Session, params: SoftcopyQueryParams) -> List[dict]:
    """Query softcopies with filtering and sorting - ALL in SQL"""
    where_clause = "1=1"
    query_params = {}
    
    if params.search:
        where_clause = "LOWER(p.name) LIKE LOWER(:search)"
        query_params["search"] = f"%{params.search}%"
    
    order_clause = "s.product_id"
    if params.sort_by == 'productName':
        order_clause = "p.name"
    elif params.sort_by == 'fileFormat':
        order_clause = "s.file_format"
    elif params.sort_by == 'productId':
        order_clause = "s.product_id"
    
    sort_dir = "DESC" if params.sort_dir == "desc" else "ASC"
    
    sql = f"""
        SELECT s.product_id, p.name AS product_name, 
               s.file_format, s.license_key
        FROM softcopy s
        JOIN product p ON p.product_id = s.product_id
        WHERE {where_clause}
        ORDER BY {order_clause} {sort_dir}
    """
    
    rows = fetch_all(db, sql, query_params)
    return [{
        "productId": r["product_id"],
        "productName": r["product_name"],
        "fileFormat": r["file_format"],
        "licenseKey": r.get("license_key")
    } for r in rows]
