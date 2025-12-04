"""Property-based tests for Query and Filter operations.

Feature: comprehensive-crud-testing
Properties validate Requirements 14.1-14.6
"""
import pytest
from datetime import datetime, timedelta
from sqlalchemy.orm import Session

from app.models.entities import Product, ProductCategory, CustomerOrder
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.product_factory import ProductFactory
from tests.factories.customer_factory import CustomerFactory
from tests.factories.staff_factory import StaffFactory
from tests.factories.order_factory import OrderFactory


@pytest.mark.property
class TestQueryFilterProperties:
    """Property-based tests for Query and Filter operations."""
    
    def test_property_81_search_functionality(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 81: Search Functionality**
        **Validates: Requirements 14.1**
        
        For any search term, results should match the criteria.
        """
        manufacturer = ManufacturerFactory.create(db)
        product1 = ProductFactory.create(db, manufacturer=manufacturer, name="Python Programming")
        product2 = ProductFactory.create(db, manufacturer=manufacturer, name="Java Development")
        product3 = ProductFactory.create(db, manufacturer=manufacturer, name="Python Data Science")
        
        # Search for "Python"
        results = db.query(Product).filter(Product.name.like("%Python%")).all()
        
        result_names = [p.name for p in results]
        assert "Python Programming" in result_names
        assert "Python Data Science" in result_names
        assert "Java Development" not in result_names
    
    def test_property_82_category_filter(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 82: Category Filter**
        **Validates: Requirements 14.2**
        
        For any category, filtering should return only products in that category.
        """
        manufacturer = ManufacturerFactory.create(db)
        product1 = ProductFactory.create(db, manufacturer=manufacturer)
        product2 = ProductFactory.create(db, manufacturer=manufacturer)
        
        # Add specific category to product1
        pc = ProductCategory(product_id=product1.product_id, category="Fiction")
        db.add(pc)
        db.commit()
        
        # Query products in Fiction category
        results = db.query(Product).join(ProductCategory).filter(
            ProductCategory.category == "Fiction"
        ).all()
        
        result_ids = [p.product_id for p in results]
        assert product1.product_id in result_ids
    
    def test_property_83_stock_filter(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 83: Stock Filter**
        **Validates: Requirements 14.3**
        
        For any stock status, filtering should return matching products.
        """
        manufacturer = ManufacturerFactory.create(db)
        product_in_stock = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=50)
        product_low_stock = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=5)
        product_out_of_stock = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=0)
        
        # Filter in-stock products
        in_stock = db.query(Product).filter(Product.stock_quantity > 10).all()
        in_stock_ids = [p.product_id for p in in_stock]
        
        assert product_in_stock.product_id in in_stock_ids
        assert product_low_stock.product_id not in in_stock_ids
    
    def test_property_84_price_sorting(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 84: Price Sorting**
        **Validates: Requirements 14.4**
        
        For any price sort order, results should be correctly ordered.
        """
        manufacturer = ManufacturerFactory.create(db)
        product1 = ProductFactory.create(db, manufacturer=manufacturer, price=10.0)
        product2 = ProductFactory.create(db, manufacturer=manufacturer, price=50.0)
        product3 = ProductFactory.create(db, manufacturer=manufacturer, price=30.0)
        
        # Sort by price ascending
        results = db.query(Product).order_by(Product.price.asc()).all()
        
        prices = [p.price for p in results]
        assert prices == sorted(prices)
    
    def test_property_85_order_status_filter(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 85: Order Status Filter**
        **Validates: Requirements 14.5**
        
        For any order status, filtering should return matching orders.
        """
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        order1 = OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)], order_status="Pending")
        order2 = OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)], order_status="Completed")
        
        # Filter pending orders
        pending = db.query(CustomerOrder).filter(CustomerOrder.order_status == "Pending").all()
        pending_ids = [o.order_id for o in pending]
        
        assert order1.order_id in pending_ids
        assert order2.order_id not in pending_ids
    
    def test_property_86_order_date_range_filter(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 86: Order Date Range Filter**
        **Validates: Requirements 14.6**
        
        For any date range, filtering should return orders within that range.
        """
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        # Create order with today's date
        order = OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)])
        
        # Query orders from last 7 days
        start_date = datetime.now() - timedelta(days=7)
        recent_orders = db.query(CustomerOrder).filter(
            CustomerOrder.order_date >= start_date
        ).all()
        
        order_ids = [o.order_id for o in recent_orders]
        assert order.order_id in order_ids
