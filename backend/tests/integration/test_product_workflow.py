"""Integration tests for product workflow."""
import pytest
from sqlalchemy.orm import Session

from app.services.admin_product_service import (
    create_product,
    list_products,
    update_product,
    delete_product,
)
from app.views.admin import UpsertProductRequest
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.publisher_factory import PublisherFactory
from tests.factories.author_factory import AuthorFactory


@pytest.mark.integration
class TestProductWorkflow:
    """Test complete product workflows."""
    
    def test_create_list_update_delete_workflow(self, db: Session):
        """Test complete CRUD workflow."""
        manufacturer = ManufacturerFactory.create(db)
        
        # Create
        create_payload = UpsertProductRequest(
            name="Workflow Product",
            description="Test workflow",
            price=10.0,
            stock_quantity=10,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Test"],
            non_book_brand="Brand",
            non_book_material="Material",
            non_book_type="Type",
        )
        created = create_product(db, create_payload)
        assert created.product_id is not None
        
        # List
        products = list_products(db)
        assert any(p.product_id == created.product_id for p in products)
        
        # Update
        update_payload = UpsertProductRequest(
            name="Updated Workflow",
            description="Updated",
            price=20.0,
            stock_quantity=20,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Test"],
            non_book_brand="Brand",
            non_book_material="Material",
            non_book_type="Type",
        )
        updated = update_product(db, created.product_id, update_payload)
        assert updated.name == "Updated Workflow"
        assert updated.price == 20.0
        
        # Delete
        delete_product(db, created.product_id)
        products = list_products(db)
        assert not any(p.product_id == created.product_id for p in products)
    
    def test_create_book_workflow(self, db: Session):
        """Test creating and managing a book."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        # Create book
        payload = UpsertProductRequest(
            name="Integration Test Book",
            description="A test book",
            price=29.99,
            stock_quantity=50,
            tax_id_number=manufacturer.tax_id_number,
            product_type="book",
            isbn="978-1111111111",
            publication_date="2023-01-01",
            publisher_id=publisher.publisher_id,
            author_ids=[author.author_id],
            categories=["Programming"],
            is_hardcopy=True,
            has_softcopy=True,
            hardcopy_print_edition="1st",
            hardcopy_size="A4",
            hardcopy_binding="Perfect",
            softcopy_file_format="PDF",
            softcopy_license_key="LICENSE123",
        )
        
        created = create_product(db, payload)
        
        assert created.product_id is not None
        assert created.product_type == "book"
        assert created.publisher == publisher.name
        assert len(created.authors) == 1
        
        # Verify it appears in book list
        from app.services.admin_product_service import list_books
        books = list_books(db)
        assert any(b.product_id == created.product_id for b in books)
    
    def test_multiple_products_management(self, db: Session):
        """Test managing multiple products."""
        manufacturer = ManufacturerFactory.create(db)
        
        # Create multiple products
        product_ids = []
        for i in range(5):
            payload = UpsertProductRequest(
                name=f"Product {i}",
                description=f"Description {i}",
                price=10.0 + i,
                stock_quantity=10 + i,
                tax_id_number=manufacturer.tax_id_number,
                product_type="product",
                categories=["Test"],
                non_book_brand="Brand",
                non_book_material="Material",
                non_book_type="Type",
            )
            created = create_product(db, payload)
            product_ids.append(created.product_id)
        
        # List all
        products = list_products(db)
        assert len(products) >= 5
        
        # Delete all
        for product_id in product_ids:
            delete_product(db, product_id)
        
        # Verify all deleted
        products = list_products(db)
        assert not any(p.product_id in product_ids for p in products)
