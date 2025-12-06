"""
Voucher CRUD Tests
"""
from datetime import date

import pytest

from app.models.entities import Voucher, CustomerVoucher
from tests.conftest import TestDataGenerator, ValidationHelper


class TestVoucherCRUD:
    """Test suite for Voucher CRUD operations."""

    def test_create_voucher_success(self, db_session):
        """Test successful voucher creation with Vietnamese data."""
        voucher = Voucher(
            code="TETTET25",
            expiration_date=date(2025, 12, 31),
            discount_percentage=15.00,
            date_issued=date(2025, 1, 1),
        )
        db_session.add(voucher)
        db_session.commit()
        assert voucher.code == "TETTET25"
        assert voucher.discount_percentage == 15.00

    def test_create_voucher_duplicate_code(self, db_session):
        """Test that creating voucher with duplicate code fails."""
        from sqlalchemy.exc import IntegrityError
        
        # Create first voucher
        voucher1 = Voucher(
            code="DUPCODE",
            expiration_date=date(2025, 12, 31),
            discount_percentage=10.00,
            date_issued=date(2025, 1, 1),
        )
        db_session.add(voucher1)
        db_session.commit()
        
        # Try duplicate
        try:
            voucher2 = Voucher(
                code="DUPCODE",  # Duplicate
                expiration_date=date(2025, 12, 31),
                discount_percentage=20.00,
                date_issued=date(2025, 1, 1),
            )
            db_session.add(voucher2)
            db_session.commit()
            assert False
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_create_voucher_negative_discount(self, db_session):
        """Test that creating voucher with negative discount fails."""
        from sqlalchemy.exc import IntegrityError, OperationalError

        try:
            voucher = Voucher(
                code="GIAMGIA",
                expiration_date=date(2025, 12, 31),
                discount_percentage=-10.00,
                date_issued=date(2025, 1, 1),
            )
            db_session.add(voucher)
            db_session.commit()
            assert False, "Should have raised constraint error"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_create_voucher_excessive_discount(self, db_session):
        """Test that creating voucher with discount > 100 fails."""
        from sqlalchemy.exc import IntegrityError, OperationalError

        try:
            voucher = Voucher(
                code="EXCESSIVE",
                expiration_date=date(2025, 12, 31),
                discount_percentage=150.00,
                date_issued=date(2025, 1, 1),
            )
            db_session.add(voucher)
            db_session.commit()
            assert False, "Should have raised constraint error"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True
            assert True

    def test_create_voucher_invalid_dates(self, db_session):
        """Test that voucher with expiration before issue date should be validated."""
        voucher = Voucher(
            code="INVALIDDATE",
            expiration_date=date(2025, 1, 1),
            discount_percentage=10.00,
            date_issued=date(2025, 12, 31),  # After expiration
        )
        db_session.add(voucher)
        db_session.commit()
        # Database allows, application should validate
        assert voucher.date_issued > voucher.expiration_date

    def test_assign_voucher_zero_quantity(self, db_session, test_voucher, test_customer):
        """Test that assigning voucher with zero quantity fails."""
        from sqlalchemy.exc import IntegrityError, OperationalError

        try:
            assignment = CustomerVoucher(
                voucher_id=test_voucher.voucher_id,
                customer_id=test_customer.customer_id,
                quantity=0,
            )
            db_session.add(assignment)
            db_session.commit()
            assert False, "Should have raised constraint error"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_assign_voucher_negative_quantity(self, db_session, test_voucher, test_customer):
        """Test that assigning voucher with negative quantity fails."""
        from sqlalchemy.exc import IntegrityError, OperationalError

        try:
            assignment = CustomerVoucher(
                voucher_id=test_voucher.voucher_id,
                customer_id=test_customer.customer_id,
                quantity=-5,
            )
            db_session.add(assignment)
            db_session.commit()
            assert False, "Should have raised constraint error"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_update_voucher_success(self, db_session, test_voucher):
        """Test successful voucher update."""
        test_voucher.discount_percentage = 15.00
        test_voucher.expiration_date = date(2026, 12, 31)
        db_session.commit()
        db_session.refresh(test_voucher)
        assert float(test_voucher.discount_percentage) == 15.00

    def test_delete_voucher_cascade(self, db_session, test_customer):
        """Test voucher deletion with customer assignments."""
        # Create voucher
        voucher = Voucher(
            code="DELTEST",
            expiration_date=date(2025, 12, 31),
            discount_percentage=10.00,
            date_issued=date(2025, 1, 1),
        )
        db_session.add(voucher)
        db_session.commit()
        
        # Assign to customer
        assignment = CustomerVoucher(
            voucher_id=voucher.voucher_id,
            customer_id=test_customer.customer_id,
            quantity=1,
        )
        db_session.add(assignment)
        db_session.commit()
        
        voucher_id = voucher.voucher_id
        
        # Delete voucher
        db_session.delete(voucher)
        db_session.commit()
        
        # Verify cascade deletion
        from sqlalchemy import select
        result = db_session.execute(
            select(CustomerVoucher).where(CustomerVoucher.voucher_id == voucher_id)
        ).first()
        assert result is None
