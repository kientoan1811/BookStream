"""Factory for creating test Customer instances."""
from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.models.entities import Customer, CustomerPhone
from .base import BaseFactory, fake


class CustomerFactory(BaseFactory):
    """Factory for creating Customer test data."""
    
    @staticmethod
    def create(
        db: Session,
        phone_numbers: list[str] | None = None,
        password: str = "TestPassword123!",
        **kwargs
    ) -> Customer:
        """
        Create a customer with valid test data.
        
        Args:
            db: Database session
            phone_numbers: List of phone numbers (generates if not provided)
            password: Plain text password (will be hashed)
            **kwargs: Override default values
            
        Returns:
            Created Customer instance
        """
        if phone_numbers is None:
            phone_numbers = [fake.phone_number()[:20]]
        
        defaults = {
            "full_name": fake.name(),
            "username": fake.unique.user_name(),
            "email": fake.unique.email(),
            "password_hash": get_password_hash(password),
            "birthdate": fake.date_of_birth(minimum_age=18, maximum_age=80),
            "loyalty_points": fake.random_int(min=0, max=1000),
            "default_address": fake.address().replace('\n', ', '),
        }
        
        data = BaseFactory._merge_kwargs(defaults, kwargs)
        customer = Customer(**data)
        db.add(customer)
        db.commit()
        db.refresh(customer)
        
        # Add phone numbers
        for phone in phone_numbers:
            customer_phone = CustomerPhone(customer_id=customer.customer_id, phone_number=phone)
            db.add(customer_phone)
        
        db.commit()
        db.refresh(customer)
        return customer
    
    @staticmethod
    def create_batch(db: Session, count: int, **kwargs) -> list[Customer]:
        """Create multiple customers."""
        return [CustomerFactory.create(db, **kwargs) for _ in range(count)]
