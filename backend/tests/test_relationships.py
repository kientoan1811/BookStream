"""
Complex Relationship Tests
Tests for many-to-many relationships and cascade behaviors.
"""
import pytest

from app.models.entities import (
    Book,
    BookAuthor,
    Product,
    ProductCategory,
    CustomerVoucher,
    CustomerPhone,
)


class TestManyToManyRelationships:
    """Test many-to-many relationship operations."""

    def test_book_multiple_authors(self, db_session, test_product, test_publisher):
        """Test creating book with multiple authors."""
        from app.models.entities import Author

        # Create book
        book = Book(
            product_id=test_product.product_id,
            isbn="978-0-111111-11-1",
            publication_date="2024-01-01",
            publisher_id=test_publisher.publisher_id,
        )
        db_session.add(book)
        db_session.commit()

        # Create multiple authors
        authors = []
        for i in range(3):
            author = Author(full_name=f"Author {i}", genre="Fiction")
            db_session.add(author)
            authors.append(author)
        db_session.commit()

        # Create book-author relationships
        for author in authors:
            book_author = BookAuthor(
                product_id=book.product_id, author_id=author.author_id
            )
            db_session.add(book_author)
        db_session.commit()

        # Verify all relationships persisted
        from sqlalchemy import select

        result = db_session.execute(
            select(BookAuthor).where(BookAuthor.product_id == book.product_id)
        ).all()
        assert len(result) == 3

    def test_book_deletion_cascade_authors(self, db_session, test_product, test_publisher, test_author):
        """Test that deleting book cascades to book-author relationships."""
        # Create book
        book = Book(
            product_id=test_product.product_id,
            isbn="978-0-222222-22-2",
            publication_date="2024-01-01",
            publisher_id=test_publisher.publisher_id,
        )
        db_session.add(book)
        db_session.commit()

        # Create book-author relationship
        book_author = BookAuthor(
            product_id=book.product_id, author_id=test_author.author_id
        )
        db_session.add(book_author)
        db_session.commit()

        # Delete book
        db_session.delete(book)
        db_session.commit()

        # Verify book-author relationship was cascade deleted
        from sqlalchemy import select

        result = db_session.execute(
            select(BookAuthor).where(BookAuthor.product_id == book.product_id)
        ).first()
        assert result is None

    def test_product_multiple_categories(self, db_session, test_product):
        """Test creating product with multiple categories."""
        categories = ["Fiction", "Mystery", "Thriller"]

        for category in categories:
            product_category = ProductCategory(
                product_id=test_product.product_id, category=category
            )
            db_session.add(product_category)
        db_session.commit()

        # Verify all categories persisted
        from sqlalchemy import select

        result = db_session.execute(
            select(ProductCategory).where(
                ProductCategory.product_id == test_product.product_id
            )
        ).all()
        assert len(result) == 3

    def test_customer_multiple_vouchers(self, db_session, test_customer):
        """Test assigning multiple vouchers to customer."""
        from app.models.entities import Voucher
        from datetime import date

        # Create multiple vouchers
        vouchers = []
        for i in range(3):
            voucher = Voucher(
                code=f"MULTI{i}",
                expiration_date=date(2025, 12, 31),
                discount_percentage=10.00,
                date_issued=date(2025, 1, 1),
            )
            db_session.add(voucher)
            vouchers.append(voucher)
        db_session.commit()

        # Assign all vouchers to customer
        for voucher in vouchers:
            assignment = CustomerVoucher(
                voucher_id=voucher.voucher_id,
                customer_id=test_customer.customer_id,
                quantity=1,
            )
            db_session.add(assignment)
        db_session.commit()

        # Verify all assignments persisted
        from sqlalchemy import select

        result = db_session.execute(
            select(CustomerVoucher).where(
                CustomerVoucher.customer_id == test_customer.customer_id
            )
        ).all()
        assert len(result) == 3

    def test_customer_deletion_cascade(self, db_session, test_customer, test_voucher):
        """Test that deleting customer cascades to phones and voucher assignments."""
        # Add phone
        phone = CustomerPhone(
            customer_id=test_customer.customer_id, phone_number="+1234567890"
        )
        db_session.add(phone)

        # Add voucher assignment
        assignment = CustomerVoucher(
            voucher_id=test_voucher.voucher_id,
            customer_id=test_customer.customer_id,
            quantity=1,
        )
        db_session.add(assignment)
        db_session.commit()

        customer_id = test_customer.customer_id

        # Delete customer
        db_session.delete(test_customer)
        db_session.commit()

        # Verify cascade deletions
        from sqlalchemy import select

        phone_result = db_session.execute(
            select(CustomerPhone).where(CustomerPhone.customer_id == customer_id)
        ).first()
        assert phone_result is None

        voucher_result = db_session.execute(
            select(CustomerVoucher).where(CustomerVoucher.customer_id == customer_id)
        ).first()
        assert voucher_result is None


class TestOrderMultipleProducts:
    """Test order with multiple products."""

    def test_order_multiple_products_persistence(
        self, db_session, test_customer, test_staff, test_manufacturer
    ):
        """Test creating order with multiple products."""
        from app.models.entities import CustomerOrder, OrderProduct, Product

        # Create multiple products
        products = []
        for i in range(3):
            product = Product(
                name=f"Order Product {i}",
                price=50.00,
                stock_quantity=100,
                tax_id_number=test_manufacturer.tax_id_number,
            )
            db_session.add(product)
            products.append(product)
        db_session.commit()

        # Create order
        order = CustomerOrder(
            customer_id=test_customer.customer_id,
            staff_id=test_staff.staff_id,
            order_status="Pending",
        )
        db_session.add(order)
        db_session.commit()

        # Add all products to order
        for product in products:
            order_product = OrderProduct(
                order_id=order.order_id, product_id=product.product_id, quantity=2
            )
            db_session.add(order_product)
        db_session.commit()

        # Verify all order-product relationships persisted
        from sqlalchemy import select

        result = db_session.execute(
            select(OrderProduct).where(OrderProduct.order_id == order.order_id)
        ).all()
        assert len(result) == 3
