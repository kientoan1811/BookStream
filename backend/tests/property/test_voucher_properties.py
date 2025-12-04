"""Property-based tests for Voucher CRUD operations.

Feature: comprehensive-crud-testing
Properties validate Requirements 7.1-7.7
"""
import pytest
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.entities import Voucher, CustomerVoucher
from tests.factories.voucher_factory import VoucherFactory
from tests.factories.customer_factory import CustomerFactory


@pytest.mark.property
class TestVoucherProperties:
    """Property-based tests for Voucher entity."""
    
    def test_property_47_voucher_creation(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 47: Voucher Creation**
        **Validates: Requirements 7.1**
        
        For any valid voucher data, creating should persist correctly.
        """
        voucher = VoucherFactory.create(db, code="TEST10", discount_percentage=10.0)
        
        assert voucher.voucher_id is not None
        assert voucher.code == "TEST10"
        assert voucher.discount_percentage == 10.0
    
    def test_property_48_duplicate_voucher_code_rejection(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 48: Duplicate Voucher Code Rejection**
        **Validates: Requirements 7.2**
        
        For any voucher code, creating two vouchers with same code should fail.
        """
        voucher1 = VoucherFactory.create(db, code="SAVE20")
        
        with pytest.raises(IntegrityError):
            VoucherFactory.create(db, code="SAVE20")
        
        db.rollback()
    
    def test_property_49_voucher_update_persistence(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 49: Voucher Update Persistence**
        **Validates: Requirements 7.4**
        
        For any voucher, updating fields should persist changes.
        """
        voucher = VoucherFactory.create(db, discount_percentage=10.0)
        
        voucher.discount_percentage = 15.0
        db.commit()
        
        db.refresh(voucher)
        assert voucher.discount_percentage == 15.0
    
    def test_property_50_voucher_cascade_delete(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 50: Voucher Cascade Delete**
        **Validates: Requirements 7.5**
        
        For any voucher, deleting should cascade delete customer_voucher assignments.
        """
        voucher = VoucherFactory.create(db)
        customer = CustomerFactory.create(db)
        
        # Assign voucher to customer
        cv = CustomerVoucher(
            customer_id=customer.customer_id,
            voucher_id=voucher.voucher_id,
            quantity=5
        )
        db.add(cv)
        db.commit()
        
        voucher_id = voucher.voucher_id
        
        # Delete voucher
        db.delete(voucher)
        db.commit()
        
        # Verify customer_voucher was deleted
        remaining = db.query(CustomerVoucher).filter(
            CustomerVoucher.voucher_id == voucher_id
        ).all()
        assert len(remaining) == 0
    
    def test_property_51_voucher_assignment(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 51: Voucher Assignment**
        **Validates: Requirements 7.6**
        
        For any voucher and customer, assignment should create customer_voucher record.
        """
        voucher = VoucherFactory.create(db)
        customer = CustomerFactory.create(db)
        
        cv = CustomerVoucher(
            customer_id=customer.customer_id,
            voucher_id=voucher.voucher_id,
            quantity=3
        )
        db.add(cv)
        db.commit()
        
        # Verify assignment
        found = db.query(CustomerVoucher).filter(
            CustomerVoucher.customer_id == customer.customer_id,
            CustomerVoucher.voucher_id == voucher.voucher_id
        ).first()
        
        assert found is not None
        assert found.quantity == 3
    
    def test_property_52_voucher_usage_decrement(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 52: Voucher Usage Decrement**
        **Validates: Requirements 7.7**
        
        For any voucher usage, quantity should decrement correctly.
        """
        voucher = VoucherFactory.create(db)
        customer = CustomerFactory.create(db)
        
        cv = CustomerVoucher(
            customer_id=customer.customer_id,
            voucher_id=voucher.voucher_id,
            quantity=5
        )
        db.add(cv)
        db.commit()
        
        # Decrement quantity
        cv.quantity -= 1
        db.commit()
        
        db.refresh(cv)
        assert cv.quantity == 4
