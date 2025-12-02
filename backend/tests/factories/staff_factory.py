"""Factory for creating test Staff instances."""
from __future__ import annotations

from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.models.entities import Staff
from .base import BaseFactory, fake


class StaffFactory(BaseFactory):
    """Factory for creating Staff test data."""
    
    @staticmethod
    def create(
        db: Session,
        password: str = "StaffPassword123!",
        **kwargs
    ) -> Staff:
        """
        Create a staff member with valid test data.
        
        Args:
            db: Database session
            password: Plain text password (will be hashed)
            **kwargs: Override default values
            
        Returns:
            Created Staff instance
        """
        defaults = {
            "staff_id": fake.unique.bothify(text="STF####"),
            "full_name": fake.unique.name(),
            "username": fake.unique.user_name(),
            "email": fake.unique.email(),
            "password_hash": get_password_hash(password),
            "role": fake.random_element(elements=("Sales", "Manager", "Admin")),
            "salary": Decimal(str(fake.pydecimal(left_digits=5, right_digits=2, positive=True, min_value=1000))),
        }
        
        data = BaseFactory._merge_kwargs(defaults, kwargs)
        staff = Staff(**data)
        return BaseFactory.commit_and_refresh(db, staff)
    
    @staticmethod
    def create_batch(db: Session, count: int, **kwargs) -> list[Staff]:
        """Create multiple staff members."""
        return [StaffFactory.create(db, **kwargs) for _ in range(count)]
