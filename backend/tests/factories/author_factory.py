"""Factory for creating test Author instances."""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.entities import Author
from .base import BaseFactory, fake


class AuthorFactory(BaseFactory):
    """Factory for creating Author test data."""
    
    @staticmethod
    def create(db: Session, **kwargs) -> Author:
        """
        Create an author with valid test data.
        
        Args:
            db: Database session
            **kwargs: Override default values
            
        Returns:
            Created Author instance
        """
        defaults = {
            "full_name": fake.unique.name(),
            "biography": fake.text(max_nb_chars=500),
            "genre": fake.random_element(elements=("Fiction", "Mystery", "Romance", "Science Fiction", "Fantasy", "Biography", "History")),
        }
        
        data = BaseFactory._merge_kwargs(defaults, kwargs)
        author = Author(**data)
        return BaseFactory.commit_and_refresh(db, author)
    
    @staticmethod
    def create_batch(db: Session, count: int, **kwargs) -> list[Author]:
        """Create multiple authors."""
        return [AuthorFactory.create(db, **kwargs) for _ in range(count)]
