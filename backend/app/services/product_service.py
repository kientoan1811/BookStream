"""Product management service - handles books and non-books CRUD operations."""
from __future__ import annotations

from datetime import date
from typing import List, Mapping, Sequence

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.admin import AdminProduct, UpsertProductRequest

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
LEFT JOIN book_author ba ON ba.book_id = p.product_id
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
    execute(db, "DELETE FROM book_author WHERE book_id = :product_id", {"product_id": product_id})
    for author_id in author_ids:
        execute(
            db,
            "INSERT INTO book_author (book_id, author_id) VALUES (:product_id, :author_id)",
            {"product_id": product_id, "author_id": author_id},
        )


def create_product(db: Session, payload: UpsertProductRequest) -> AdminProduct:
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
