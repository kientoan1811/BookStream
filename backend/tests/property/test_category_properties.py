"""Property-based tests for Category Management operations.

Feature: comprehensive-crud-testing
Properties validate Requirements 11.1-11.4
"""
import pytest
from sqlalchemy.orm import Session

from app.models.entities import ProductCategory
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.product_factory import ProductFactory


@pytest.mark.property
class TestCategoryProperties:
    """Property-based tests for Category Management."""
    
    def test_property_67_product_requires_categories(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 67: Product Requires Categories**
        **Validates: Requirements 11.1**
        
        For any product, it should have at least one category assigned.
        """
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer)
        
        # Verify product has categories
        categories = db.query(ProductCategory).filter(
            ProductCategory.product_id == product.product_id
        ).all()
        
        assert len(categories) > 0
    
    def test_property_68_multiple_category_creation(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 68: Multiple Category Creation**
        **Validates: Requirements 11.2**
        
        For any product with multiple categories, all should be persisted.
        """
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer)
        
        # Add multiple categories
        categories_to_add = ["Fiction", "Mystery", "Thriller"]
        for category_name in categories_to_add:
            pc = ProductCategory(product_id=product.product_id, category=category_name)
            db.add(pc)
        
        db.commit()
        
        # Verify all categories were created
        stored_categories = db.query(ProductCategory).filter(
            ProductCategory.product_id == product.product_id
        ).all()
        
        stored_names = [pc.category for pc in stored_categories]
        for cat in categories_to_add:
            assert cat in stored_names
    
    def test_property_69_category_replacement(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 69: Category Replacement**
        **Validates: Requirements 11.3**
        
        For any product, updating categories should replace old with new.
        """
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer)
        
        # Remove existing categories
        db.query(ProductCategory).filter(
            ProductCategory.product_id == product.product_id
        ).delete()
        
        # Add new categories
        new_categories = ["Science", "Technology"]
        for category_name in new_categories:
            pc = ProductCategory(product_id=product.product_id, category=category_name)
            db.add(pc)
        
        db.commit()
        
        # Verify only new categories exist
        stored_categories = db.query(ProductCategory).filter(
            ProductCategory.product_id == product.product_id
        ).all()
        
        assert len(stored_categories) == len(new_categories)
        stored_names = [pc.category for pc in stored_categories]
        for cat in new_categories:
            assert cat in stored_names
    
    def test_property_70_category_cascade_delete(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 70: Category Cascade Delete**
        **Validates: Requirements 11.4**
        
        For any product, deleting should cascade delete all categories.
        """
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer)
        product_id = product.product_id
        
        # Delete product
        db.delete(product)
        db.commit()
        
        # Verify categories were deleted
        remaining_categories = db.query(ProductCategory).filter(
            ProductCategory.product_id == product_id
        ).all()
        
        assert len(remaining_categories) == 0
