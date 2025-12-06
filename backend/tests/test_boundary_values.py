"""
Boundary Value Tests
Tests for string length limits, numeric boundaries, and special characters.
"""
import pytest

from app.models.entities import Product, Customer, Staff
from tests.conftest import TestDataGenerator


class TestStringBoundaries:
    """Test string field boundary values."""

    def test_product_name_max_length(self, db_session, test_manufacturer):
        """Test product with maximum allowed name length (255 chars)."""
        max_name = "A" * 255
        product = Product(
            name=max_name,
            price=99.99,
            stock_quantity=100,
            tax_id_number=test_manufacturer.tax_id_number,
        )
        db_session.add(product)
        db_session.commit()
        assert len(product.name) == 255

    def test_product_name_excessive_length(self, db_session, test_manufacturer):
        """Test product with name exceeding maximum length."""
        from sqlalchemy.exc import DataError

        excessive_name = "A" * 256
        try:
            product = Product(
                name=excessive_name,
                price=99.99,
                stock_quantity=100,
                tax_id_number=test_manufacturer.tax_id_number,
            )
            db_session.add(product)
            db_session.commit()
            assert False
        except DataError:
            db_session.rollback()
            assert True

    def test_customer_username_max_length(self, db_session):
        """Test customer with maximum username length (50 chars)."""
        from app.core.security import get_password_hash
        from datetime import date

        max_username = "u" * 50
        customer = Customer(
            full_name="Test Customer",
            username=max_username,
            email="maxuser@example.com",
            password_hash=get_password_hash("pass123"),
            birthdate=date(1990, 1, 1),
            default_address="123 Test St",
        )
        db_session.add(customer)
        db_session.commit()
        assert len(customer.username) == 50

    def test_staff_id_max_length(self, db_session):
        """Test staff with maximum staff_id length (7 chars)."""
        from app.core.security import get_password_hash

        max_id = "A" * 7
        staff = Staff(
            staff_id=max_id,
            full_name="Max ID Staff",
            username="maxidstaff",
            email="maxid@bookstream.com",
            password_hash=get_password_hash("pass123"),
            role="Sales",
            salary=50000.00,
        )
        db_session.add(staff)
        db_session.commit()
        assert len(staff.staff_id) == 7


class TestNumericBoundaries:
    """Test numeric field boundary values."""

    def test_product_zero_stock(self, db_session, test_manufacturer):
        """Test product with zero stock (boundary case)."""
        product = Product(
            name="Zero Stock Product",
            price=99.99,
            stock_quantity=0,  # Zero is valid
            tax_id_number=test_manufacturer.tax_id_number,
        )
        db_session.add(product)
        db_session.commit()
        assert product.stock_quantity == 0

    def test_product_minimum_price(self, db_session, test_manufacturer):
        """Test product with minimum valid price."""
        product = Product(
            name="Minimum Price Product",
            price=0.01,  # Minimum valid price
            stock_quantity=100,
            tax_id_number=test_manufacturer.tax_id_number,
        )
        db_session.add(product)
        db_session.commit()
        assert float(product.price) == 0.01

    def test_product_large_price(self, db_session, test_manufacturer):
        """Test product with very large price value."""
        large_price = 9999999.99  # Within DECIMAL(12,2) precision
        product = Product(
            name="Expensive Product",
            price=large_price,
            stock_quantity=1,
            tax_id_number=test_manufacturer.tax_id_number,
        )
        db_session.add(product)
        db_session.commit()
        assert float(product.price) == large_price

    def test_customer_zero_loyalty_points(self, db_session):
        """Test customer with zero loyalty points (boundary case)."""
        from app.core.security import get_password_hash
        from datetime import date

        customer = Customer(
            full_name="Zero Points Customer",
            username="zeropoints",
            email="zero@example.com",
            password_hash=get_password_hash("pass123"),
            birthdate=date(1990, 1, 1),
            loyalty_points=0,  # Zero is valid
            default_address="123 Test St",
        )
        db_session.add(customer)
        db_session.commit()
        assert customer.loyalty_points == 0

    def test_staff_zero_salary(self, db_session):
        """Test staff with zero salary (boundary case)."""
        from app.core.security import get_password_hash

        staff = Staff(
            staff_id="ZERO001",
            full_name="Zero Salary Staff",
            username="zerosalary",
            email="zero@bookstream.com",
            password_hash=get_password_hash("pass123"),
            role="Sales",
            salary=0.00,  # Zero is valid
        )
        db_session.add(staff)
        db_session.commit()
        assert float(staff.salary) == 0.00


class TestSpecialCharacters:
    """Test special character handling in text fields."""

    def test_product_name_special_characters(self, db_session, test_manufacturer):
        """Test product with special characters in name."""
        special_name = "Product™ with 'quotes' & <symbols> (test)"
        product = Product(
            name=special_name,
            price=99.99,
            stock_quantity=100,
            tax_id_number=test_manufacturer.tax_id_number,
        )
        db_session.add(product)
        db_session.commit()
        db_session.refresh(product)
        assert product.name == special_name

    def test_product_description_unicode(self, db_session, test_manufacturer):
        """Test product with unicode characters in description."""
        unicode_desc = "Product with émojis 🎉 and spëcial çharacters"
        product = Product(
            name="Unicode Product",
            price=99.99,
            stock_quantity=100,
            description=unicode_desc,
            tax_id_number=test_manufacturer.tax_id_number,
        )
        db_session.add(product)
        db_session.commit()
        db_session.refresh(product)
        assert product.description == unicode_desc

    def test_customer_name_special_characters(self, db_session):
        """Test customer with special characters in name."""
        from app.core.security import get_password_hash
        from datetime import date

        special_name = "O'Brien-Smith (Jr.)"
        customer = Customer(
            full_name=special_name,
            username="obrien",
            email="obrien@example.com",
            password_hash=get_password_hash("pass123"),
            birthdate=date(1990, 1, 1),
            default_address="123 Test St",
        )
        db_session.add(customer)
        db_session.commit()
        db_session.refresh(customer)
        assert customer.full_name == special_name
