from __future__ import annotations

from datetime import date
from typing import List

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from ..models.entities import (
    Author,
    AuthorBook,
    Book,
    CustomerOrder,
    Hardcopy,
    NonBook,
    OrderItem,
    Payment,
    Product,
    ProductCategory,
    ShippingRecord,
    Softcopy,
    Staff,
)
from ..schemas.admin import AdminOrderItem, AdminOrderSummary, AdminProduct, UpsertProductRequest


def list_products(db: Session) -> List[AdminProduct]:
    stmt = (
        select(
            Product.product_id,
            Product.name,
            Product.price,
            Product.stock_quantity,
            Book.publisher_name.label("publisher"),
            Product.tax_id_number.label("manufacturer"),
            func.group_concat(func.distinct(ProductCategory.category)).label("category_names"),
            func.group_concat(func.distinct(func.concat("Author #", Author.author_id))).label("author_names"),
        )
        .outerjoin(Book, Book.product_id == Product.product_id)
        .outerjoin(ProductCategory, ProductCategory.product_id == Product.product_id)
        .outerjoin(AuthorBook, AuthorBook.product_id == Product.product_id)
        .outerjoin(Author, Author.author_id == AuthorBook.author_id)
        .group_by(
            Product.product_id,
            Product.name,
            Product.price,
            Product.stock_quantity,
            Book.publisher_name,
            Product.tax_id_number,
        )
    )
    rows = db.execute(stmt).all()
    products: List[AdminProduct] = []
    for row in rows:
        products.append(
            AdminProduct(
                product_id=row.product_id,
                name=row.name,
                price=float(row.price),
                stock_quantity=row.stock_quantity,
                publisher=row.publisher,
                manufacturer=row.manufacturer,
                categories=row.category_names.split(",") if row.category_names else [],
                authors=row.author_names.split(",") if row.author_names else [],
            )
        )
    return products


def _apply_categories(db: Session, product_id: int, categories: List[str]) -> None:
    db.query(ProductCategory).filter(ProductCategory.product_id == product_id).delete()
    for category in categories:
        db.add(ProductCategory(product_id=product_id, category=category))


def _apply_authors(db: Session, product_id: int, author_ids: List[int]) -> None:
    db.query(AuthorBook).filter(AuthorBook.product_id == product_id).delete()
    for author_id in author_ids:
        db.add(AuthorBook(product_id=product_id, author_id=author_id))


def create_product(db: Session, payload: UpsertProductRequest) -> AdminProduct:
    product = Product(
        name=payload.name,
        description=payload.description,
        price=payload.price,
        stock_quantity=payload.stock_quantity,
        tax_id_number=payload.tax_id_number,
    )
    db.add(product)
    db.commit()
    db.refresh(product)

    if payload.product_type == "book":
        if not payload.publisher_name:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publisher required")
        book = Book(
            product_id=product.product_id,
            isbn=payload.isbn,
            publication_date=date.fromisoformat(payload.publication_date) if payload.publication_date else None,
            edition=payload.edition,
            publisher_name=payload.publisher_name,
        )
        db.add(book)
        if payload.is_hardcopy:
            db.add(
                Hardcopy(
                    product_id=product.product_id,
                    binding_type=payload.hardcopy_binding,
                    size=payload.hardcopy_size,
                    print_edition=payload.hardcopy_print_edition,
                )
            )
        if payload.has_softcopy:
            db.add(
                Softcopy(
                    product_id=product.product_id,
                    license=payload.softcopy_license,
                    file_format=payload.softcopy_file_format,
                )
            )
        _apply_authors(db, product.product_id, payload.author_ids)
    else:
        db.add(
            NonBook(
                product_id=product.product_id,
                item_type=payload.non_book_type,
                material=payload.non_book_material,
                brand=payload.non_book_brand,
            )
        )

    _apply_categories(db, product.product_id, payload.categories)
    db.commit()
    return AdminProduct(
        product_id=product.product_id,
        name=product.name,
        price=float(product.price),
        stock_quantity=product.stock_quantity,
        publisher=payload.publisher_name,
        manufacturer=payload.tax_id_number,
        categories=payload.categories,
        authors=[f"Author #{author_id}" for author_id in payload.author_ids],
    )


def update_product(db: Session, product_id: int, payload: UpsertProductRequest) -> AdminProduct:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    product.name = payload.name
    product.description = payload.description
    product.price = payload.price
    product.stock_quantity = payload.stock_quantity
    product.tax_id_number = payload.tax_id_number

    if payload.product_type == "book":
        if not product.book:
            product.book = Book(product_id=product.product_id, publisher_name=payload.publisher_name)
        product.book.publisher_name = payload.publisher_name
        product.book.isbn = payload.isbn
        product.book.edition = payload.edition
        product.book.publication_date = date.fromisoformat(payload.publication_date) if payload.publication_date else None
        if payload.is_hardcopy:
            if not product.book.hardcopy:
                product.book.hardcopy = Hardcopy(product_id=product.product_id)
            product.book.hardcopy.binding_type = payload.hardcopy_binding
            product.book.hardcopy.size = payload.hardcopy_size
            product.book.hardcopy.print_edition = payload.hardcopy_print_edition
        if payload.has_softcopy:
            if not product.book.softcopy:
                product.book.softcopy = Softcopy(product_id=product.product_id)
            product.book.softcopy.license = payload.softcopy_license
            product.book.softcopy.file_format = payload.softcopy_file_format
        _apply_authors(db, product.product_id, payload.author_ids)
    else:
        if not product.non_book:
            product.non_book = NonBook(product_id=product.product_id)
        product.non_book.item_type = payload.non_book_type
        product.non_book.material = payload.non_book_material
        product.non_book.brand = payload.non_book_brand
    _apply_categories(db, product.product_id, payload.categories)
    db.commit()
    db.refresh(product)
    return AdminProduct(
        product_id=product.product_id,
        name=product.name,
        price=float(product.price),
        stock_quantity=product.stock_quantity,
        publisher=payload.publisher_name,
        manufacturer=payload.tax_id_number,
        categories=payload.categories,
        authors=[f"Author #{author_id}" for author_id in payload.author_ids],
    )


def delete_product(db: Session, product_id: int) -> None:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    if product.book:
        if product.book.hardcopy:
            db.delete(product.book.hardcopy)
        if product.book.softcopy:
            db.delete(product.book.softcopy)
        db.delete(product.book)
    if product.non_book:
        db.delete(product.non_book)
    db.delete(product)
    db.commit()


def list_orders(db: Session) -> List[AdminOrderSummary]:
    orders = (
        db.query(CustomerOrder)
        .options(
            joinedload(CustomerOrder.customer),
            joinedload(CustomerOrder.items).joinedload(OrderItem.product),
            joinedload(CustomerOrder.payments).joinedload(Payment.online_payment),
            joinedload(CustomerOrder.payments).joinedload(Payment.in_person_payment),
            joinedload(CustomerOrder.shipping_records),
        )
        .filter(CustomerOrder.order_status != "Cart")
        .order_by(CustomerOrder.order_date.desc())
        .all()
    )

    summaries: List[AdminOrderSummary] = []
    for order in orders:
        payment = order.payments[0] if order.payments else None
        shipping = order.shipping_records[0] if order.shipping_records else None
        total = sum(item.quantity * float(item.product.price if item.product else 0) for item in order.items)
        payment_provider = None
        payment_bank = None
        if payment:
            if payment.online_payment:
                payment_provider = "VNPAY"
                payment_bank = payment.online_payment.provider
            elif payment.in_person_payment:
                payment_provider = "In Person"
        payment_reference = payment.transaction_reference if payment else None
        summaries.append(
            AdminOrderSummary(
                order_id=order.order_id,
                order_status=payment.status or order.order_status if payment else order.order_status,
                order_date=order.order_date.isoformat(),
                customer_name=order.customer.username if order.customer else "Customer",
                customer_email=None,
                customer_address=order.customer.address if order.customer else None,
                total=round(total, 2),
                payment_status=payment.status if payment else None,
                payment_provider=payment_provider,
                payment_reference=payment_reference,
                payment_bank=payment_bank,
                shipping_address=shipping.address if shipping else (order.customer.address if order.customer else None),
                shipping_method=shipping.method if shipping else None,
                items=[
                    AdminOrderItem(
                        product_id=item.product_id,
                        name=item.product.name if item.product else f"Product #{item.product_id}",
                        quantity=item.quantity,
                        price=float(item.product.price) if item.product else 0,
                    )
                    for item in order.items
                ],
            )
        )
    return summaries
