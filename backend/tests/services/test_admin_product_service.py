"""Tests for admin product service."""
import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.services.admin_product_service import (
    create_product,
    list_products,
    list_books,
    list_non_books,
    update_product,
    delete_product,
)
from app.views.admin import UpsertProductRequest
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.publisher_factory import PublisherFactory
from tests.factories.author_factory import AuthorFactory


@pytest.mark.unit
class TestCreateProduct:
    """Test product creation."""
    
    def test_create_book_success(self, db: Session):
        """Test creating a book successfully."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        payload = UpsertProductRequest(
            name="Python 101",
            description="Learn Python",
            price=49.99,
            stock_quantity=100,
            tax_id_number=manufacturer.tax_id_number,
            product_type="book",
            isbn="978-1234567890",
            publication_date="2023-01-01",
            publisher_id=publisher.publisher_id,
            author_ids=[author.author_id],
            categories=["Programming"],
            is_hardcopy=True,
            has_softcopy=False,
            hardcopy_print_edition="1st",
            hardcopy_size="A4",
            hardcopy_binding="Perfect Binding",
        )
        
        result = create_product(db, payload)
        
        assert result.product_id is not None
        assert result.name == "Python 101"
        assert result.product_type == "book"
        assert result.price == 49.99
    
    def test_create_non_book_success(self, db: Session):
        """Test creating a non-book product."""
        manufacturer = ManufacturerFactory.create(db)
        
        payload = UpsertProductRequest(
            name="Laptop Stand",
            description="Adjustable laptop stand",
            price=29.99,
            stock_quantity=50,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Office"],
            non_book_brand="TechBrand",
            non_book_material="Aluminum",
            non_book_type="Stand",
        )
        
        result = create_product(db, payload)
        
        assert result.product_type == "non_book"
        assert result.non_book_brand == "TechBrand"
    
    def test_create_book_missing_isbn(self, db: Session):
        """Test creating book without ISBN fails."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        payload = UpsertProductRequest(
            name="Book",
            price=10.0,
            stock_quantity=10,
            tax_id_number=manufacturer.tax_id_number,
            product_type="book",
            isbn="",  # Missing
            publication_date="2023-01-01",
            publisher_id=publisher.publisher_id,
            author_ids=[author.author_id],
            categories=["Test"],
            is_hardcopy=True,
            has_softcopy=False,
            hardcopy_print_edition="1st",
            hardcopy_size="A4",
            hardcopy_binding="Perfect",
        )
        
        with pytest.raises(HTTPException) as exc:
            create_product(db, payload)
        assert exc.value.status_code == 400
    
    def test_create_non_book_missing_brand(self, db: Session):
        """Test creating non-book without brand fails."""
        manufacturer = ManufacturerFactory.create(db)
        
        payload = UpsertProductRequest(
            name="Product",
            price=10.0,
            stock_quantity=10,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Test"],
            non_book_brand="",  # Missing
            non_book_material="Material",
            non_book_type="Type",
        )
        
        with pytest.raises(HTTPException) as exc:
            create_product(db, payload)
        assert exc.value.status_code == 400


@pytest.mark.unit
class TestListProducts:
    """Test product listing."""
    
    def test_list_all_products(self, db: Session):
        """Test listing all products."""
        manufacturer = ManufacturerFactory.create(db)
        
        for i in range(3):
            payload = UpsertProductRequest(
                name=f"Product {i}",
                price=10.0 + i,
                stock_quantity=10,
                tax_id_number=manufacturer.tax_id_number,
                product_type="product",
                categories=["Test"],
                non_book_brand="Brand",
                non_book_material="Material",
                non_book_type="Type",
            )
            create_product(db, payload)
        
        result = list_products(db)
        assert len(result) >= 3
    
    def test_list_books_only(self, db: Session):
        """Test listing only books."""
        manufacturer = ManufacturerFactory.create(db)
        publisher = PublisherFactory.create(db)
        author = AuthorFactory.create(db)
        
        # Create a book
        book_payload = UpsertProductRequest(
            name="Book Title",
            price=20.0,
            stock_quantity=10,
            tax_id_number=manufacturer.tax_id_number,
            product_type="book",
            isbn="978-1111111111",
            publication_date="2023-01-01",
            publisher_id=publisher.publisher_id,
            author_ids=[author.author_id],
            categories=["Books"],
            is_hardcopy=True,
            has_softcopy=False,
            hardcopy_print_edition="1st",
            hardcopy_size="A4",
            hardcopy_binding="Perfect",
        )
        create_product(db, book_payload)
        
        result = list_books(db)
        assert len(result) >= 1
        assert all(p.product_type == "book" for p in result)
    
    def test_list_non_books_only(self, db: Session):
        """Test listing only non-books."""
        manufacturer = ManufacturerFactory.create(db)
        
        payload = UpsertProductRequest(
            name="Non-Book",
            description="A non-book product",
            price=10.0,
            stock_quantity=10,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Test"],
            non_book_brand="Brand",
            non_book_material="Material",
            non_book_type="Type",
        )
        create_product(db, payload)
        
        result = list_non_books(db)
        assert len(result) >= 1
        assert all(p.product_type == "non_book" for p in result)


@pytest.mark.unit
class TestUpdateProduct:
    """Test product updates."""
    
    def test_update_product_price(self, db: Session):
        """Test updating product price."""
        manufacturer = ManufacturerFactory.create(db)
        
        payload = UpsertProductRequest(
            name="Original",
            price=10.0,
            stock_quantity=10,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Test"],
            non_book_brand="Brand",
            non_book_material="Material",
            non_book_type="Type",
        )
        created = create_product(db, payload)
        
        update_payload = UpsertProductRequest(
            name="Original",
            price=20.0,
            stock_quantity=10,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Test"],
            non_book_brand="Brand",
            non_book_material="Material",
            non_book_type="Type",
        )
        updated = update_product(db, created.product_id, update_payload)
        
        assert updated.price == 20.0
    
    def test_update_non_existent_product(self, db: Session):
        """Test updating non-existent product fails."""
        manufacturer = ManufacturerFactory.create(db)
        
        payload = UpsertProductRequest(
            name="Test",
            price=10.0,
            stock_quantity=10,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Test"],
            non_book_brand="Brand",
            non_book_material="Material",
            non_book_type="Type",
        )
        
        with pytest.raises(HTTPException) as exc:
            update_product(db, 999999, payload)
        assert exc.value.status_code == 404


@pytest.mark.unit
class TestDeleteProduct:
    """Test product deletion."""
    
    def test_delete_product_success(self, db: Session):
        """Test deleting a product."""
        manufacturer = ManufacturerFactory.create(db)
        
        payload = UpsertProductRequest(
            name="To Delete",
            price=10.0,
            stock_quantity=10,
            tax_id_number=manufacturer.tax_id_number,
            product_type="product",
            categories=["Test"],
            non_book_brand="Brand",
            non_book_material="Material",
            non_book_type="Type",
        )
        created = create_product(db, payload)
        product_id = created.product_id
        
        delete_product(db, product_id)
        
        products = list_products(db)
        found = any(p.product_id == product_id for p in products)
        assert not found
    
    def test_delete_non_existent_product(self, db: Session):
        """Test deleting non-existent product fails."""
        with pytest.raises(HTTPException) as exc:
            delete_product(db, 999999)
        assert exc.value.status_code == 404
