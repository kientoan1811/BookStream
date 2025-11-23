from __future__ import annotations

from datetime import date
from typing import List, Mapping, Sequence

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..core.security import get_password_hash
from ..db.sql_utils import execute, fetch_all, fetch_one
from ..views.admin import AdminOrderItem, AdminOrderSummary, AdminProduct, UpsertProductRequest
from ..views.customer_admin import AdminCustomerResponse
from ..views.review import ReviewModerationResponse
from ..views.staff import StaffCreateRequest, StaffResponse, StaffUpdateRequest
from ..views.voucher import VoucherCreateRequest, VoucherResponse, VoucherUpdateRequest

_ADMIN_PRODUCT_SELECT = """
SELECT
    p.product_id,
    p.name,
    p.price,
    p.stock_quantity,
    pub.name AS publisher,
    m.company_name AS manufacturer,
    GROUP_CONCAT(DISTINCT pc.category) AS category_names,
    GROUP_CONCAT(DISTINCT a.full_name) AS author_names
FROM product p
LEFT JOIN book b ON b.product_id = p.product_id
LEFT JOIN publisher pub ON pub.publisher_id = b.publisher_id
LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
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
    pub.name,
    m.company_name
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


def list_orders(db: Session) -> List[AdminOrderSummary]:
    orders = fetch_all(
        db,
        """
        SELECT
            co.order_id,
            co.order_status,
            co.order_date,
            co.customer_id,
            c.full_name AS customer_name,
            c.email AS customer_email,
            c.default_address AS customer_address
        FROM customer_order co
        LEFT JOIN customer c ON c.customer_id = co.customer_id
        ORDER BY co.order_date DESC
        """,
    )

    summaries: List[AdminOrderSummary] = []
    for order in orders:
        items = fetch_all(
            db,
            """
            SELECT
                op.product_id,
                op.quantity,
                p.name,
                p.price
            FROM order_product op
            LEFT JOIN product p ON p.product_id = op.product_id
            WHERE op.order_id = :order_id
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
            """,
            {"order_id": order["order_id"]},
        )
        shipping = fetch_one(
            db,
            """
            SELECT address, method
            FROM shipping_record
            WHERE order_id = :order_id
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
        order_date = order["order_date"]
        if hasattr(order_date, "date"):
            order_date = order_date.date()
        summaries.append(
            AdminOrderSummary(
                order_id=order["order_id"],
                order_status=payment_status or order["order_status"],
                order_date=order_date,
                customer_name=order["customer_name"] or "Customer",
                customer_email=order["customer_email"],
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


def update_order_status(db: Session, order_id: int, status_value: str) -> AdminOrderSummary:
    allowed = {"Pending", "Processing", "Completed", "Cancelled"}
    normalized = status_value.title()
    if normalized not in allowed:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status")
    exists = fetch_one(db, "SELECT order_id FROM customer_order WHERE order_id = :order_id", {"order_id": order_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    execute(
        db,
        "UPDATE customer_order SET order_status = :status WHERE order_id = :order_id",
        {"status": normalized, "order_id": order_id},
    )
    execute(
        db,
        """
        UPDATE payment
        SET status = CASE
            WHEN :status = 'Cancelled' THEN 'Failed'
            WHEN :status = 'Completed' THEN 'Completed'
            ELSE status
        END
        WHERE order_id = :order_id
        """,
        {"status": normalized, "order_id": order_id},
    )
    db.commit()
    refreshed = fetch_one(
        db,
        """
        SELECT
            co.order_id,
            co.order_status,
            co.order_date,
            co.customer_id,
            c.full_name AS customer_name,
            c.email AS customer_email,
            c.default_address AS customer_address
        FROM customer_order co
        LEFT JOIN customer c ON c.customer_id = co.customer_id
        WHERE co.order_id = :order_id
        """,
        {"order_id": order_id},
    )
    if not refreshed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found after update")
    items = fetch_all(
        db,
        """
            SELECT
                op.product_id,
                op.quantity,
                p.name,
                p.price
            FROM order_product op
            LEFT JOIN product p ON p.product_id = op.product_id
            WHERE op.order_id = :order_id
            """,
            {"order_id": order_id},
    )
    total = sum(item["quantity"] * float(item["price"] or 0) for item in items)
    return AdminOrderSummary(
        order_id=refreshed["order_id"],
        order_status=normalized,
        order_date=refreshed["order_date"].isoformat() if refreshed["order_date"] else None,
        customer_name=refreshed["customer_name"] or "Customer",
        customer_email=refreshed["customer_email"],
        customer_address=refreshed["customer_address"],
        total=round(total, 2),
        payment_status=None,
        payment_provider=None,
        payment_reference=None,
        payment_bank=None,
        shipping_address=None,
        shipping_method=None,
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


def list_vouchers(db: Session) -> List[VoucherResponse]:
    rows = fetch_all(
        db,
        """
        SELECT voucher_id, code, expiration_date, discount_percentage, date_issued
        FROM voucher
        ORDER BY voucher_id DESC
        """,
    )
    return [
        VoucherResponse(
            voucher_id=row["voucher_id"],
            code=row["code"],
            expiration_date=row["expiration_date"],
            discount_percentage=float(row["discount_percentage"] or 0),
            date_issued=row["date_issued"],
        )
        for row in rows
    ]


def create_voucher(db: Session, payload: VoucherCreateRequest) -> VoucherResponse:
    result = execute(
        db,
        """
        INSERT INTO voucher (code, expiration_date, discount_percentage, date_issued)
        VALUES (:code, :expiration_date, :discount_percentage, :date_issued)
        """,
        {
            "code": payload.code,
            "expiration_date": payload.expiration_date,
            "discount_percentage": payload.discount_percentage,
            "date_issued": payload.date_issued,
        },
    )
    db.commit()
    voucher_id = int(result.lastrowid)
    row = fetch_one(
        db,
        "SELECT voucher_id, code, expiration_date, discount_percentage, date_issued FROM voucher WHERE voucher_id = :voucher_id",
        {"voucher_id": voucher_id},
    )
    return VoucherResponse(
        voucher_id=voucher_id,
        code=row["code"] if row else payload.code,
        expiration_date=row["expiration_date"] if row else payload.expiration_date,
        discount_percentage=float(row["discount_percentage"] or payload.discount_percentage),
        date_issued=row["date_issued"] if row else payload.date_issued,
    )


def update_voucher(db: Session, voucher_id: int, payload: VoucherUpdateRequest) -> VoucherResponse:
    exists = fetch_one(db, "SELECT voucher_id FROM voucher WHERE voucher_id = :voucher_id", {"voucher_id": voucher_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher not found")
    execute(
        db,
        """
        UPDATE voucher
        SET code = COALESCE(:code, code),
            expiration_date = COALESCE(:expiration_date, expiration_date),
            discount_percentage = COALESCE(:discount_percentage, discount_percentage),
            date_issued = COALESCE(:date_issued, date_issued)
        WHERE voucher_id = :voucher_id
        """,
        {
            "code": payload.code,
            "expiration_date": payload.expiration_date,
            "discount_percentage": payload.discount_percentage,
            "date_issued": payload.date_issued,
            "voucher_id": voucher_id,
        },
    )
    db.commit()
    row = fetch_one(
        db,
        "SELECT voucher_id, code, expiration_date, discount_percentage, date_issued FROM voucher WHERE voucher_id = :voucher_id",
        {"voucher_id": voucher_id},
    )
    return VoucherResponse(
        voucher_id=voucher_id,
        code=row["code"],
        expiration_date=row["expiration_date"],
        discount_percentage=float(row["discount_percentage"] or 0),
        date_issued=row["date_issued"],
    )


def delete_voucher(db: Session, voucher_id: int) -> None:
    exists = fetch_one(db, "SELECT voucher_id FROM voucher WHERE voucher_id = :voucher_id", {"voucher_id": voucher_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher not found")
    execute(db, "DELETE FROM customer_voucher WHERE voucher_id = :voucher_id", {"voucher_id": voucher_id})
    execute(db, "DELETE FROM voucher WHERE voucher_id = :voucher_id", {"voucher_id": voucher_id})
    db.commit()


def list_staff(db: Session) -> List[StaffResponse]:
    rows = fetch_all(db, "SELECT staff_id, username, email, full_name, role, salary FROM staff ORDER BY staff_id DESC")
    return [
        StaffResponse(
            staff_id=row["staff_id"],
            username=row["username"],
            email=row["email"],
            full_name=row["full_name"],
            role=row["role"],
            salary=float(row["salary"] or 0),
        )
        for row in rows
    ]


def create_staff(db: Session, payload: StaffCreateRequest) -> StaffResponse:
    existing = fetch_one(
        db,
        "SELECT staff_id FROM staff WHERE username = :username OR email = :email OR staff_id = :staff_id",
        {"username": payload.username, "email": payload.email, "staff_id": payload.staff_id},
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Staff already exists")
    result = execute(
        db,
        """
        INSERT INTO staff (staff_id, full_name, username, email, password_hash, role, salary)
        VALUES (:staff_id, :full_name, :username, :email, :password_hash, :role, :salary)
        """,
        {
            "staff_id": payload.staff_id,
            "full_name": payload.full_name,
            "username": payload.username,
            "email": payload.email,
            "password_hash": get_password_hash(payload.password),
            "role": payload.role,
            "salary": payload.salary,
        },
    )
    db.commit()
    return StaffResponse(
        staff_id=payload.staff_id,
        username=payload.username,
        email=payload.email,
        full_name=payload.full_name,
        role=payload.role,
        salary=payload.salary,
    )


def update_staff(db: Session, staff_id: str, payload: StaffUpdateRequest) -> StaffResponse:
    staff = fetch_one(
        db, "SELECT staff_id, username, email, full_name, role, salary FROM staff WHERE staff_id = :staff_id", {"staff_id": staff_id}
    )
    if not staff:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
    execute(
        db,
        """
        UPDATE staff
        SET email = COALESCE(:email, email),
            full_name = COALESCE(:full_name, full_name),
            role = COALESCE(:role, role),
            salary = COALESCE(:salary, salary),
            password_hash = COALESCE(:password_hash, password_hash)
        WHERE staff_id = :staff_id
        """,
        {
            "email": payload.email,
            "full_name": payload.full_name,
            "role": payload.role,
            "salary": payload.salary,
            "password_hash": get_password_hash(payload.password) if payload.password else None,
            "staff_id": staff_id,
        },
    )
    db.commit()
    updated = fetch_one(
        db, "SELECT staff_id, username, email, full_name, role, salary FROM staff WHERE staff_id = :staff_id", {"staff_id": staff_id}
    )
    return StaffResponse(
        staff_id=updated["staff_id"],
        username=updated["username"],
        email=updated["email"],
        full_name=updated["full_name"],
        role=updated["role"],
        salary=float(updated["salary"] or 0),
    )


def delete_staff(db: Session, staff_id: str) -> None:
    exists = fetch_one(db, "SELECT staff_id FROM staff WHERE staff_id = :staff_id", {"staff_id": staff_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
    execute(db, "DELETE FROM staff WHERE staff_id = :staff_id", {"staff_id": staff_id})
    db.commit()


def list_reviews(db: Session) -> List[ReviewModerationResponse]:
    rows = fetch_all(
        db,
        """
        SELECT
            r.review_id,
            r.rating,
            r.review_date,
            r.content,
            c.full_name AS customer_name,
            p.name AS book_name,
            r.product_id,
            r.order_id
        FROM review r
        JOIN customer c ON c.customer_id = r.customer_id
        JOIN product p ON p.product_id = r.product_id
        ORDER BY r.review_date DESC
        """,
    )
    return [
        ReviewModerationResponse(
            review_id=row["review_id"],
            rating=row["rating"],
            review_date=row["review_date"],
            content=row["content"],
            customer_name=row["customer_name"],
            book_name=row["book_name"],
            product_id=row["product_id"],
            order_id=row["order_id"],
        )
        for row in rows
    ]


def delete_review(db: Session, review_id: int) -> None:
    exists = fetch_one(db, "SELECT review_id FROM review WHERE review_id = :review_id", {"review_id": review_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    execute(db, "DELETE FROM review WHERE review_id = :review_id", {"review_id": review_id})
    db.commit()


def list_customers(db: Session) -> List[AdminCustomerResponse]:
    rows = fetch_all(
        db,
        """
        SELECT
            c.customer_id,
            c.full_name,
            c.username,
            c.email,
            c.default_address,
            c.birthdate,
            c.loyalty_points,
            COUNT(DISTINCT co.order_id) AS total_orders,
            COALESCE(SUM(op.quantity * p.price), 0) AS total_spent
        FROM customer c
        LEFT JOIN customer_order co ON co.customer_id = c.customer_id AND co.order_status != 'Pending'
        LEFT JOIN order_product op ON op.order_id = co.order_id
        LEFT JOIN product p ON p.product_id = op.product_id
        GROUP BY c.customer_id, c.full_name, c.username, c.email, c.default_address, c.birthdate, c.loyalty_points
        ORDER BY c.customer_id DESC
        """,
    )
    return [
        AdminCustomerResponse(
            customer_id=row["customer_id"],
            full_name=row["full_name"],
            username=row["username"],
            email=row["email"],
            default_address=row["default_address"],
            birthdate=row["birthdate"],
            loyalty_points=row["loyalty_points"],
            total_orders=int(row["total_orders"] or 0),
            total_spent=float(row["total_spent"] or 0),
        )
        for row in rows
    ]


def delete_customer(db: Session, customer_id: int) -> None:
    exists = fetch_one(db, "SELECT customer_id FROM customer WHERE customer_id = :customer_id", {"customer_id": customer_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    execute(db, "DELETE FROM customer WHERE customer_id = :customer_id", {"customer_id": customer_id})
    db.commit()
