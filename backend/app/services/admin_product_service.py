"""Product management service - handles books and non-books CRUD operations."""
from __future__ import annotations

from datetime import date
from typing import List, Mapping, Sequence

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..utils.formatting import format_currency_vnd
from ..views.admin import AdminProduct, UpsertProductRequest, ProductQueryParams

# Using get_sold_a_product_type SQL function for accurate sold quantity calculation
_ADMIN_PRODUCT_SELECT = """
SELECT
    p.product_id,
    p.name,
    p.price,
    p.stock_quantity,
    p.tax_id_number,
    CASE
      WHEN b.product_id IS NOT NULL THEN 'book'
      WHEN nb.product_id IS NOT NULL THEN 'non_book'
      ELSE 'product'
    END AS product_type,
    pub.name AS publisher,
    m.company_name AS manufacturer,
    nb.item_type AS non_book_type,
    nb.material AS non_book_material,
    nb.brand AS non_book_brand,
    GROUP_CONCAT(DISTINCT pc.category) AS category_names,
    GROUP_CONCAT(DISTINCT a.full_name) AS author_names,
    get_sold_a_product_type(p.product_id) AS sold_quantity
FROM product p
LEFT JOIN book b ON b.product_id = p.product_id
LEFT JOIN publisher pub ON pub.publisher_id = b.publisher_id
LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
LEFT JOIN non_book nb ON nb.product_id = p.product_id
LEFT JOIN product_category pc ON pc.product_id = p.product_id
LEFT JOIN book_author ba ON ba.product_id = p.product_id
LEFT JOIN authors a ON a.author_id = ba.author_id
"""

_ADMIN_PRODUCT_GROUP = """
GROUP BY
    p.product_id,
    p.name,
    p.price,
    p.stock_quantity,
    p.tax_id_number,
    product_type,
    pub.name,
    m.company_name,
    nb.item_type,
    nb.material,
    nb.brand
"""


def _build_admin_product(row: Mapping[str, object]) -> AdminProduct:
    categories = str(row["category_names"]).split(",") if row["category_names"] else []
    authors = str(row["author_names"]).split(",") if row["author_names"] else []
    quantity = row["stock_quantity"]
    product_type = row.get("product_type")
    sold = row.get("sold_quantity") or 0
    status_label = "ok"
    try:
        qty_value = int(quantity)
    except Exception:
        qty_value = 0
    if qty_value == 0:
        status_label = "out_of_stock"
    elif qty_value < 10:
        status_label = "low_stock"
    return AdminProduct(
        product_id=row["product_id"],
        name=row["name"],
        price=float(row["price"]),
        stock_quantity=row["stock_quantity"],
        product_type=product_type,
        publisher=row["publisher"],
        manufacturer=row["manufacturer"],
        tax_id_number=row.get("tax_id_number"),
        non_book_type=row.get("non_book_type"),
        non_book_brand=row.get("non_book_brand"),
        non_book_material=row.get("non_book_material"),
        categories=categories if categories != ["None"] else [],
        authors=authors if authors != ["None"] else [],
        stock_status=status_label,
        sold=int(sold),
    )


def _fetch_admin_product(db: Session, product_id: int) -> AdminProduct:
    row = fetch_one(
        db,
        f"""{_ADMIN_PRODUCT_SELECT}
        WHERE p.product_id = :product_id
        {_ADMIN_PRODUCT_GROUP}
        """,
        {"product_id": product_id},
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return _build_admin_product(row)


def list_products(db: Session) -> List[AdminProduct]:
    rows = fetch_all(db, f"{_ADMIN_PRODUCT_SELECT} {_ADMIN_PRODUCT_GROUP}")
    return [_build_admin_product(row) for row in rows]


def list_books(db: Session) -> List[AdminProduct]:
    rows = fetch_all(db, f"{_ADMIN_PRODUCT_SELECT} WHERE b.product_id IS NOT NULL {_ADMIN_PRODUCT_GROUP}")
    return [_build_admin_product(row) for row in rows]


def list_non_books(db: Session) -> List[AdminProduct]:
    rows = fetch_all(db, f"{_ADMIN_PRODUCT_SELECT} WHERE nb.product_id IS NOT NULL {_ADMIN_PRODUCT_GROUP}")
    return [_build_admin_product(row) for row in rows]


def _apply_categories(db: Session, product_id: int, categories: Sequence[str]) -> None:
    execute(db, "DELETE FROM product_category WHERE product_id = :product_id", {"product_id": product_id})
    for category in categories:
        execute(
            db,
            "INSERT INTO product_category (product_id, category) VALUES (:product_id, :category)",
            {"product_id": product_id, "category": category},
        )


def _apply_authors(db: Session, product_id: int, author_ids: Sequence[int]) -> None:
    execute(db, "DELETE FROM book_author WHERE product_id = :product_id", {"product_id": product_id})
    for author_id in author_ids:
        execute(
            db,
            "INSERT INTO book_author (product_id, author_id) VALUES (:product_id, :author_id)",
            {"product_id": product_id, "author_id": author_id},
        )


def create_product(db: Session, payload: UpsertProductRequest) -> AdminProduct:
    # Validate required fields per schema
    if not payload.tax_id_number:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Manufacturer is required")
    
    # Validate price must be greater than 0
    if payload.price is None or payload.price <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Price must be greater than 0"
        )
    
    # Validate stock quantity must be non-negative
    if payload.stock_quantity is None or payload.stock_quantity < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Stock quantity cannot be negative"
        )
    
    if payload.product_type == "book":
        if not payload.isbn:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ISBN is required for books")
        if not payload.author_ids or len(payload.author_ids) == 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one author is required for books")
        if not payload.is_hardcopy and not payload.has_softcopy:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one format (Hardcopy or Softcopy) is required for books")
        
        # Validate publication date is not in the future
        if payload.publication_date:
            try:
                pub_date = date.fromisoformat(payload.publication_date)
                if pub_date > date.today():
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Publication date cannot be in the future"
                    )
            except ValueError:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid publication date format"
                )
        
        # Validate hardcopy fields if enabled
        if payload.is_hardcopy:
            if not payload.hardcopy_print_edition:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Print Edition is required for Hardcopy format")
            if not payload.hardcopy_size:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Size is required for Hardcopy format")
            if not payload.hardcopy_binding:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Binding Type is required for Hardcopy format")
        # Validate softcopy fields if enabled
        if payload.has_softcopy:
            if not payload.softcopy_file_format:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File Format is required for Softcopy format")
            if not payload.softcopy_license_key:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="License Key is required for Softcopy format")
    else:
        # Non-book validations
        if not payload.non_book_brand:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Brand is required for non-books")
        if not payload.non_book_material:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Material is required for non-books")
    # Validate categories
    if not payload.categories or len(payload.categories) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one category is required")
    
    result = execute(
        db,
        """
        INSERT INTO product (name, description, price, stock_quantity, tax_id_number)
        VALUES (:name, :description, :price, :stock_quantity, :tax_id_number)
        """,
        {
            "name": payload.name,
            "description": payload.description,
            "price": payload.price,
            "stock_quantity": payload.stock_quantity,
            "tax_id_number": payload.tax_id_number,
        },
    )
    product_id = int(result.lastrowid)

    if payload.product_type == "book":
        if not payload.publisher_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publisher required")
        publication_date = date.fromisoformat(payload.publication_date) if payload.publication_date else date.today()
        execute(
            db,
            """
            INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id)
            VALUES (:product_id, :isbn, :publication_date, :edition, :publisher_id)
            """,
            {
                "product_id": product_id,
                "isbn": payload.isbn,
                "publication_date": publication_date,
                "edition": payload.edition,
                "publisher_id": payload.publisher_id,
            },
        )
        if payload.is_hardcopy:
            execute(
                db,
                """
                INSERT INTO hardcopy (product_id, binding_type, size, print_edition)
                VALUES (:product_id, :binding_type, :size, :print_edition)
                """,
                {
                    "product_id": product_id,
                    "binding_type": payload.hardcopy_binding,
                    "size": payload.hardcopy_size,
                    "print_edition": payload.hardcopy_print_edition,
                },
            )
        if payload.has_softcopy:
            execute(
                db,
                """
                INSERT INTO softcopy (product_id, license_key, file_format)
                VALUES (:product_id, :license_key, :file_format)
                """,
                {
                    "product_id": product_id,
                    "license_key": payload.softcopy_license_key,
                    "file_format": payload.softcopy_file_format,
                },
            )
        _apply_authors(db, product_id, payload.author_ids)
    else:
        execute(
            db,
            """
            INSERT INTO non_book (product_id, item_type, material, brand)
            VALUES (:product_id, :item_type, :material, :brand)
            """,
            {
                "product_id": product_id,
                "item_type": payload.non_book_type,
                "material": payload.non_book_material,
                "brand": payload.non_book_brand,
            },
        )

    _apply_categories(db, product_id, payload.categories)
    db.commit()
    return _fetch_admin_product(db, product_id)


def update_product(db: Session, product_id: int, payload: UpsertProductRequest) -> AdminProduct:
    # Validate required fields per schema
    if not payload.tax_id_number:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Manufacturer is required")
    
    # Validate price must be greater than 0
    if payload.price is None or payload.price <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Price must be greater than 0"
        )
    
    # Validate stock quantity must be non-negative
    if payload.stock_quantity is None or payload.stock_quantity < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Stock quantity cannot be negative"
        )
    
    if payload.product_type == "book":
        if not payload.isbn:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ISBN is required for books")
        if not payload.author_ids or len(payload.author_ids) == 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one author is required for books")
        if not payload.is_hardcopy and not payload.has_softcopy:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one format (Hardcopy or Softcopy) is required for books")
        
        # Validate publication date is not in the future
        if payload.publication_date:
            try:
                pub_date = date.fromisoformat(payload.publication_date)
                if pub_date > date.today():
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Publication date cannot be in the future"
                    )
            except ValueError:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid publication date format"
                )
        
        # Validate hardcopy fields if enabled
        if payload.is_hardcopy:
            if not payload.hardcopy_print_edition:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Print Edition is required for Hardcopy format")
            if not payload.hardcopy_size:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Size is required for Hardcopy format")
            if not payload.hardcopy_binding:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Binding Type is required for Hardcopy format")
        # Validate softcopy fields if enabled
        if payload.has_softcopy:
            if not payload.softcopy_file_format:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File Format is required for Softcopy format")
            if not payload.softcopy_license_key:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="License Key is required for Softcopy format")
    else:
        # Non-book validations
        if not payload.non_book_brand:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Brand is required for non-books")
        if not payload.non_book_material:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Material is required for non-books")
    # Validate categories
    if not payload.categories or len(payload.categories) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one category is required")
    
    product = fetch_one(
        db,
        "SELECT product_id FROM product WHERE product_id = :product_id",
        {"product_id": product_id},
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    execute(
        db,
        """
        UPDATE product
        SET name = :name,
            description = :description,
            price = :price,
            stock_quantity = :stock_quantity,
            tax_id_number = :tax_id_number
        WHERE product_id = :product_id
        """,
        {
            "name": payload.name,
            "description": payload.description,
            "price": payload.price,
            "stock_quantity": payload.stock_quantity,
            "tax_id_number": payload.tax_id_number,
            "product_id": product_id,
        },
    )

    if payload.product_type == "book":
        if not payload.publisher_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publisher required")
        publication_date = date.fromisoformat(payload.publication_date) if payload.publication_date else date.today()
        exists = fetch_one(db, "SELECT product_id FROM book WHERE product_id = :product_id", {"product_id": product_id})
        if exists:
            execute(
                db,
                """
                UPDATE book
                SET isbn = :isbn,
                    publication_date = :publication_date,
                    edition = :edition,
                    publisher_id = :publisher_id
                WHERE product_id = :product_id
                """,
                {
                    "isbn": payload.isbn,
                    "publication_date": publication_date,
                    "edition": payload.edition,
                    "publisher_id": payload.publisher_id,
                    "product_id": product_id,
                },
            )
        else:
            execute(
                db,
                """
                INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id)
                VALUES (:product_id, :isbn, :publication_date, :edition, :publisher_id)
                """,
                {
                    "product_id": product_id,
                    "isbn": payload.isbn,
                    "publication_date": publication_date,
                    "edition": payload.edition,
                    "publisher_id": payload.publisher_id,
                },
            )
        if payload.is_hardcopy:
            hardcopy = fetch_one(
                db, "SELECT product_id FROM hardcopy WHERE product_id = :product_id", {"product_id": product_id}
            )
            if hardcopy:
                execute(
                    db,
                    """
                    UPDATE hardcopy
                    SET binding_type = :binding_type,
                        size = :size,
                        print_edition = :print_edition
                    WHERE product_id = :product_id
                    """,
                    {
                        "binding_type": payload.hardcopy_binding,
                        "size": payload.hardcopy_size,
                        "print_edition": payload.hardcopy_print_edition,
                        "product_id": product_id,
                    },
                )
            else:
                execute(
                    db,
                    """
                    INSERT INTO hardcopy (product_id, binding_type, size, print_edition)
                    VALUES (:product_id, :binding_type, :size, :print_edition)
                    """,
                    {
                        "product_id": product_id,
                        "binding_type": payload.hardcopy_binding,
                        "size": payload.hardcopy_size,
                        "print_edition": payload.hardcopy_print_edition,
                    },
                )
        if payload.has_softcopy:
            softcopy = fetch_one(
                db, "SELECT product_id FROM softcopy WHERE product_id = :product_id", {"product_id": product_id}
            )
            if softcopy:
                execute(
                    db,
                    """
                    UPDATE softcopy
                    SET license_key = :license_key,
                        file_format = :file_format
                    WHERE product_id = :product_id
                    """,
                    {
                        "license_key": payload.softcopy_license_key,
                        "file_format": payload.softcopy_file_format,
                        "product_id": product_id,
                    },
                )
            else:
                execute(
                    db,
                    """
                    INSERT INTO softcopy (product_id, license_key, file_format)
                    VALUES (:product_id, :license_key, :file_format)
                    """,
                    {
                        "product_id": product_id,
                        "license_key": payload.softcopy_license_key,
                        "file_format": payload.softcopy_file_format,
                    },
                )
        _apply_authors(db, product_id, payload.author_ids)
    else:
        exists = fetch_one(
            db, "SELECT product_id FROM non_book WHERE product_id = :product_id", {"product_id": product_id}
        )
        if exists:
            execute(
                db,
                """
                UPDATE non_book
                SET item_type = :item_type,
                    material = :material,
                    brand = :brand
                WHERE product_id = :product_id
                """,
                {
                    "item_type": payload.non_book_type,
                    "material": payload.non_book_material,
                    "brand": payload.non_book_brand,
                    "product_id": product_id,
                },
            )
        else:
            execute(
                db,
                """
                INSERT INTO non_book (product_id, item_type, material, brand)
                VALUES (:product_id, :item_type, :material, :brand)
                """,
                {
                    "product_id": product_id,
                    "item_type": payload.non_book_type,
                    "material": payload.non_book_material,
                    "brand": payload.non_book_brand,
                },
            )
    _apply_categories(db, product_id, payload.categories)
    db.commit()
    return _fetch_admin_product(db, product_id)


def delete_product(db: Session, product_id: int) -> None:
    product = fetch_one(
        db, "SELECT product_id FROM product WHERE product_id = :product_id", {"product_id": product_id}
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    execute(db, "DELETE FROM product WHERE product_id = :product_id", {"product_id": product_id})
    db.commit()


# =============================================================================
# PRODUCT QUERY FUNCTIONS (filtering/sorting/searching)
# =============================================================================

def query_books(db: Session, params: ProductQueryParams) -> List[dict]:
    """
    Query books with filtering, searching, and sorting.
    ALL logic handled in SQL/backend.
    """
    where_clauses = ["b.product_id IS NOT NULL"]
    query_params = {}
    
    if params.search:
        where_clauses.append("LOWER(p.name) LIKE LOWER(:search)")
        query_params["search"] = f"%{params.search}%"
    
    if params.category:
        where_clauses.append("""
            EXISTS (
                SELECT 1 FROM product_category pc2 
                WHERE pc2.product_id = p.product_id 
                AND LOWER(pc2.category) LIKE LOWER(:category)
            )
        """)
        query_params["category"] = f"%{params.category}%"
    
    stock_filter_sql = ""
    if params.stock_filter == 'in':
        stock_filter_sql = "HAVING stock_status NOT IN ('out_of_stock', 'low_stock')"
    elif params.stock_filter == 'low':
        stock_filter_sql = "HAVING stock_status = 'low_stock'"
    elif params.stock_filter == 'out':
        stock_filter_sql = "HAVING stock_status = 'out_of_stock'"
    
    sort_column = {
        'name': 'p.name',
        'price': 'p.price',
        'stock': 'p.stock_quantity',
        'sold': 'sold_quantity'
    }.get(params.sort_by, 'p.name')
    
    sort_direction = 'DESC' if params.sort_dir == 'desc' else 'ASC'
    
    sql = f"""
        SELECT
            p.product_id,
            p.name,
            p.description,
            p.price,
            p.stock_quantity,
            p.tax_id_number,
            'book' AS product_type,
            b.isbn,
            b.publication_date,
            b.publisher_id,
            b.edition,
            pub.name AS publisher,
            m.company_name AS manufacturer,
            GROUP_CONCAT(DISTINCT pc.category) AS category_names,
            GROUP_CONCAT(DISTINCT a.full_name) AS author_names,
            GROUP_CONCAT(DISTINCT a.author_id) AS author_ids,
            COALESCE(get_sold_a_product_type(p.product_id), 0) AS sold_quantity,
            CASE
                WHEN p.stock_quantity = 0 THEN 'out_of_stock'
                WHEN p.stock_quantity < 10 THEN 'low_stock'
                ELSE 'ok'
            END AS stock_status,
            CONCAT(FORMAT(p.price, 0), ' ₫') AS price_formatted,
            -- Hardcopy info
            CASE WHEN hc.product_id IS NOT NULL THEN 1 ELSE 0 END AS has_hardcopy,
            hc.print_edition AS hardcopy_print_edition,
            hc.size AS hardcopy_size,
            hc.binding_type AS hardcopy_binding,
            -- Softcopy info
            CASE WHEN sc.product_id IS NOT NULL THEN 1 ELSE 0 END AS has_softcopy,
            sc.file_format AS softcopy_file_format,
            sc.license_key AS softcopy_license_key
        FROM product p
        JOIN book b ON b.product_id = p.product_id
        LEFT JOIN publisher pub ON pub.publisher_id = b.publisher_id
        LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
        LEFT JOIN product_category pc ON pc.product_id = p.product_id
        LEFT JOIN book_author ba ON ba.product_id = p.product_id
        LEFT JOIN authors a ON a.author_id = ba.author_id
        LEFT JOIN hardcopy hc ON hc.product_id = p.product_id
        LEFT JOIN softcopy sc ON sc.product_id = p.product_id
        WHERE {' AND '.join(where_clauses)}
        GROUP BY p.product_id, p.name, p.description, p.price, p.stock_quantity, p.tax_id_number,
                 b.isbn, b.publication_date, b.publisher_id, b.edition,
                 pub.name, m.company_name, hc.product_id, hc.print_edition, hc.size, hc.binding_type,
                 sc.product_id, sc.file_format, sc.license_key
        {stock_filter_sql}
        ORDER BY {sort_column} {sort_direction}
    """
    
    rows = fetch_all(db, sql, query_params)
    return [_build_query_product_dict(row) for row in rows]


def query_non_books(db: Session, params: ProductQueryParams) -> List[dict]:
    """
    Query non-books with filtering, searching, and sorting.
    ALL logic handled in SQL/backend.
    """
    where_clauses = ["nb.product_id IS NOT NULL"]
    query_params = {}
    
    if params.search:
        where_clauses.append("LOWER(p.name) LIKE LOWER(:search)")
        query_params["search"] = f"%{params.search}%"
    
    if params.category:
        where_clauses.append("""
            EXISTS (
                SELECT 1 FROM product_category pc2 
                WHERE pc2.product_id = p.product_id 
                AND LOWER(pc2.category) LIKE LOWER(:category)
            )
        """)
        query_params["category"] = f"%{params.category}%"
    
    stock_filter_sql = ""
    if params.stock_filter == 'in':
        stock_filter_sql = "HAVING stock_status NOT IN ('out_of_stock', 'low_stock')"
    elif params.stock_filter == 'low':
        stock_filter_sql = "HAVING stock_status = 'low_stock'"
    elif params.stock_filter == 'out':
        stock_filter_sql = "HAVING stock_status = 'out_of_stock'"
    
    sort_column = {
        'name': 'p.name',
        'price': 'p.price',
        'stock': 'p.stock_quantity',
        'sold': 'sold_quantity'
    }.get(params.sort_by, 'p.name')
    
    sort_direction = 'DESC' if params.sort_dir == 'desc' else 'ASC'
    
    sql = f"""
        SELECT
            p.product_id,
            p.name,
            p.price,
            p.stock_quantity,
            p.tax_id_number,
            'non_book' AS product_type,
            m.company_name AS manufacturer,
            nb.item_type AS non_book_type,
            nb.material AS non_book_material,
            nb.brand AS non_book_brand,
            GROUP_CONCAT(DISTINCT pc.category) AS category_names,
            COALESCE(get_sold_a_product_type(p.product_id), 0) AS sold_quantity,
            CASE
                WHEN p.stock_quantity = 0 THEN 'out_of_stock'
                WHEN p.stock_quantity < 10 THEN 'low_stock'
                ELSE 'ok'
            END AS stock_status,
            CONCAT(FORMAT(p.price, 0), ' ₫') AS price_formatted
        FROM product p
        JOIN non_book nb ON nb.product_id = p.product_id
        LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
        LEFT JOIN product_category pc ON pc.product_id = p.product_id
        WHERE {' AND '.join(where_clauses)}
        GROUP BY p.product_id, p.name, p.price, p.stock_quantity, p.tax_id_number,
                 m.company_name, nb.item_type, nb.material, nb.brand
        {stock_filter_sql}
        ORDER BY {sort_column} {sort_direction}
    """
    
    rows = fetch_all(db, sql, query_params)
    return [_build_query_product_dict(row) for row in rows]


def _build_query_product_dict(row: dict) -> dict:
    """Build a product dictionary with all necessary fields for query results"""
    categories = str(row.get("category_names") or "").split(",") if row.get("category_names") else []
    authors = str(row.get("author_names") or "").split(",") if row.get("author_names") else []
    author_ids_str = str(row.get("author_ids") or "").split(",") if row.get("author_ids") else []
    author_ids = [int(aid) for aid in author_ids_str if aid and aid.isdigit()]
    
    result = {
        "productId": row["product_id"],
        "name": row["name"],
        "description": row.get("description") or "",
        "price": float(row["price"]),
        "priceFormatted": format_currency_vnd(float(row["price"])),
        "stockQuantity": row["stock_quantity"],
        "productType": row.get("product_type"),
        "publisher": row.get("publisher"),
        "publisherId": row.get("publisher_id"),
        "manufacturer": row.get("manufacturer"),
        "taxIdNumber": row.get("tax_id_number"),
        "isbn": row.get("isbn") or "",
        "publicationDate": str(row.get("publication_date") or "") if row.get("publication_date") else "",
        "edition": row.get("edition") or "",
        "nonBookType": row.get("non_book_type"),
        "nonBookBrand": row.get("non_book_brand"),
        "nonBookMaterial": row.get("non_book_material"),
        "categories": [c for c in categories if c and c != "None"],
        "authors": [a for a in authors if a and a != "None"],
        "authorIds": author_ids,
        "stockStatus": row.get("stock_status", "ok"),
        "sold": int(row.get("sold_quantity") or 0),
    }
    
    # Add hardcopy info if available
    if row.get("has_hardcopy"):
        result["hasHardcopy"] = True
        result["hardcopyPrintEdition"] = row.get("hardcopy_print_edition")
        result["hardcopySize"] = row.get("hardcopy_size")
        result["hardcopyBinding"] = row.get("hardcopy_binding")
    else:
        result["hasHardcopy"] = False
    
    # Add softcopy info if available
    if row.get("has_softcopy"):
        result["hasSoftcopy"] = True
        result["softcopyFileFormat"] = row.get("softcopy_file_format")
        result["softcopyLicenseKey"] = row.get("softcopy_license_key")
    else:
        result["hasSoftcopy"] = False
    
    return result
