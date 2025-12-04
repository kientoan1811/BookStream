"""Property-based tests for Review CRUD operations.

Feature: comprehensive-crud-testing
Properties validate Requirements 8.1-8.5
"""
import pytest
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.entities import Review
from tests.factories.customer_factory import CustomerFactory
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.product_factory import ProductFactory


@pytest.mark.property
class TestReviewProperties:
    """Property-based tests for Review entity."""
    
    def test_property_53_review_creation(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 53: Review Creation**
        **Validates: Requirements 8.1**
        
        For any valid review data, creating should persist correctly.
        """
        from tests.factories.staff_factory import StaffFactory
        from tests.factories.order_factory import OrderFactory
        
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        # Create order first (required for review)
        order = OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)])
        
        review = Review(
            customer_id=customer.customer_id,
            order_id=order.order_id,
            product_id=product.product_id,
            rating=5,
            content="Great product!"
        )
        db.add(review)
        db.commit()
        
        assert review.review_id is not None
        assert review.rating == 5
    
    def test_property_54_duplicate_review_rejection(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 54: Duplicate Review Rejection**
        **Validates: Requirements 8.3**
        
        For any customer-product pair, creating duplicate review should fail.
        """
        from tests.factories.staff_factory import StaffFactory
        from tests.factories.order_factory import OrderFactory
        
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        # Create order
        order = OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)])
        
        # Create first review
        review1 = Review(
            customer_id=customer.customer_id,
            order_id=order.order_id,
            product_id=product.product_id,
            rating=5,
            content="First review"
        )
        db.add(review1)
        db.commit()
        
        # Attempt duplicate (same customer-product pair)
        with pytest.raises(IntegrityError):
            review2 = Review(
                customer_id=customer.customer_id,
                order_id=order.order_id,
                product_id=product.product_id,
                rating=4,
                content="Second review"
            )
            db.add(review2)
            db.commit()
        
        db.rollback()
    
    def test_property_55_review_read_includes_customer_details(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 55: Review Read Includes Customer Details**
        **Validates: Requirements 8.4**
        
        For any review, reading should include customer information.
        """
        from tests.factories.staff_factory import StaffFactory
        from tests.factories.order_factory import OrderFactory
        
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        # Create order
        order = OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)])
        
        review = Review(
            customer_id=customer.customer_id,
            order_id=order.order_id,
            product_id=product.product_id,
            rating=4,
            content="Good product"
        )
        db.add(review)
        db.commit()
        
        # Read review
        found = db.query(Review).filter(Review.review_id == review.review_id).first()
        
        assert found is not None
        assert found.customer is not None
        assert found.customer.customer_id == customer.customer_id
    
    def test_property_56_review_deletion(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 56: Review Deletion**
        **Validates: Requirements 8.5**
        
        For any review, deleting should remove the record.
        """
        from tests.factories.staff_factory import StaffFactory
        from tests.factories.order_factory import OrderFactory
        
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        # Create order
        order = OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)])
        
        review = Review(
            customer_id=customer.customer_id,
            order_id=order.order_id,
            product_id=product.product_id,
            rating=3,
            content="Average"
        )
        db.add(review)
        db.commit()
        
        review_id = review.review_id
        
        # Delete review
        db.delete(review)
        db.commit()
        
        # Verify deletion
        found = db.query(Review).filter(Review.review_id == review_id).first()
        assert found is None
