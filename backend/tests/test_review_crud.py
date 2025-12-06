"""
Review CRUD Tests
"""
from datetime import date

import pytest

from app.models.entities import Review, CustomerOrder, OrderProduct
from tests.conftest import ValidationHelper


class TestReviewCRUD:
    """Test suite for Review CRUD operations."""

    def test_create_review_rating_below_minimum(self, db_session, test_customer, test_product, test_staff):
        """Test that creating review with rating < 1 fails."""
        from sqlalchemy.exc import IntegrityError, OperationalError

        # Create order first
        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Completed",
        )
        db_session.add(order)
        db_session.commit()

        order_product = OrderProduct(
            order_id=order.order_id, product_id=test_product.product_id, quantity=1
        )
        db_session.add(order_product)
        db_session.commit()

        try:
            review = Review(
                customer_id=test_customer.customer_id,
                order_id=order.order_id,
                product_id=test_product.product_id,
                rating=0,  # Below minimum
                content="Sản phẩm không tốt",
            )
            db_session.add(review)
            db_session.commit()
            assert False, "Should have raised constraint error"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_create_review_rating_above_maximum(self, db_session, test_customer, test_product, test_staff):
        """Test that creating review with rating > 5 fails."""
        from sqlalchemy.exc import IntegrityError, OperationalError

        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Completed",
        )
        db_session.add(order)
        db_session.commit()

        order_product = OrderProduct(
            order_id=order.order_id, product_id=test_product.product_id, quantity=1
        )
        db_session.add(order_product)
        db_session.commit()

        try:
            review = Review(
                customer_id=test_customer.customer_id,
                order_id=order.order_id,
                product_id=test_product.product_id,
                rating=6,  # Above maximum
                content="Sản phẩm tuyệt vời quá!",
            )
            db_session.add(review)
            db_session.commit()
            assert False, "Should have raised constraint error"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_create_duplicate_review(self, db_session, test_customer, test_product, test_staff):
        """Test that creating duplicate review for same customer-product fails."""
        from sqlalchemy.exc import IntegrityError

        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Completed",
        )
        db_session.add(order)
        db_session.commit()

        order_product = OrderProduct(
            order_id=order.order_id, product_id=test_product.product_id, quantity=1
        )
        db_session.add(order_product)
        db_session.commit()

        # Create first review
        review1 = Review(
            customer_id=test_customer.customer_id,
            order_id=order.order_id,
            product_id=test_product.product_id,
            rating=5,
            content="First review",
        )
        db_session.add(review1)
        db_session.commit()

        # Try to create duplicate
        try:
            review2 = Review(
                customer_id=test_customer.customer_id,
                order_id=order.order_id,
                product_id=test_product.product_id,
                rating=4,
                content="Duplicate review",
            )
            db_session.add(review2)
            db_session.commit()
            assert False
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_create_review_nonexistent_product(self, db_session, test_customer, test_staff):
        """Test that creating review for non-existent product fails."""
        from sqlalchemy.exc import IntegrityError

        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Completed",
        )
        db_session.add(order)
        db_session.commit()

        try:
            review = Review(
                customer_id=test_customer.customer_id,
                order_id=order.order_id,
                product_id=99999,  # Non-existent
                rating=5,
            )
            db_session.add(review)
            db_session.commit()
            assert False
        except IntegrityError:
            db_session.rollback()
            assert True

    def test_delete_review_isolation(self, db_session, test_customer, test_product, test_staff):
        """Test that deleting review doesn't affect product or customer."""
        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Completed",
        )
        db_session.add(order)
        db_session.commit()

        order_product = OrderProduct(
            order_id=order.order_id, product_id=test_product.product_id, quantity=1
        )
        db_session.add(order_product)
        db_session.commit()

        review = Review(
            customer_id=test_customer.customer_id,
            order_id=order.order_id,
            product_id=test_product.product_id,
            rating=5,
        )
        db_session.add(review)
        db_session.commit()

        # Delete review
        db_session.delete(review)
        db_session.commit()

        # Verify product and customer still exist
        db_session.refresh(test_product)
        db_session.refresh(test_customer)
        assert test_product.product_id is not None
        assert test_customer.customer_id is not None
