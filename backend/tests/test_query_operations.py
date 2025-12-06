"""
Query and Filter Operation Tests
Tests for search, filtering, sorting, and pagination at database level.
"""
import pytest

from app.models.entities import Product, CustomerOrder, Staff, Voucher, Author, Publisher, Manufacturer
from sqlalchemy import select


class TestProductQueries:
    """Test product query operations."""

    def test_search_products(self, db_session, test_manufacturer):
        """Test searching products by name."""
        # Create test products
        for i in range(3):
            product = Product(
                name=f"Searchable Product {i}",
                price=100.00,
                stock_quantity=100,
                tax_id_number=test_manufacturer.tax_id_number,
            )
            db_session.add(product)
        db_session.commit()

        # Search for products
        results = db_session.execute(
            select(Product).where(Product.name.like("%Searchable%"))
        ).scalars().all()
        assert len(results) >= 3

    def test_filter_products_by_price(self, db_session, test_manufacturer):
        """Test filtering products by price range."""
        # Create products with different prices
        for i, price in enumerate([50.00, 100.00, 150.00]):
            product = Product(
                name=f"Price Product {i}",
                price=price,
                stock_quantity=100,
                tax_id_number=test_manufacturer.tax_id_number,
            )
            db_session.add(product)
        db_session.commit()

        # Filter by price range
        results = db_session.execute(
            select(Product).where(Product.price.between(75, 125))
        ).scalars().all()
        assert len(results) >= 1

    def test_sort_products_by_name(self, db_session, test_manufacturer):
        """Test sorting products by name."""
        # Create products
        names = ["Zebra", "Alpha", "Beta"]
        for name in names:
            product = Product(
                name=name,
                price=100.00,
                stock_quantity=100,
                tax_id_number=test_manufacturer.tax_id_number,
            )
            db_session.add(product)
        db_session.commit()

        # Sort by name
        results = db_session.execute(
            select(Product).order_by(Product.name)
        ).scalars().all()
        assert len(results) >= 3


class TestOrderQueries:
    """Test order query operations."""

    def test_filter_orders_by_status(self, db_session, test_customer, test_staff):
        """Test filtering orders by status."""
        # Create orders with different statuses
        for status in ["Pending", "Processing", "Completed"]:
            order = CustomerOrder(
                customer_id=test_customer.customer_id,
                staff_id=test_staff.staff_id,
                order_status=status,
            )
            db_session.add(order)
        db_session.commit()

        # Filter by status
        results = db_session.execute(
            select(CustomerOrder).where(CustomerOrder.order_status == "Pending")
        ).scalars().all()
        assert len(results) >= 1

    def test_sort_orders_by_date(self, db_session, test_customer, test_staff):
        """Test sorting orders by date."""
        # Create orders
        for i in range(3):
            order = CustomerOrder(
                customer_id=test_customer.customer_id,
                staff_id=test_staff.staff_id,
                order_status="Pending",
            )
            db_session.add(order)
        db_session.commit()

        # Sort by date
        results = db_session.execute(
            select(CustomerOrder).order_by(CustomerOrder.order_date.desc())
        ).scalars().all()
        assert len(results) >= 3


class TestStaffQueries:
    """Test staff query operations."""

    def test_filter_staff_by_role(self, db_session):
        """Test filtering staff by role."""
        from app.core.security import get_password_hash
        
        # Create staff with different roles
        for i, role in enumerate(["Sales", "Manager", "Admin"]):
            staff = Staff(
                staff_id=f"ROL{i:04d}",
                full_name=f"{role} Staff",
                username=f"{role.lower()}staff{i}",
                email=f"{role.lower()}{i}@bookstream.com",
                password_hash=get_password_hash("pass123"),
                role=role,
                salary=50000.00,
            )
            db_session.add(staff)
        db_session.commit()

        # Filter by role
        results = db_session.execute(
            select(Staff).where(Staff.role == "Sales")
        ).scalars().all()
        assert len(results) >= 1


class TestCatalogQueries:
    """Test catalog entity query operations."""

    def test_search_authors(self, db_session):
        """Test searching authors."""
        # Create authors
        for i in range(3):
            author = Author(
                full_name=f"Search Author {i}",
                genre="Fiction",
            )
            db_session.add(author)
        db_session.commit()

        # Search
        results = db_session.execute(
            select(Author).where(Author.full_name.like("%Search%"))
        ).scalars().all()
        assert len(results) >= 3

    def test_search_publishers(self, db_session):
        """Test searching publishers."""
        # Create publishers
        for i in range(2):
            publisher = Publisher(
                name=f"Search Publisher {i}",
                address="Test Address",
            )
            db_session.add(publisher)
        db_session.commit()

        # Search
        results = db_session.execute(
            select(Publisher).where(Publisher.name.like("%Search%"))
        ).scalars().all()
        assert len(results) >= 2
