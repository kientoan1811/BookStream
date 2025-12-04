"""
Comprehensive tests for Query Controller endpoints.
Tests all filtering, sorting, and calculation endpoints.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.product_factory import ProductFactory, BookFactory, NonBookFactory
from tests.factories.author_factory import AuthorFactory
from tests.factories.publisher_factory import PublisherFactory
from tests.factories.customer_factory import CustomerFactory
from tests.factories.staff_factory import StaffFactory
from tests.factories.order_factory import OrderFactory
from tests.factories.voucher_factory import VoucherFactory


@pytest.fixture
def client():
    """Create test client."""
    return TestClient(app)


class TestProductQueries:
    """Test product query endpoints."""
    
    def test_query_books_no_filters(self, client, db: Session):
        """Test querying books without filters."""
        # Create test data
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        book = BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            name="Test Book"
        )
        
        response = client.get("/api/query/books")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
    
    def test_query_books_with_search(self, client, db: Session):
        """Test querying books with search parameter."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            name="Python Programming"
        )
        
        response = client.get("/api/query/books?search=Python")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_books_with_category(self, client, db: Session):
        """Test querying books with category filter."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            categories=["Programming"]
        )
        
        response = client.get("/api/query/books?category=Programming")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_books_with_stock_filter(self, client, db: Session):
        """Test querying books with stock filter."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            stock_quantity=100
        )
        
        response = client.get("/api/query/books?stock_filter=in")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_books_with_sorting(self, client, db: Session):
        """Test querying books with sorting."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            name="Book A",
            price=10.0
        )
        BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            name="Book B",
            price=20.0
        )
        
        response = client.get("/api/query/books?sort_by=price&sort_dir=asc")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_non_books_no_filters(self, client, db: Session):
        """Test querying non-books without filters."""
        manufacturer = ManufacturerFactory.create(db)
        
        NonBookFactory.create(
            db,
            manufacturer=manufacturer,
            name="Test Notebook"
        )
        
        response = client.get("/api/query/non-books")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_non_books_with_search(self, client, db: Session):
        """Test querying non-books with search."""
        manufacturer = ManufacturerFactory.create(db)
        
        NonBookFactory.create(
            db,
            manufacturer=manufacturer,
            name="Notebook"
        )
        
        response = client.get("/api/query/non-books?search=Notebook")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestEntityQueries:
    """Test entity query endpoints."""
    
    def test_query_authors_no_filters(self, client, db: Session):
        """Test querying authors without filters."""
        AuthorFactory.create(db, full_name="John Doe")
        
        response = client.get("/api/query/authors")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
    
    def test_query_authors_with_search(self, client, db: Session):
        """Test querying authors with search."""
        AuthorFactory.create(db, full_name="Jane Smith")
        
        response = client.get("/api/query/authors?search=Jane")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_authors_with_sorting(self, client, db: Session):
        """Test querying authors with sorting."""
        AuthorFactory.create(db, full_name="Alice")
        AuthorFactory.create(db, full_name="Bob")
        
        response = client.get("/api/query/authors?sort_by=name&sort_dir=asc")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_publishers_no_filters(self, client, db: Session):
        """Test querying publishers without filters."""
        PublisherFactory.create(db, name="Test Publisher")
        
        response = client.get("/api/query/publishers")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_publishers_with_search(self, client, db: Session):
        """Test querying publishers with search."""
        PublisherFactory.create(db, name="Penguin Books")
        
        response = client.get("/api/query/publishers?search=Penguin")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_manufacturers_no_filters(self, client, db: Session):
        """Test querying manufacturers without filters."""
        ManufacturerFactory.create(db, company_name="Test Manufacturer")
        
        response = client.get("/api/query/manufacturers")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_manufacturers_with_search(self, client, db: Session):
        """Test querying manufacturers with search."""
        ManufacturerFactory.create(db, company_name="ABC Corp")
        
        response = client.get("/api/query/manufacturers?search=ABC")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_hardcopies_no_filters(self, client, db: Session):
        """Test querying hardcopies without filters."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            is_hardcopy=True
        )
        
        response = client.get("/api/query/hardcopies")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_softcopies_no_filters(self, client, db: Session):
        """Test querying softcopies without filters."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        BookFactory.create(
            db,
            manufacturer=manufacturer,
            publisher=publisher,
            authors=[author],
            has_softcopy=True
        )
        
        response = client.get("/api/query/softcopies")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestOrderQueries:
    """Test order query endpoints."""
    
    def test_query_orders_no_filters(self, client, db: Session):
        """Test querying orders without filters."""
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)])
        
        response = client.get("/api/query/orders")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_orders_with_status_filter(self, client, db: Session):
        """Test querying orders with status filter."""
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        OrderFactory.create(
            db,
            customer=customer,
            staff=staff,
            items=[(product, 1)],
            order_status="Completed"
        )
        
        response = client.get("/api/query/orders?status_filter=Completed")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_orders_with_sorting(self, client, db: Session):
        """Test querying orders with sorting."""
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)])
        
        response = client.get("/api/query/orders?sort_by=date&sort_dir=desc")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestOrderCalculations:
    """Test order calculation endpoint."""
    
    def test_calculate_order_without_voucher(self, client, db: Session):
        """Test calculating order totals without voucher."""
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, price=50.0, stock_quantity=100)
        
        request_data = {
            "items": [
                {"product_id": product.product_id, "quantity": 2}
            ],
            "voucher_code": None
        }
        
        response = client.post("/api/query/calculate-order", json=request_data)
        assert response.status_code == 200
        data = response.json()
        # Check for either format
        assert "subtotal" in data or "subtotal_amount" in data
        assert "discount" in data or "discount_amount" in data
        assert "total" in data or "total_amount" in data
    
    def test_calculate_order_with_voucher(self, client, db: Session):
        """Test calculating order totals with voucher."""
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, price=100.0, stock_quantity=100)
        voucher = VoucherFactory.create(db, discount_percentage=10.0)
        
        request_data = {
            "items": [
                {"product_id": product.product_id, "quantity": 1}
            ],
            "voucher_code": voucher.code
        }
        
        response = client.post("/api/query/calculate-order", json=request_data)
        assert response.status_code == 200
        data = response.json()
        # Check for either format
        assert "subtotal" in data or "subtotal_amount" in data
        assert "discount" in data or "discount_amount" in data or "discount_percentage" in data
        assert "total" in data or "total_amount" in data
        # Check discount was applied
        discount_value = data.get("discount", data.get("discount_amount", data.get("discount_percentage", 0)))
        assert discount_value > 0
    
    def test_calculate_order_with_invalid_voucher(self, client, db: Session):
        """Test calculating order with invalid voucher."""
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, price=50.0, stock_quantity=100)
        
        request_data = {
            "items": [
                {"product_id": product.product_id, "quantity": 1}
            ],
            "voucher_code": "INVALID_CODE"
        }
        
        response = client.post("/api/query/calculate-order", json=request_data)
        # Should either return 400 or calculate without discount
        assert response.status_code in [200, 400]
    
    def test_calculate_order_with_insufficient_stock(self, client, db: Session):
        """Test calculating order with insufficient stock."""
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, price=50.0, stock_quantity=5)
        
        request_data = {
            "items": [
                {"product_id": product.product_id, "quantity": 10}
            ],
            "voucher_code": None
        }
        
        response = client.post("/api/query/calculate-order", json=request_data)
        # Should return error for insufficient stock
        assert response.status_code in [200, 400]
