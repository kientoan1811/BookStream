"""Factory for creating test Publisher instances."""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.entities import Publisher
from .base import BaseFactory, fake


class PublisherFactory(BaseFactory):
    """Factory for creating Publisher test data."""
    
    @staticmethod
    def create(db: Session, **kwargs) -> Publisher:
        """
        Create a publisher with valid test data.
        
        Args:
            db: Database session
            **kwargs: Override default values
            
        Returns:
            Created Publisher instance
        """
        defaults = {
            "name": fake.unique.company() + " Publishing",
            "website": fake.url(),
            "address": fake.address().replace('\n', ', '),
            "specialization": fake.random_element(elements=("Fiction", "Non-Fiction", "Academic", "Children's Books", "Technical")),
        }
        
        data = BaseFactory._merge_kwargs(defaults, kwargs)
        publisher = Publisher(**data)
        return BaseFactory.commit_and_refresh(db, publisher)
    
    @staticmethod
    def create_batch(db: Session, count: int, **kwargs) -> list[Publisher]:
        """Create multiple publishers."""
        return [PublisherFactory.create(db, **kwargs) for _ in range(count)]
