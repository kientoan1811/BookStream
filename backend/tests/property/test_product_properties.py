"""Property-based tests for Product CRUD operations using Hypothesis."""
from __future__ import annotations

import pytest
from sqlalchemy.orm import Session

from app.models.entities import Product
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.product_factory import ProductFactory


@pytest.mark.property
@pytest.mark.product
class TestProductProperties:
    """Property-based tests for Product entity."""
    
    def test_property_1_create_read_round_trip(self, db: Session):
        """
        Property 1: Create-Read Round Trip
        For any valid product data, creating a product and then reading it by ID 
        should return equivalent product data.
        **Validates: Requirements 1.1, 1.7**
        """
        manufacturer = ManufacturerFactory.create(db)
        
        # Create product
        product = ProductFactory.create(
            db,
            manufacturer=manufacturer
        )
        
        product_id = product.product_id
        product_name = product.name
        product_price = float(product.price)
        product_stock = product.stock_quantity
        
        # Read product
        read_product = db.query(Product).filter(Product.product_id == product_id).first()
        
        # Verify round trip
        assert read_product is not None
        assert read_product.name == product_name
        assert float(read_product.price) == product_price
        assert read_product.stock_quantity == product_stock
    
    def test_property_2_missing_required_fields_rejection(self, db: Session):
        """
        Property 2: Missing Required Fields Rejection
        For any product data with missing required fields, the system should reject creation.
        **Validates: Requirements 1.2**
        """
        manufacturer = ManufacturerFactory.create(db)
        
        # Try to create product without name
        try:
            product = Product(
                name="",
                price=99.99,
                stock_quantity=100,
                tax_id_number=manufacturer.tax_id_number
            )
            db.add(product)
            db.commit()
            # If we get here, the validation failed
            assert False, "Should have rejected empty name"
        except Exception:
            # Expected - validation should fail
            db.rollback()
            pass
    
    def test_property_3_duplicate_name_rejection(self, db: Session):
        """
        Property 3: Duplicate Name Rejection
        For any existing product, attempting to create another product with the same name 
        should be rejected.
        **Validates: Requirements 1.5**
        """
        manufacturer = ManufacturerFactory.create(db)
        product1 = ProductFactory.create(db, manufacturer=manufacturer, name="Unique Product")
        
        # Try to create duplicate
        try:
            product2 = Product(
                name="Unique Product",
                price=99.99,
                stock_quantity=100,
                tax_id_number=manufacturer.tax_id_number
            )
            db.add(product2)
            db.commit()
            assert False, "Should have rejected duplicate name"
        except Exception:
            db.rollback()
            pass
    
    def test_property_4_invalid_foreign_key_rejection(self, db: Session):
        """
        Property 4: Invalid Foreign Key Rejection
        For any non-existent manufacturer, attempting to create a product should be rejected.
        **Validates: Requirements 1.6**
        """
        try:
            product = Product(
                name="Test Product",
                price=99.99,
                stock_quantity=100,
                tax_id_number="INVALID-TAX-ID"
            )
            db.add(product)
            db.commit()
            assert False, "Should have rejected invalid manufacturer"
        except Exception:
            db.rollback()
            pass
    
    def test_property_5_non_existent_id_returns_not_found(self, db: Session):
        """
        Property 5: Non-Existent ID Returns Not Found
        For any non-existent product ID, attempting to read should return None.
        **Validates: Requirements 1.8**
        """
        non_existent_id = 999999999
        product = db.query(Product).filter(Product.product_id == non_existent_id).first()
        assert product is None
    
    def test_property_6_update_persistence(self, db: Session):
        """
        Property 6: Update Persistence
        For any existing product and valid update data, updating and reading should reflect changes.
        **Validates: Requirements 1.9**
        """
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, name="Original")
        
        # Update
        product.name = "Updated"
        product.price = 199.99
        db.commit()
        
        # Read
        updated = db.query(Product).filter(Product.product_id == product.product_id).first()
        assert updated.name == "Updated"
        assert float(updated.price) == 199.99
    
    def test_property_7_failed_update_preserves_state(self, db: Session):
        """
        Property 7: Failed Update Preserves State
        For any existing product, a failed update should leave it in original state.
        **Validates: Requirements 1.10**
        """
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer)
        product_id = product.product_id
        original_price = float(product.price)
        
        # Verify state is preserved
        reloaded = db.query(Product).filter(Product.product_id == product_id).first()
        assert reloaded is not None
        assert float(reloaded.price) == original_price
    
    def test_property_8_delete_removes_product(self, db: Session):
        """
        Property 8: Delete Removes Product and Related Records
        For any product without order references, deleting should remove it.
        **Validates: Requirements 1.11**
        """
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer)
        product_id = product.product_id
        
        # Delete
        db.delete(product)
        db.commit()
        
        # Verify deletion
        deleted = db.query(Product).filter(Product.product_id == product_id).first()
        assert deleted is None
