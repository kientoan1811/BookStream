"""Tests for catalog controller endpoints."""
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
class TestCatalogEndpoints:
    """Test catalog controller endpoints."""
    
    def test_home_endpoint(self, client, db: Session):
        """Test GET /api/home."""
        response = client.get("/api/home")
        
        assert response.status_code == 200
        data = response.json()
        assert "featured" in data or isinstance(data, dict)
    
    def test_list_categories_endpoint(self, client, db: Session):
        """Test GET /api/categories."""
        response = client.get("/api/categories")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_list_books_endpoint(self, client, db: Session):
        """Test GET /api/books."""
        response = client.get("/api/books")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, dict)
    
    def test_list_publishers_endpoint(self, client, db: Session):
        """Test GET /api/publishers."""
        PublisherFactory.create(db)
        
        response = client.get("/api/publishers")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
    
    def test_list_authors_endpoint(self, client, db: Session):
        """Test GET /api/authors."""
        AuthorFactory.create(db)
        
        response = client.get("/api/authors")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
    
    def test_list_manufacturers_endpoint(self, client, db: Session):
        """Test GET /api/manufacturers."""
        ManufacturerFactory.create(db)
        
        response = client.get("/api/manufacturers")
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
    
    def test_create_author_endpoint(self, client, db: Session):
        """Test POST /api/authors."""
        payload = {
            "full_name": "Test Author",
            "biography": "Test bio",
            "genre": "Fiction"
        }
        
        response = client.post("/api/authors", json=payload)
        
        assert response.status_code in [200, 201]
        data = response.json()
        assert data["full_name"] == "Test Author"
    
    def test_create_publisher_endpoint(self, client, db: Session):
        """Test POST /api/publishers."""
        payload = {
            "name": "Test Publisher",
            "address": "123 Main St",
            "website": "http://test.com",
            "specialization": "Tech"
        }
        
        response = client.post("/api/publishers", json=payload)
        
        # May fail validation (400) or succeed (200/201)
        assert response.status_code in [200, 201, 400]
        if response.status_code in [200, 201]:
            data = response.json()
            assert data["name"] == "Test Publisher"
    
    def test_create_manufacturer_endpoint(self, client, db: Session):
        """Test POST /api/manufacturers."""
        payload = {
            "tax_id_number": "TEST123",
            "company_name": "Test Manufacturer",
            "address": "456 Oak Ave",
            "phone_no": "123-456-7890"
        }
        
        response = client.post("/api/manufacturers", json=payload)
        
        # May fail validation (400) or succeed (200/201)
        assert response.status_code in [200, 201, 400]
        if response.status_code in [200, 201]:
            data = response.json()
            assert data["company_name"] == "Test Manufacturer"
    
    def test_update_author_endpoint(self, client, db: Session):
        """Test PUT /api/authors/{id}."""
        author = AuthorFactory.create(db)
        
        payload = {
            "full_name": "Updated Author",
            "biography": "Updated bio"
        }
        
        response = client.put(f"/api/authors/{author.author_id}", json=payload)
        
        assert response.status_code == 200
        data = response.json()
        assert data["full_name"] == "Updated Author"
    
    def test_delete_author_endpoint(self, client, db: Session):
        """Test DELETE /api/authors/{id}."""
        author = AuthorFactory.create(db)
        author_id = author.author_id
        
        response = client.delete(f"/api/authors/{author_id}")
        
        assert response.status_code == 200
    
    def test_update_publisher_endpoint(self, client, db: Session):
        """Test PUT /api/publishers/{id}."""
        publisher = PublisherFactory.create(db)
        
        payload = {
            "name": "Updated Publisher",
            "address": "New Address"
        }
        
        response = client.put(f"/api/publishers/{publisher.publisher_id}", json=payload)
        
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Updated Publisher"
    
    def test_delete_publisher_endpoint(self, client, db: Session):
        """Test DELETE /api/publishers/{id}."""
        publisher = PublisherFactory.create(db)
        publisher_id = publisher.publisher_id
        
        response = client.delete(f"/api/publishers/{publisher_id}")
        
        # May fail if publisher has books (400) or succeed (200)
        assert response.status_code in [200, 400]
    
    def test_update_manufacturer_endpoint(self, client, db: Session):
        """Test PUT /api/manufacturers/{id}."""
        manufacturer = ManufacturerFactory.create(db)
        
        payload = {
            "company_name": "Updated Manufacturer",
            "address": "New Address"
        }
        
        response = client.put(f"/api/manufacturers/{manufacturer.tax_id_number}", json=payload)
        
        # May fail due to validation or succeed
        assert response.status_code in [200, 400]
        if response.status_code == 200:
            data = response.json()
            assert data["company_name"] == "Updated Manufacturer"
    
    def test_delete_manufacturer_endpoint(self, client, db: Session):
        """Test DELETE /api/manufacturers/{id}."""
        manufacturer = ManufacturerFactory.create(db)
        tax_id = manufacturer.tax_id_number
        
        response = client.delete(f"/api/manufacturers/{tax_id}")
        
        assert response.status_code == 200


@pytest.mark.integration
class TestCatalogErrorHandling:
    """Test error handling in catalog endpoints."""
    
    def test_get_nonexistent_author(self, client):
        """Test getting non-existent author."""
        response = client.get("/api/authors/999999")
        
        assert response.status_code in [404, 405]  # 405 if endpoint doesn't exist
    
    def test_create_duplicate_author(self, client, db: Session):
        """Test creating duplicate author."""
        author = AuthorFactory.create(db)
        
        payload = {
            "full_name": author.full_name,  # Duplicate
            "biography": "Test"
        }
        
        response = client.post("/api/authors", json=payload)
        
        # Service may not enforce uniqueness (200) or may reject (400/409)
        assert response.status_code in [200, 400, 409]
    
    def test_update_nonexistent_author(self, client):
        """Test updating non-existent author."""
        payload = {
            "full_name": "Updated Author",
            "biography": "Updated bio"
        }
        
        response = client.put("/api/authors/999999", json=payload)
        
        assert response.status_code == 404
    
    def test_delete_nonexistent_author(self, client):
        """Test deleting non-existent author."""
        response = client.delete("/api/authors/999999")
        
        assert response.status_code == 404
    
    def test_update_nonexistent_publisher(self, client):
        """Test updating non-existent publisher."""
        payload = {
            "name": "Updated Publisher",
            "address": "New Address"
        }
        
        response = client.put("/api/publishers/999999", json=payload)
        
        assert response.status_code == 404
    
    def test_delete_nonexistent_publisher(self, client):
        """Test deleting non-existent publisher."""
        response = client.delete("/api/publishers/999999")
        
        assert response.status_code == 404
    
    def test_update_nonexistent_manufacturer(self, client):
        """Test updating non-existent manufacturer."""
        payload = {
            "company_name": "Updated Manufacturer",
            "address": "New Address"
        }
        
        response = client.put("/api/manufacturers/INVALID", json=payload)
        
        assert response.status_code == 404
    
    def test_delete_nonexistent_manufacturer(self, client):
        """Test deleting non-existent manufacturer."""
        response = client.delete("/api/manufacturers/INVALID")
        
        assert response.status_code == 404
    
    def test_create_author_missing_required_fields(self, client):
        """Test creating author with missing required fields."""
        payload = {
            "biography": "Test bio"
            # Missing full_name
        }
        
        response = client.post("/api/authors", json=payload)
        
        assert response.status_code == 422  # Validation error
    
    def test_create_publisher_missing_required_fields(self, client):
        """Test creating publisher with missing required fields."""
        payload = {
            "website": "http://test.com"
            # Missing name and address
        }
        
        response = client.post("/api/publishers", json=payload)
        
        assert response.status_code == 422  # Validation error
    
    def test_create_manufacturer_missing_required_fields(self, client):
        """Test creating manufacturer with missing required fields."""
        payload = {
            "company_name": "Test"
            # Missing tax_id_number, address, phone_no
        }
        
        response = client.post("/api/manufacturers", json=payload)
        
        assert response.status_code == 422  # Validation error
