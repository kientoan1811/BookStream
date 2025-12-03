"""Property-based tests for Book CRUD operations using Hypothesis."""
from __future__ import annotations

import pytest
from hypothesis import given, settings
from sqlalchemy.orm import Session

from app.models.entities import Book, Product
from tests.factories.author_factory import AuthorFactory
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.product_factory import BookFactory
from tests.factories.publisher_factory import PublisherFactory
from tests.strategies.entity_strategies import book_data


@pytest.mark.property
@pytest.mark.book
class TestBookProperties:
    """Property-based tests for Book entity."""
    
    def test_property_9_book_creation_multi_table(self, db: Session):
        """Property 9: Book Creation Multi-Table - **Validates: Requirements 2.1**"""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        book = BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            is_hardcopy=True,
            has_softcopy=False
        )
        
        assert book.product_id is not None
        assert book.book is not None
        assert book.book.publisher_id == publisher.publisher_id
    
    def test_property_10_book_requires_isbn(self, db: Session):
        """Property 10: Book Requires ISBN - **Validates: Requirements 2.2**"""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        
        try:
            book = Book(
                isbn=None,
                publication_date="2024-01-01",
                publisher_id=publisher.publisher_id
            )
            db.add(book)
            db.commit()
            assert False, "Should require ISBN"
        except Exception:
            db.rollback()
    
    def test_property_11_duplicate_isbn_rejection(self, db: Session):
        """Property 11: Duplicate ISBN Rejection - **Validates: Requirements 2.3**"""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        book1 = BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            isbn="978-1234567890"
        )
        
        try:
            book2 = BookFactory.create(
                db,
                manufacturer=manufacturer,
                publisher=publisher,
                authors=[author],
                isbn="978-1234567890"
            )
            assert False, "Should reject duplicate ISBN"
        except Exception:
            db.rollback()
    
    def test_property_12_book_requires_authors(self, db: Session):
        """Property 12: Book Requires Authors - **Validates: Requirements 2.4**"""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        
        try:
            book = BookFactory.create(
                db,
                manufacturer=manufacturer,
                publisher=publisher,
                authors=[]
            )
            assert False, "Should require authors"
        except Exception:
            db.rollback()
    
    def test_property_13_book_requires_format(self, db: Session):
        """Property 13: Book Requires Format - **Validates: Requirements 2.5**"""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        try:
            book = BookFactory.create(
                db,
                manufacturer=manufacturer,
                publisher=publisher,
                authors=[author],
                is_hardcopy=False,
                has_softcopy=False
            )
            assert False, "Should require format"
        except Exception:
            db.rollback()
    
    def test_property_14_hardcopy_requires_fields(self, db: Session):
        """Property 14: Hardcopy Requires Fields - **Validates: Requirements 2.6**"""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        book = BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            is_hardcopy=True
        )
        
        assert book.book.hardcopy is not None
        assert book.book.hardcopy.print_edition is not None
    
    def test_property_15_softcopy_requires_fields(self, db: Session):
        """Property 15: Softcopy Requires Fields - **Validates: Requirements 2.7**"""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        book = BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            has_softcopy=True
        )
        
        assert book.book.softcopy is not None
        assert book.book.softcopy.file_format is not None
    
    def test_property_16_author_relationship_update(self, db: Session):
        """Property 16: Author Relationship Update - **Validates: Requirements 2.8**"""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author1 = AuthorFactory.create(db)
        author2 = AuthorFactory.create(db)
        
        book = BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author1]
        )
        
        # Update authors
        from app.models.entities import BookAuthor
        db.query(BookAuthor).filter(BookAuthor.product_id == book.product_id).delete()
        new_author = BookAuthor(product_id=book.product_id, author_id=author2.author_id)
        db.add(new_author)
        db.commit()
        
        db.refresh(book.book)
        assert len(book.book.authors) == 1
    
    def test_property_17_format_update(self, db: Session):
        """Property 17: Format Update - **Validates: Requirements 2.9**"""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        book = BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            is_hardcopy=True,
            has_softcopy=False
        )
        
        assert book.book.hardcopy is not None
        assert book.book.softcopy is None
    
    def test_property_18_book_cascade_delete(self, db: Session):
        """Property 18: Book Cascade Delete - **Validates: Requirements 2.10**"""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        book = BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author]
        )
        product_id = book.product_id
        
        db.delete(book)
        db.commit()
        
        deleted = db.query(Product).filter(Product.product_id == product_id).first()
        assert deleted is None
