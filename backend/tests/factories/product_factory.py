"""Factory for creating test Product, Book, and NonBook instances."""
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.entities import (
    Author,
    Book,
    BookAuthor,
    Hardcopy,
    Manufacturer,
    NonBook,
    Product,
    ProductCategory,
    Publisher,
    Softcopy,
)
from .author_factory import AuthorFactory
from .base import BaseFactory, fake
from .manufacturer_factory import ManufacturerFactory
from .publisher_factory import PublisherFactory


class ProductFactory(BaseFactory):
    """Factory for creating Product test data."""
    
    @staticmethod
    def create(
        db: Session,
        manufacturer: Manufacturer | None = None,
        categories: list[str] | None = None,
        **kwargs
    ) -> Product:
        """
        Create a base product with valid test data.
        
        Args:
            db: Database session
            manufacturer: Manufacturer instance (creates one if not provided)
            categories: List of category names (generates if not provided)
            **kwargs: Override default values
            
        Returns:
            Created Product instance
        """
        if manufacturer is None:
            manufacturer = ManufacturerFactory.create(db)
        
        if categories is None:
            categories = [fake.random_element(elements=("Electronics", "Books", "Stationery", "Gifts", "Office Supplies"))]
        
        defaults = {
            "name": fake.unique.catch_phrase()[:255],
            "description": fake.text(max_nb_chars=500),
            "price": Decimal(str(fake.pydecimal(left_digits=4, right_digits=2, positive=True, min_value=1))),
            "stock_quantity": fake.random_int(min=0, max=1000),
            "tax_id_number": manufacturer.tax_id_number,
        }
        
        data = BaseFactory._merge_kwargs(defaults, kwargs)
        product = Product(**data)
        db.add(product)
        db.commit()
        db.refresh(product)
        
        # Add categories
        for category in categories:
            product_category = ProductCategory(product_id=product.product_id, category=category)
            db.add(product_category)
        
        db.commit()
        db.refresh(product)
        return product


class BookFactory(BaseFactory):
    """Factory for creating Book test data."""
    
    @staticmethod
    def create(
        db: Session,
        manufacturer: Manufacturer | None = None,
        publisher: Publisher | None = None,
        authors: list[Author] | None = None,
        categories: list[str] | None = None,
        is_hardcopy: bool = True,
        has_softcopy: bool = False,
        **kwargs
    ) -> Product:
        """
        Create a book product with valid test data.
        
        Args:
            db: Database session
            manufacturer: Manufacturer instance
            publisher: Publisher instance (creates one if not provided)
            authors: List of Author instances (creates one if not provided)
            categories: List of category names
            is_hardcopy: Whether to create hardcopy format
            has_softcopy: Whether to create softcopy format
            **kwargs: Override default values
            
        Returns:
            Created Product instance with Book data
        """
        if manufacturer is None:
            manufacturer = ManufacturerFactory.create(db)
        
        if publisher is None:
            publisher = PublisherFactory.create(db)
        
        if authors is None:
            authors = [AuthorFactory.create(db)]
        
        if categories is None:
            categories = ["Books"]
        
        # Separate book-specific fields from product fields
        book_specific_fields = {"isbn", "publication_date", "edition", "publisher_id"}
        product_kwargs = {k: v for k, v in kwargs.items() if k not in book_specific_fields}
        
        # Create base product
        product = ProductFactory.create(db, manufacturer=manufacturer, categories=categories, **product_kwargs)
        
        # Create book record
        book_defaults = {
            "product_id": product.product_id,
            "isbn": fake.unique.isbn13(),
            "publication_date": fake.date_between(start_date=date.today() - timedelta(days=3650), end_date=date.today()),
            "edition": fake.random_element(elements=("1st", "2nd", "3rd", "Revised", "Special")),
            "publisher_id": publisher.publisher_id,
        }
        
        book_data = BaseFactory._merge_kwargs(book_defaults, kwargs)
        # Remove product-level fields from book data
        book_data = {k: v for k, v in book_data.items() if k in ["product_id", "isbn", "publication_date", "edition", "publisher_id"]}
        
        book = Book(**book_data)
        db.add(book)
        db.commit()
        
        # Add authors
        for author in authors:
            book_author = BookAuthor(product_id=product.product_id, author_id=author.author_id)
            db.add(book_author)
        
        # Add formats
        if is_hardcopy:
            hardcopy = Hardcopy(
                product_id=product.product_id,
                print_edition=fake.random_element(elements=("Paperback", "Hardcover", "Mass Market")),
                size=fake.random_element(elements=("A4", "A5", "Letter", "Pocket")),
                binding_type=fake.random_element(elements=("Perfect Binding", "Saddle Stitch", "Case Binding")),
            )
            db.add(hardcopy)
        
        if has_softcopy:
            softcopy = Softcopy(
                product_id=product.product_id,
                license_key=fake.uuid4(),
                file_format=fake.random_element(elements=("PDF", "EPUB", "MOBI", "AZW3")),
            )
            db.add(softcopy)
        
        db.commit()
        db.refresh(product)
        return product


class NonBookFactory(BaseFactory):
    """Factory for creating NonBook test data."""
    
    @staticmethod
    def create(
        db: Session,
        manufacturer: Manufacturer | None = None,
        categories: list[str] | None = None,
        **kwargs
    ) -> Product:
        """
        Create a non-book product with valid test data.
        
        Args:
            db: Database session
            manufacturer: Manufacturer instance
            categories: List of category names
            **kwargs: Override default values
            
        Returns:
            Created Product instance with NonBook data
        """
        if manufacturer is None:
            manufacturer = ManufacturerFactory.create(db)
        
        if categories is None:
            categories = ["Stationery"]
        
        # Create base product
        product = ProductFactory.create(db, manufacturer=manufacturer, categories=categories, **kwargs)
        
        # Create non-book record
        non_book_defaults = {
            "product_id": product.product_id,
            "item_type": fake.random_element(elements=("Pen", "Notebook", "Folder", "Stapler", "Calculator")),
            "material": fake.random_element(elements=("Plastic", "Metal", "Paper", "Wood", "Leather")),
            "brand": fake.company(),
        }
        
        non_book_data = BaseFactory._merge_kwargs(non_book_defaults, kwargs)
        # Remove product-level fields from non_book data
        non_book_data = {k: v for k, v in non_book_data.items() if k in ["product_id", "item_type", "material", "brand"]}
        
        non_book = NonBook(**non_book_data)
        db.add(non_book)
        db.commit()
        db.refresh(product)
        return product
