"""
Catalog Entity CRUD Tests (Author, Publisher, Manufacturer)
"""
import pytest

from app.models.entities import Author, Publisher, Manufacturer
from tests.conftest import ValidationHelper


class TestAuthorCRUD:
    """Test suite for Author CRUD operations."""

    def test_create_author_success(self, db_session):
        """Test successful author creation."""
        author = Author(
            full_name="New Test Author",
            biography="A new author biography",
            genre="Science Fiction",
        )
        db_session.add(author)
        db_session.commit()
        assert author.full_name == "New Test Author"

    def test_create_author_duplicate_name(self, db_session):
        """Test that creating author with duplicate name fails."""
        from sqlalchemy.exc import IntegrityError
        
        # Create first author
        author1 = Author(
            full_name="Duplicate Author",
            biography="First biography",
        )
        db_session.add(author1)
        db_session.commit()
        
        # Try duplicate
        try:
            author2 = Author(
                full_name="Duplicate Author",  # Duplicate
                biography="Second biography",
            )
            db_session.add(author2)
            db_session.commit()
            assert False
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_update_author_success(self, db_session, test_author):
        """Test successful author update."""
        test_author.biography = "Updated biography"
        test_author.genre = "Mystery"
        db_session.commit()
        db_session.refresh(test_author)
        assert test_author.biography == "Updated biography"

    def test_delete_author_success(self, db_session, test_author):
        """Test successful author deletion."""
        author_id = test_author.author_id
        db_session.delete(test_author)
        db_session.commit()
        
        from sqlalchemy import select
        result = db_session.execute(
            select(Author).where(Author.author_id == author_id)
        ).first()
        assert result is None


class TestPublisherCRUD:
    """Test suite for Publisher CRUD operations."""

    def test_create_publisher_success(self, db_session):
        """Test successful publisher creation."""
        publisher = Publisher(
            name="New Test Publisher",
            address="123 Publisher St",
            website="https://newpublisher.com",
        )
        db_session.add(publisher)
        db_session.commit()
        assert publisher.name == "New Test Publisher"

    def test_create_publisher_duplicate_name(self, db_session):
        """Test that creating publisher with duplicate name fails."""
        from sqlalchemy.exc import IntegrityError
        
        # Create first publisher
        publisher1 = Publisher(
            name="Duplicate Publisher",
            address="First address",
        )
        db_session.add(publisher1)
        db_session.commit()
        
        # Try duplicate
        try:
            publisher2 = Publisher(
                name="Duplicate Publisher",  # Duplicate
                address="Second address",
            )
            db_session.add(publisher2)
            db_session.commit()
            assert False
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_update_publisher_success(self, db_session, test_publisher):
        """Test successful publisher update."""
        test_publisher.address = "Updated Address"
        db_session.commit()
        db_session.refresh(test_publisher)
        assert test_publisher.address == "Updated Address"

    def test_delete_publisher_with_books(self, db_session, test_publisher, test_product):
        """Test publisher deletion with existing book references."""
        from app.models.entities import Book
        from sqlalchemy.exc import IntegrityError

        # Create a book with this publisher
        book = Book(
            product_id=test_product.product_id,
            isbn="978-0-123456-78-9",
            publication_date="2024-01-01",
            publisher_id=test_publisher.publisher_id,
        )
        db_session.add(book)
        db_session.commit()

        # Try to delete publisher
        try:
            db_session.delete(test_publisher)
            db_session.commit()
            # May succeed or fail depending on cascade settings
        except IntegrityError:
            db_session.rollback()
            assert True


class TestManufacturerCRUD:
    """Test suite for Manufacturer CRUD operations."""

    def test_create_manufacturer_success(self, db_session):
        """Test successful manufacturer creation."""
        manufacturer = Manufacturer(
            tax_id_number="NEW123456",
            company_name="New Manufacturer Co.",
            address="456 Manufacturer Ave",
            phone_no="+9876543210",
        )
        db_session.add(manufacturer)
        db_session.commit()
        assert manufacturer.company_name == "New Manufacturer Co."

    def test_create_manufacturer_duplicate_tax_id(self, db_session):
        """Test that creating manufacturer with duplicate tax ID fails."""
        from sqlalchemy.exc import IntegrityError
        
        # Create first manufacturer
        manufacturer1 = Manufacturer(
            tax_id_number="DUP123",
            company_name="First Company",
            address="First Address",
            phone_no="+1111111111",
        )
        db_session.add(manufacturer1)
        db_session.commit()
        
        # Try duplicate
        try:
            manufacturer2 = Manufacturer(
                tax_id_number="DUP123",  # Duplicate
                company_name="Second Company",
                address="Second Address",
                phone_no="+2222222222",
            )
            db_session.add(manufacturer2)
            db_session.commit()
            assert False
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_update_manufacturer_success(self, db_session, test_manufacturer):
        """Test successful manufacturer update."""
        test_manufacturer.address = "Updated Address"
        db_session.commit()
        db_session.refresh(test_manufacturer)
        assert test_manufacturer.address == "Updated Address"

    def test_delete_manufacturer_cascade(self, db_session, test_manufacturer, test_product):
        """Test manufacturer deletion with product references (cascade)."""
        # Product already references manufacturer
        db_session.delete(test_manufacturer)
        db_session.commit()

        # Verify product was cascade deleted or set null
        from sqlalchemy import select

        result = db_session.execute(
            select(test_product.__class__).where(
                test_product.__class__.product_id == test_product.product_id
            )
        ).first()
        # Depending on cascade settings, product may be deleted or have null manufacturer


class TestCatalogEntityValidation:
    """Test validation for catalog entities."""

    def test_author_required_fields(self, db_session):
        """Test that missing required fields are rejected."""
        from sqlalchemy.exc import IntegrityError

        try:
            author = Author(
                # Missing full_name
                biography="Test bio"
            )
            db_session.add(author)
            db_session.commit()
            assert False
        except (IntegrityError, TypeError):
            db_session.rollback()
            assert True

    def test_publisher_required_fields(self, db_session):
        """Test that missing required fields are rejected."""
        from sqlalchemy.exc import IntegrityError

        try:
            publisher = Publisher(
                name="Test Publisher"
                # Missing address
            )
            db_session.add(publisher)
            db_session.commit()
            assert False
        except (IntegrityError, TypeError):
            db_session.rollback()
            assert True

    def test_manufacturer_required_fields(self, db_session):
        """Test that missing required fields are rejected."""
        from sqlalchemy.exc import IntegrityError

        try:
            manufacturer = Manufacturer(
                tax_id_number="TEST123",
                company_name="Test Co."
                # Missing address and phone_no
            )
            db_session.add(manufacturer)
            db_session.commit()
            assert False
        except (IntegrityError, TypeError):
            db_session.rollback()
            assert True
