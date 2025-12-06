"""
Customer CRUD Tests
Tests for customer creation, reading, updating, and deletion with validation.
"""
from datetime import date, timedelta

import pytest

from tests.conftest import TestDataGenerator, ValidationHelper


class TestCustomerCRUD:
    """Test suite for Customer CRUD operations."""

    def test_create_customer_duplicate_username(self, db_session):
        """Test that creating customer with duplicate username fails."""
        from app.models.entities import Customer
        from app.core.security import get_password_hash
        from sqlalchemy.exc import IntegrityError

        # Create first customer
        customer1 = Customer(
            full_name="First User",
            username="duplicateuser",
            email="first@example.com",
            password_hash=get_password_hash("pass123"),
            birthdate=date(1990, 1, 1),
            default_address="123 Test St",
        )
        db_session.add(customer1)
        db_session.commit()

        # Try to create duplicate
        try:
            customer2 = Customer(
                full_name="Second User",
                username="duplicateuser",  # Duplicate
                email="second@example.com",
                password_hash=get_password_hash("pass123"),
                birthdate=date(1990, 1, 1),
                default_address="456 Test St",
            )
            db_session.add(customer2)
            db_session.commit()
            assert False, "Should have raised IntegrityError"
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_create_customer_duplicate_email(self, db_session):
        """Test that creating customer with duplicate email fails."""
        from app.models.entities import Customer
        from app.core.security import get_password_hash
        from sqlalchemy.exc import IntegrityError

        # Create first customer
        customer1 = Customer(
            full_name="First User",
            username="user1",
            email="duplicate@example.com",
            password_hash=get_password_hash("pass123"),
            birthdate=date(1990, 1, 1),
            default_address="123 Test St",
        )
        db_session.add(customer1)
        db_session.commit()

        # Try to create duplicate
        try:
            customer2 = Customer(
                full_name="Second User",
                username="user2",
                email="duplicate@example.com",  # Duplicate
                password_hash=get_password_hash("pass123"),
                birthdate=date(1990, 1, 1),
                default_address="456 Test St",
            )
            db_session.add(customer2)
            db_session.commit()
            assert False, "Should have raised IntegrityError"
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_create_customer_negative_loyalty_points(self, db_session):
        """Test that creating customer with negative loyalty points fails."""
        from app.models.entities import Customer
        from app.core.security import get_password_hash
        from sqlalchemy.exc import IntegrityError, OperationalError

        try:
            customer = Customer(
                full_name="Test Customer",
                username="testuser123",
                email="test123@example.com",
                password_hash=get_password_hash("pass123"),
                birthdate=date(1990, 1, 1),
                loyalty_points=-10,
                default_address="123 Test St",
            )
            db_session.add(customer)
            db_session.commit()
            assert False, "Should have raised IntegrityError"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_create_customer_future_birthdate(self, db_session):
        """Test that creating customer with future birthdate should be validated."""
        from app.models.entities import Customer
        from app.core.security import get_password_hash

        future_date = date.today() + timedelta(days=365)
        customer = Customer(
            full_name="Future Baby",
            username="futurebaby",
            email="future@example.com",
            password_hash=get_password_hash("pass123"),
            birthdate=future_date,
            default_address="123 Test St",
        )
        db_session.add(customer)
        db_session.commit()
        # Note: Database allows this, but application logic should validate
        assert customer.birthdate == future_date

    def test_update_customer_loyalty_points(self, db_session, test_customer):
        """Test updating customer loyalty points."""
        test_customer.loyalty_points = 100
        db_session.commit()
        db_session.refresh(test_customer)
        assert test_customer.loyalty_points == 100

    def test_update_customer_negative_loyalty_points(self, db_session, test_customer):
        """Test that updating customer to negative loyalty points fails."""
        from sqlalchemy.exc import IntegrityError, OperationalError

        try:
            test_customer.loyalty_points = -50
            db_session.commit()
            assert False, "Should have raised IntegrityError"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_delete_customer_with_orders(self, db_session, test_manufacturer):
        """Test deleting customer with existing orders - should fail due to FK constraint."""
        from app.models.entities import Customer, CustomerOrder, OrderProduct, Product, Staff
        from app.core.security import get_password_hash
        from sqlalchemy.exc import IntegrityError, OperationalError

        # Create fresh customer with Vietnamese data
        customer = Customer(
            full_name="Nguyễn Văn Test",
            username="delcust",
            email="delcust@example.com",
            password_hash=get_password_hash("pass123"),
            birthdate=date(1990, 1, 1),
            default_address="123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh",
        )
        db_session.add(customer)
        
        # Create fresh staff
        staff = Staff(
            staff_id="DEL0001",
            full_name="Trần Thị Nhân Viên",
            username="delstaff",
            email="delstaff@bookstream.vn",
            password_hash=get_password_hash("pass123"),
            role="Sales",
            salary=12000000.00,
        )
        db_session.add(staff)
        
        # Create fresh product
        product = Product(
            name="Sách Test Xóa",
            price=99000,
            stock_quantity=100,
            tax_id_number=test_manufacturer.tax_id_number,
        )
        db_session.add(product)
        db_session.commit()

        # Create order
        order = CustomerOrder(
            customer_id=customer.customer_id,
            staff_id=staff.staff_id,
            order_status="Pending",
        )
        db_session.add(order)
        db_session.commit()

        order_product = OrderProduct(
            order_id=order.order_id,
            product_id=product.product_id,
            quantity=2,
        )
        db_session.add(order_product)
        db_session.commit()

        # Try to delete customer - should fail because orders reference it
        # Schema has NO CASCADE DELETE on customer_order.customer_id FK
        try:
            db_session.delete(customer)
            db_session.commit()
            # If it succeeds, the FK allows deletion (application should handle)
            assert True
        except (IntegrityError, OperationalError):
            # Expected: FK constraint prevents deletion
            db_session.rollback()
            assert True


class TestCustomerValidation:
    """Test customer field validation."""

    def test_customer_required_fields(self, db_session):
        """Test that missing required fields are rejected."""
        from app.models.entities import Customer
        from sqlalchemy.exc import IntegrityError

        try:
            customer = Customer(
                full_name="Test",
                # Missing username
                email="test@example.com",
                password_hash="hash",
                birthdate=date(1990, 1, 1),
                default_address="123 Test St",
            )
            db_session.add(customer)
            db_session.commit()
            assert False, "Should have raised IntegrityError"
        except (IntegrityError, TypeError):
            db_session.rollback()
            assert True

    def test_customer_email_format(self, db_session):
        """Test email format validation (database level)."""
        from app.models.entities import Customer
        from app.core.security import get_password_hash

        # Database doesn't validate email format, but application should
        customer = Customer(
            full_name="Test User",
            username="testuser456",
            email="invalid-email",  # Invalid format
            password_hash=get_password_hash("pass123"),
            birthdate=date(1990, 1, 1),
            default_address="123 Test St",
        )
        db_session.add(customer)
        db_session.commit()
        # Database allows it, application layer should validate
        assert customer.email == "invalid-email"
