from __future__ import annotations

from datetime import date
from typing import List, Mapping, Sequence

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.admin import AdminOrderItem, AdminOrderSummary, AdminProduct, UpsertProductRequest

_ADMIN_PRODUCT_SELECT = """
SELECT
    p.product_id,
    p.name,
    p.price,
    p.stock_quantity,
    b.publisher_name AS publisher,
    p.tax_id_number AS manufacturer,
    GROUP_CONCAT(DISTINCT pc.category) AS category_names,
    GROUP_CONCAT(DISTINCT CONCAT('Author #', ab.author_id)) AS author_names
FROM product p
LEFT JOIN book b ON b.product_id = p.product_id
LEFT JOIN product_category pc ON pc.product_id = p.product_id
LEFT JOIN author_book ab ON ab.product_id = p.product_id
"""

_ADMIN_PRODUCT_GROUP = """
GROUP BY
    p.product_id,
    p.name,
    p.price,
    p.stock_quantity,
    b.publisher_name,
    p.tax_id_number
"""


def _build_admin_product(row: Mapping[str, object]) -> AdminProduct:
    categories = str(row["category_names"]).split(",") if row["category_names"] else []
    authors = str(row["author_names"]).split(",") if row["author_names"] else []
    return AdminProduct(
        product_id=row["product_id"],
        name=row["name"],
        price=float(row["price"]),
        stock_quantity=row["stock_quantity"],
        publisher=row["publisher"],
        manufacturer=row["manufacturer"],
        categories=categories if categories != ["None"] else [],
        authors=authors if authors != ["None"] else [],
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


def _apply_categories(db: Session, product_id: int, categories: Sequence[str]) -> None:
    execute(db, "DELETE FROM product_category WHERE product_id = :product_id", {"product_id": product_id})
    for category in categories:
        execute(
            db,
            "INSERT INTO product_category (product_id, category) VALUES (:product_id, :category)",
            {"product_id": product_id, "category": category},
        )


def _apply_authors(db: Session, product_id: int, author_ids: Sequence[int]) -> None:
    execute(db, "DELETE FROM author_book WHERE product_id = :product_id", {"product_id": product_id})
    for author_id in author_ids:
        execute(
            db,
            "INSERT INTO author_book (product_id, author_id) VALUES (:product_id, :author_id)",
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
        if not payload.publisher_name:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publisher required")
        publication_date = date.fromisoformat(payload.publication_date) if payload.publication_date else None
        execute(
            db,
            """
            INSERT INTO book (product_id, isbn, publication_date, edition, publisher_name)
            VALUES (:product_id, :isbn, :publication_date, :edition, :publisher_name)
            """,
            {
                "product_id": product_id,
                "isbn": payload.isbn,
                "publication_date": publication_date,
                "edition": payload.edition,
                "publisher_name": payload.publisher_name,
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
                INSERT INTO softcopy (product_id, license, file_format)
                VALUES (:product_id, :license, :file_format)
                """,
                {
                    "product_id": product_id,
                    "license": payload.softcopy_license,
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
        if not payload.publisher_name:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publisher required")
        publication_date = date.fromisoformat(payload.publication_date) if payload.publication_date else None
        exists = fetch_one(db, "SELECT product_id FROM book WHERE product_id = :product_id", {"product_id": product_id})
        if exists:
            execute(
                db,
                """
                UPDATE book
                SET isbn = :isbn,
                    publication_date = :publication_date,
                    edition = :edition,
                    publisher_name = :publisher_name
                WHERE product_id = :product_id
                """,
                {
                    "isbn": payload.isbn,
                    "publication_date": publication_date,
                    "edition": payload.edition,
                    "publisher_name": payload.publisher_name,
                    "product_id": product_id,
                },
            )
        else:
            execute(
                db,
                """
                INSERT INTO book (product_id, isbn, publication_date, edition, publisher_name)
                VALUES (:product_id, :isbn, :publication_date, :edition, :publisher_name)
                """,
                {
                    "product_id": product_id,
                    "isbn": payload.isbn,
                    "publication_date": publication_date,
                    "edition": payload.edition,
                    "publisher_name": payload.publisher_name,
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
                    SET license = :license,
                        file_format = :file_format
                    WHERE product_id = :product_id
                    """,
                    {
                        "license": payload.softcopy_license,
                        "file_format": payload.softcopy_file_format,
                        "product_id": product_id,
                    },
                )
            else:
                execute(
                    db,
                    """
                    INSERT INTO softcopy (product_id, license, file_format)
                    VALUES (:product_id, :license, :file_format)
                    """,
                    {
                        "product_id": product_id,
                        "license": payload.softcopy_license,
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


def list_orders(db: Session) -> List[AdminOrderSummary]:
    orders = fetch_all(
        db,
        """
        SELECT
            co.order_id,
            co.order_status,
            co.order_date,
            co.customer_id,
            c.username AS customer_name,
            c.address AS customer_address
        FROM customer_order co
        LEFT JOIN customer c ON c.customer_id = co.customer_id
        WHERE co.order_status != 'Cart'
        ORDER BY co.order_date DESC
        """,
    )

    summaries: List[AdminOrderSummary] = []
    for order in orders:
        items = fetch_all(
            db,
            """
            SELECT
                oi.product_id,
                oi.quantity,
                p.name,
                p.price
            FROM order_item oi
            LEFT JOIN product p ON p.product_id = oi.product_id
            WHERE oi.order_id = :order_id
            """,
            {"order_id": order["order_id"]},
        )
        total = sum(item["quantity"] * float(item["price"] or 0) for item in items)
        payment = fetch_one(
            db,
            """
            SELECT
                p.payment_id,
                p.status,
                p.transaction_reference,
                op.provider AS online_provider,
                ip.invoice_id
            FROM payment p
            LEFT JOIN online_payment op ON op.payment_id = p.payment_id
            LEFT JOIN in_person_payment ip ON ip.payment_id = p.payment_id
            WHERE p.order_id = :order_id
            ORDER BY p.payment_id DESC
            LIMIT 1
            """,
            {"order_id": order["order_id"]},
        )
        shipping = fetch_one(
            db,
            """
            SELECT address, method
            FROM shipping_record
            WHERE order_id = :order_id
            ORDER BY delivery_id DESC
            LIMIT 1
            """,
            {"order_id": order["order_id"]},
        )
        payment_provider = None
        payment_bank = None
        payment_status = None
        payment_reference = None
        if payment:
            payment_status = payment["status"]
            payment_reference = payment["transaction_reference"]
            if payment["online_provider"]:
                payment_provider = "VNPAY"
                payment_bank = payment["online_provider"]
            elif payment["invoice_id"]:
                payment_provider = "In Person"
        summaries.append(
            AdminOrderSummary(
                order_id=order["order_id"],
                order_status=payment_status or order["order_status"],
                order_date=order["order_date"].isoformat() if order["order_date"] else None,
                customer_name=order["customer_name"] or "Customer",
                customer_email=None,
                customer_address=order["customer_address"],
                total=round(total, 2),
                payment_status=payment_status,
                payment_provider=payment_provider,
                payment_reference=payment_reference,
                payment_bank=payment_bank,
                shipping_address=shipping["address"] if shipping else order["customer_address"],
                shipping_method=shipping["method"] if shipping else None,
                items=[
                    AdminOrderItem(
                        product_id=item["product_id"],
                        name=item["name"] or f"Product #{item['product_id']}",
                        quantity=item["quantity"],
                        price=float(item["price"] or 0),
                    )
                    for item in items
                ],
            )
        )
    return summaries
