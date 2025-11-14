from __future__ import annotations

from datetime import date
from typing import List

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..models.entities import (
    Author,
    AuthorBook,
    Book,
    Hardcopy,
    NonBook,
    Product,
    ProductCategory,
    Softcopy,
    Staff,
)
from ..schemas.admin import AdminProduct, UpsertProductRequest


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
    db.delete(product)
    db.commit()
