"""Property-based tests for Author CRUD operations.

Feature: comprehensive-crud-testing
Properties validate Requirements 10.1-10.4
"""
import pytest
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.entities import Author, BookAuthor
from tests.factories.author_factory import AuthorFactory
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.publisher_factory import PublisherFactory
from tests.factories.product_factory import BookFactory


@pytest.mark.property
class TestAuthorProperties:
    """Property-based tests for Author entity."""
    
    def test_property_63_author_creation(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 63: Author Creation**
        **Validates: Requirements 10.1**
        
        For any valid author data, creating should persist correctly.
        """
        author = AuthorFactory.create(db, full_name="Test Author")
        
        assert author.author_id is not None
        assert author.full_name == "Test Author"
    
    def test_property_64_duplicate_author_name_rejection(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 64: Duplicate Author Name Rejection**
        **Validates: Requirements 10.2**
        
        For any author name, creating two authors with same name should fail.
        """
        author1 = AuthorFactory.create(db, full_name="Unique Author")
        
        with pytest.raises(IntegrityError):
            AuthorFactory.create(db, full_name="Unique Author")
        
        db.rollback()
    
    def test_property_65_author_update_persistence(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 65: Author Update Persistence**
        **Validates: Requirements 10.3**
        
        For any author, updating fields should persist changes.
        """
        author = AuthorFactory.create(db, full_name="Original Name")
        
        author.full_name = "Updated Name"
        author.biography = "New biography"
        db.commit()
        
        db.refresh(author)
        assert author.full_name == "Updated Name"
        assert author.biography == "New biography"
    
    def test_property_66_author_cascade_delete(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 66: Author Cascade Delete**
        **Validates: Requirements 10.4**
        
        For any author, deleting should cascade delete book_author relationships.
        """
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        # Create book with this author
        book = BookFactory.create(db, manufacturer=manufacturer, publisher=publisher, authors=[author])
        
        author_id = author.author_id
        
        # Delete author
        db.delete(author)
        db.commit()
        
        # Verify book_author relationships were deleted
        remaining = db.query(BookAuthor).filter(
            BookAuthor.author_id == author_id
        ).all()
        assert len(remaining) == 0
