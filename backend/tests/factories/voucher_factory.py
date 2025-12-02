"""Factory for creating test Voucher instances."""
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.entities import Customer, CustomerVoucher, Voucher
from .base import BaseFactory, fake


class VoucherFactory(BaseFactory):
    """Factory for creating Voucher test data."""
    
    @staticmethod
    def create(db: Session, **kwargs) -> Voucher:
        """
        Create a voucher with valid test data.
        
        Args:
            db: Database session
            **kwargs: Override default values
            
        Returns:
            Created Voucher instance
        """
        defaults = {
            "code": fake.unique.bothify(text="VOUCHER-????-####").upper(),
            "expiration_date": fake.date_between(start_date=date.today(), end_date=date.today() + timedelta(days=365)),
            "discount_percentage": Decimal(str(fake.pydecimal(left_digits=2, right_digits=2, positive=True, min_value=5, max_value=50))),
            "date_issued": date.today(),
        }
        
        data = BaseFactory._merge_kwargs(defaults, kwargs)
        voucher = Voucher(**data)
        return BaseFactory.commit_and_refresh(db, voucher)
    
    @staticmethod
    def create_batch(db: Session, count: int, **kwargs) -> list[Voucher]:
        """Create multiple vouchers."""
        return [VoucherFactory.create(db, **kwargs) for _ in range(count)]
    
    @staticmethod
    def assign_to_customer(
        db: Session,
        voucher: Voucher,
        customer: Customer,
        quantity: int = 1
    ) -> CustomerVoucher:
        """
        Assign a voucher to a customer.
        
        Args:
            db: Database session
            voucher: Voucher instance
            customer: Customer instance
            quantity: Number of times customer can use voucher
            
        Returns:
            Created CustomerVoucher instance
        """
        customer_voucher = CustomerVoucher(
            voucher_id=voucher.voucher_id,
            customer_id=customer.customer_id,
            quantity=quantity
        )
        return BaseFactory.commit_and_refresh(db, customer_voucher)
