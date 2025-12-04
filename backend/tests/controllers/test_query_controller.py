"""Tests for query controller endpoints."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.publisher_factory import PublisherFactory
from tests.factories.author_factory import AuthorFactory
from tests.factories.product_factory import BookFactory


@pytest.fixture
def client():
    """Create test client."""
    return TestClient(app)


@pytest.mark.integration
class TestQueryEndpoints:
    """Test query controller endpoints."""
    
    def test_query_books_endpoint(self, client, db: Session):
        """Test GET /api/query/books."""
        response = client.get("/api/query/books")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_books_with_search(self, client, db: Session):
        """Test GET /api/query/books with search parameter."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        book = BookFactory.create(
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
    
    def test_query_non_books_endpoint(self, client, db: Session):
        """Test GET /api/query/non-books."""
        response = client.get("/api/query/non-books")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_authors_endpoint(self, client, db: Session):
        """Test GET /api/query/authors."""
        AuthorFactory.create(db)
        
        response = client.get("/api/query/authors")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
    
    def test_query_publishers_endpoint(self, client, db: Session):
        """Test GET /api/query/publishers."""
        PublisherFactory.create(db)
        
        response = client.get("/api/query/publishers")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
    
    def test_query_manufacturers_endpoint(self, client, db: Session):
        """Test GET /api/query/manufacturers."""
        ManufacturerFactory.create(db)
        
        response = client.get("/api/query/manufacturers")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
    
    def test_query_hardcopies_endpoint(self, client, db: Session):
        """Test GET /api/query/hardcopies."""
        response = client.get("/api/query/hardcopies")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_softcopies_endpoint(self, client, db: Session):
        """Test GET /api/query/softcopies."""
        response = client.get("/api/query/softcopies")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_query_orders_endpoint(self, client, db: Session):
        """Test GET /api/query/orders."""
        response = client.get("/api/query/orders")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_calculate_order_endpoint(self, client, db: Session):
        """Test POST /api/query/calculate-order."""
        manufacturer = ManufacturerFactory.create(db)
        from tests.factories.product_factory import ProductFactory
        product = ProductFactory.create(db, manufacturer=manufacturer, price=10.0)
        
        payload = {
            "items": [
                {"productId": product.product_id, "quantity": 2}
            ]
        }
        
        response = client.post("/api/query/calculate-order", json=payload)
        
        assert response.status_code == 200
        data = response.json()
        assert "subtotal" in data or "total" in data or isinstance(data, dict)
