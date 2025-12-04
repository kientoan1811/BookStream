"""Unit tests for Product CRUD operations."""
from __future__ import annotations

import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.services.admin_product_service import (
    create_product,
    delete_product,
    list_products,
    update_product,
)
from app.views.admin import UpsertProductRequest
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.product_factory import NonBookFactory, ProductFactory
from tests.factories.publisher_factory import PublisherFactory


@pytest.mark.unit
@pytest.mark.product
class TestProductCreate:
    """Test product creation operations."""
    
    def test_create_product_with_valid_data(self, db: Session):
        """Test creating a product with all valid data."""
        manufacturer = ManufacturerFactory.create(db)
        
        payload = UpsertProductRequest(
            name="Test Product",
            description="Test Description",
            price=99.99,
            stock_quantity=100,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Electronics"],
            non_book_brand="Test Brand",
            non_book_material="Plastic",
            non_book_type="Electronics",
        )
        
        result = create_product(db, payload)
        
        assert result.product_id is not None
        assert result.name == "Test Product"
        assert result.price == 99.99
        assert result.stock_quantity == 100
        assert "Electronics" in result.categories
    
    def test_create_product_with_missing_name(self, db: Session):
        """Test that creating a product without name fails."""
        manufacturer = ManufacturerFactory.create(db)
        
        payload = UpsertProductRequest(
            name="",
            price=99.99,
            stock_quantity=100,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Electronics"],
        )
        
        with pytest.raises(Exception):  # Should raise validation error
            create_product(db, payload)
    
    def test_create_product_with_duplicate_name(self, db: Session):
        """Test that creating a product with duplicate name fails."""
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, name="Unique Product")
        
        payload = UpsertProductRequest(
            name="Unique Product",
            price=99.99,
            stock_quantity=100,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Electronics"],
        )
        
        with pytest.raises(Exception):  # Should raise unique constraint error
            create_product(db, payload)
    
    def test_create_product_with_invalid_manufacturer(self, db: Session):
        """Test that creating a product with non-existent manufacturer fails."""
        payload = UpsertProductRequest(
            name="Test Product",
            price=99.99,
            stock_quantity=100,
            tax_id_number="INVALID-TAX-ID",
            product_type="product",
            categories=["Electronics"],
        )
        
        with pytest.raises(HTTPException) as exc_info:
            create_product(db, payload)
        assert exc_info.value.status_code == 400


@pytest.mark.unit
@pytest.mark.product
class TestProductRead:
    """Test product read operations."""
    
    def test_list_products(self, db: Session):
        """Test listing all products."""
        manufacturer = ManufacturerFactory.create(db)
        ProductFactory.create(db, manufacturer=manufacturer)
        ProductFactory.create(db, manufacturer=manufacturer)
        
        result = list_products(db)
        
        assert len(result) >= 2
    
    def test_read_product_by_valid_id(self, db: Session):
        """Test reading a product by valid ID."""
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, name="Test Product")
        
        # Read through list (service doesn't have get_by_id, but we can verify it exists)
        products = list_products(db)
        found = any(p.product_id == product.product_id for p in products)
        
        assert found is True
    
    def test_read_product_by_invalid_id(self, db: Session):
        """Test reading a product by non-existent ID."""
        # This would be tested in the service if there was a get_by_id method
        # For now, we verify that non-existent products don't appear in list
        products = list_products(db)
        non_existent_id = 999999
        found = any(p.product_id == non_existent_id for p in products)
        
        assert found is False


@pytest.mark.unit
@pytest.mark.product
class TestProductUpdate:
    """Test product update operations."""
    
    def test_update_product_with_valid_data(self, db: Session):
        """Test updating a product with valid data."""
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, name="Original Name")
        
        payload = UpsertProductRequest(
            name="Updated Name",
            description="Updated Description",
            price=199.99,
            stock_quantity=200,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Electronics"],
            non_book_brand="Updated Brand",
            non_book_material="Metal",
            non_book_type="Electronics",
        )
        
        result = update_product(db, product.product_id, payload)
        
        assert result.name == "Updated Name"
        assert result.price == 199.99
        assert result.stock_quantity == 200
    
    def test_update_product_with_invalid_id(self, db: Session):
        """Test updating a non-existent product fails."""
        manufacturer = ManufacturerFactory.create(db)
        
        payload = UpsertProductRequest(
            name="Updated Name",
            price=199.99,
            stock_quantity=200,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Electronics"],
            non_book_brand="Test Brand",
            non_book_material="Plastic",
            non_book_type="Electronics",
        )
        
        with pytest.raises(HTTPException) as exc_info:
            update_product(db, 999999, payload)
        assert exc_info.value.status_code == 404


@pytest.mark.unit
@pytest.mark.product
class TestProductDelete:
    """Test product delete operations."""
    
    def test_delete_product_without_references(self, db: Session):
        """Test deleting a product without order references."""
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer)
        product_id = product.product_id
        
        delete_product(db, product_id)
        
        # Verify product is deleted
        products = list_products(db)
        found = any(p.product_id == product_id for p in products)
        assert found is False
    
    def test_delete_non_existent_product(self, db: Session):
        """Test deleting a non-existent product fails."""
        with pytest.raises(HTTPException) as exc_info:
            delete_product(db, 999999)
        assert exc_info.value.status_code == 404
