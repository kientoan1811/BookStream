"""Factory for creating test Manufacturer instances."""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.entities import Manufacturer
from .base import BaseFactory, fake


class ManufacturerFactory(BaseFactory):
    """Factory for creating Manufacturer test data."""
    
    @staticmethod
    def create(db: Session, **kwargs) -> Manufacturer:
        """
        Create a manufacturer with valid test data.
        
        Args:
            db: Database session
            **kwargs: Override default values
            
        Returns:
            Created Manufacturer instance
        """
        defaults = {
            "tax_id_number": fake.unique.bothify(text="TAX-########"),
            "company_name": fake.unique.company(),
            "address": fake.address().replace('\n', ', '),
            "website": fake.url(),
            "phone_no": fake.phone_number()[:25],
        }
        
        data = BaseFactory._merge_kwargs(defaults, kwargs)
        manufacturer = Manufacturer(**data)
        return BaseFactory.commit_and_refresh(db, manufacturer)
    
    @staticmethod
    def create_batch(db: Session, count: int, **kwargs) -> list[Manufacturer]:
        """Create multiple manufacturers."""
        return [ManufacturerFactory.create(db, **kwargs) for _ in range(count)]
