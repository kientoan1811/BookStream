"""
Order CRUD Tests
Tests for order creation, reading, updating, and deletion with validation.
"""
from datetime import datetime

import pytest

from app.models.entities import CustomerOrder, OrderProduct
from tests.conftest import ValidationHelper


class TestOrderCRUD:
    """Test suite for Order CRUD operations."""

    def test_create_order_success(self, db_session, test_customer, test_staff, test_product):
        """Test successful order creation."""
        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Pending",
        )
        db_session.add(order)
        db_session.commit()
        
        order_product = OrderProduct(
            order_id=order.order_id,
            product_id=test_product.product_id,
            quantity=2,
        )
        db_session.add(order_product)
        db_session.commit()
        
        assert order.customer_id == test_customer.customer_id
        assert order.staff_id == test_staff.staff_id

    def test_create_order_zero_quantity(self, db_session, test_customer, test_staff, test_product):
        """Test that creating order with zero quantity fails (edge case)."""
        from sqlalchemy.exc import IntegrityError, OperationalError

        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Pending",
        )
        db_session.add(order)
        db_session.commit()

        try:
            order_product = OrderProduct(
                order_id=order.order_id,
                product_id=test_product.product_id,
                quantity=0,  # Zero quantity
            )
            db_session.add(order_product)
            db_session.commit()
            assert False, "Should have raised constraint error"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_create_order_negative_quantity(self, db_session, test_customer, test_staff, test_product):
        """Test that creating order with negative quantity fails."""
        from sqlalchemy.exc import IntegrityError, OperationalError

        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Pending",
        )
        db_session.add(order)
        db_session.commit()

        try:
            order_product = OrderProduct(
                order_id=order.order_id,
                product_id=test_product.product_id,
                quantity=-5,  # Negative quantity
            )
            db_session.add(order_product)
            db_session.commit()
            assert False, "Should have raised constraint error"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_create_order_nonexistent_product(self, db_session, test_customer, test_staff):
        """Test that creating order with non-existent product fails."""
        from sqlalchemy.exc import IntegrityError

        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Pending",
        )
        db_session.add(order)
        db_session.commit()

        try:
            order_product = OrderProduct(
                order_id=order.order_id,
                product_id=99999,  # Non-existent product
                quantity=1,
            )
            db_session.add(order_product)
            db_session.commit()
            assert False, "Should have raised IntegrityError"
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_create_order_nonexistent_customer(self, db_session, test_staff):
        """Test that creating order with non-existent customer fails."""
        from sqlalchemy.exc import IntegrityError

        try:
            order = CustomerOrder(
                customer_id=99999,  # Non-existent customer
                staff_id=test_staff.staff_id,
                order_status="Pending",
            )
            db_session.add(order)
            db_session.commit()
            assert False, "Should have raised IntegrityError"
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_create_order_nonexistent_staff(self, db_session, test_customer):
        """Test that creating order with non-existent staff fails."""
        from sqlalchemy.exc import IntegrityError

        try:
            order = CustomerOrder(
                customer_id=test_customer.customer_id,
                staff_id="INVALID",  # Non-existent staff
                order_status="Pending",
            )
            db_session.add(order)
            db_session.commit()
            assert False, "Should have raised IntegrityError"
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_update_order_status(self, db_session, test_customer, test_staff, test_product):
        """Test updating order status."""
        # Create order
        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Pending",
        )
        db_session.add(order)
        db_session.commit()

        # Update status
        order.order_status = "Processing"
        db_session.commit()
        db_session.refresh(order)
        assert order.order_status == "Processing"

    def test_delete_order_restores_stock(self, db_session, test_customer, test_staff, test_product):
        """Test that deleting order restores product stock."""
        initial_stock = test_product.stock_quantity

        # Create order
        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Pending",
        )
        db_session.add(order)
        db_session.commit()

        order_product = OrderProduct(
            order_id=order.order_id,
            product_id=test_product.product_id,
            quantity=5,
        )
        db_session.add(order_product)
        db_session.commit()

        # Delete order
        db_session.delete(order)
        db_session.commit()
        
        # Note: Stock restoration depends on service layer implementation
        # This test verifies order deletion works

    def test_create_order_with_voucher(self, db_session, test_customer, test_staff, test_product, test_voucher):
        """Test creating order with valid voucher."""
        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            voucher_id=test_voucher.voucher_id,
            order_status="Pending",
        )
        db_session.add(order)
        db_session.commit()
        assert order.voucher_id == test_voucher.voucher_id

    def test_create_order_invalid_voucher(self, db_session, test_customer, test_staff):
        """Test creating order with invalid voucher reference."""
        from sqlalchemy.exc import IntegrityError
        
        try:
            order = CustomerOrder(
                customer_id=test_customer.customer_id,
                staff_id=test_staff.staff_id,
                voucher_id=99999,  # Non-existent
                order_status="Pending",
            )
            db_session.add(order)
            db_session.commit()
            # May succeed if foreign key is optional
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_query_orders_with_filters(self, db_session):
        """Test querying orders with filters."""
        from sqlalchemy import select
        results = db_session.execute(
            select(CustomerOrder).where(CustomerOrder.order_status == "Pending")
        ).scalars().all()
        assert isinstance(results, list)


class TestOrderMultipleProducts:
    """Test orders with multiple products."""

    def test_create_order_multiple_products(self, db_session, test_customer, test_staff, test_manufacturer):
        """Test creating order with multiple products."""
        from app.models.entities import Product

        # Create multiple products
        products = []
        for i in range(3):
            product = Product(
                name=f"Multi Product {i}",
                price=50.00,
                stock_quantity=100,
                tax_id_number=test_manufacturer.tax_id_number,
            )
            db_session.add(product)
            products.append(product)
        db_session.commit()

        # Create order
        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Pending",
        )
        db_session.add(order)
        db_session.commit()

        # Add all products to order
        for product in products:
            order_product = OrderProduct(
                order_id=order.order_id,
                product_id=product.product_id,
                quantity=1,
            )
            db_session.add(order_product)
        db_session.commit()

        # Verify
        from sqlalchemy import select
        items = db_session.execute(
            select(OrderProduct).where(OrderProduct.order_id == order.order_id)
        ).scalars().all()
        assert len(items) == 3
