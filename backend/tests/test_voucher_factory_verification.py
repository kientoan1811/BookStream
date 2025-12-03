"""Verification test for VoucherFactory implementation."""
import pytest
from datetime import date
from decimal import Decimal

from tests.factories.voucher_factory import VoucherFactory


def test_voucher_factory_creates_valid_voucher(db_session):
    """Test that VoucherFactory creates a valid voucher with all required fields."""
    voucher = VoucherFactory.create(db_session)
    
    # Verify voucher was created
    assert voucher.voucher_id is not None
    
    # Verify required fields
    assert voucher.code is not None
    assert len(voucher.code) > 0
    
    # Verify discount percentage is within valid range (0-100)
    assert 0 <= voucher.discount_percentage <= 100
    
    # Verify dates are valid
    assert voucher.date_issued is not None
    assert voucher.expiration_date is not None
    assert voucher.expiration_date >= voucher.date_issued


def test_voucher_factory_with_custom_values(db_session):
    """Test that VoucherFactory accepts custom values."""
    custom_code = "CUSTOM-2024"
    custom_discount = Decimal("25.50")
    custom_expiration = date(2025, 12, 31)
    
    voucher = VoucherFactory.create(
        db_session,
        code=custom_code,
        discount_percentage=custom_discount,
        expiration_date=custom_expiration
    )
    
    assert voucher.code == custom_code
    assert voucher.discount_percentage == custom_discount
    assert voucher.expiration_date == custom_expiration


def test_voucher_factory_creates_unique_codes(db_session):
    """Test that VoucherFactory generates unique codes for multiple vouchers."""
    voucher1 = VoucherFactory.create(db_session)
    voucher2 = VoucherFactory.create(db_session)
    
    assert voucher1.code != voucher2.code
