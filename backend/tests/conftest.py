"""
Shared test fixtures and configuration for BookStream CRUD tests.
"""
import os
import sys
from datetime import date, datetime
from pathlib import Path

import pytest
from dotenv import load_dotenv
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

# Add backend directory to path
backend_dir = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(backend_dir))

# Load test environment
test_env = backend_dir / ".env.test"
if test_env.exists():
    load_dotenv(test_env)

from app.db.base import Base
from app.main import app
from app.models.entities import (
    Author,
    Customer,
    Manufacturer,
    Product,
    Publisher,
    Staff,
    Voucher,
)


# Test database configuration
TEST_DATABASE_URL = (
    f"mysql+pymysql://{os.getenv('TEST_MYSQL_USER', 'root')}:"
    f"{os.getenv('TEST_MYSQL_PASSWORD', '')}@"
    f"{os.getenv('TEST_MYSQL_HOST', 'localhost')}:"
    f"{os.getenv('TEST_MYSQL_PORT', '3306')}/"
    f"{os.getenv('TEST_MYSQL_DATABASE', 'bookstream_test')}"
)

# Create test engine
test_engine = create_engine(TEST_DATABASE_URL, echo=False, pool_pre_ping=True)
TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    """Create test database schema before all tests."""
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def db_session():
    """Provides a clean database session for each test with transaction rollback."""
    connection = test_engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def api_client(db_session):
    """Provides FastAPI test client with database session override."""
    from app.controllers.deps import get_db

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    client = TestClient(app)
    yield client
    app.dependency_overrides.clear()


@pytest.fixture
def test_manufacturer(db_session):
    """Creates a test manufacturer for product tests."""
    manufacturer = Manufacturer(
        tax_id_number="TEST123456",
        company_name="Test Manufacturer Co.",
        address="123 Test Street, Test City",
        phone_no="+1234567890",
        website="https://testmanufacturer.com",
    )
    db_session.add(manufacturer)
    db_session.commit()
    db_session.refresh(manufacturer)
    return manufacturer


@pytest.fixture
def test_publisher(db_session):
    """Creates a test publisher for book tests."""
    publisher = Publisher(
        name="Test Publisher Inc.",
        address="456 Publisher Ave, Book City",
        website="https://testpublisher.com",
        specialization="Fiction",
    )
    db_session.add(publisher)
    db_session.commit()
    db_session.refresh(publisher)
    return publisher


@pytest.fixture
def test_staff(db_session):
    """Creates a test staff member for order tests."""
    from app.core.security import get_password_hash

    staff = Staff(
        staff_id="TST0001",
        full_name="Test Staff Member",
        username="teststaff",
        email="teststaff@bookstream.com",
        password_hash=get_password_hash("testpass123"),
        role="Sales",
        salary=50000.00,
    )
    db_session.add(staff)
    db_session.commit()
    db_session.refresh(staff)
    return staff


@pytest.fixture
def test_customer(db_session):
    """Creates a test customer for order tests."""
    from app.core.security import get_password_hash

    customer = Customer(
        full_name="Test Customer",
        username="testcustomer",
        email="testcustomer@example.com",
        password_hash=get_password_hash("testpass123"),
        birthdate=date(1990, 1, 1),
        loyalty_points=0,
        default_address="789 Customer Lane, Test City",
    )
    db_session.add(customer)
    db_session.commit()
    db_session.refresh(customer)
    return customer


@pytest.fixture
def test_product(db_session, test_manufacturer):
    """Creates a test product for order tests."""
    product = Product(
        name="Test Product",
        price=99.99,
        stock_quantity=100,
        description="A test product",
        tax_id_number=test_manufacturer.tax_id_number,
    )
    db_session.add(product)
    db_session.commit()
    db_session.refresh(product)
    return product


@pytest.fixture
def test_author(db_session):
    """Creates a test author for book tests."""
    author = Author(
        full_name="Test Author",
        biography="A test author biography",
        genre="Fiction",
    )
    db_session.add(author)
    db_session.commit()
    db_session.refresh(author)
    return author


@pytest.fixture
def test_voucher(db_session):
    """Creates a test voucher."""
    voucher = Voucher(
        code="TESTCODE10",
        expiration_date=date(2025, 12, 31),
        discount_percentage=10.00,
        date_issued=date(2025, 1, 1),
    )
    db_session.add(voucher)
    db_session.commit()
    db_session.refresh(voucher)
    return voucher


# Test data generators
class TestDataGenerator:
    """Generates valid test data for entities."""

    @staticmethod
    def generate_product_data(manufacturer_tax_id, **overrides):
        """Generate valid product creation data."""
        import uuid

        data = {
            "name": f"Product {uuid.uuid4().hex[:8]}",
            "price": 99.99,
            "stock_quantity": 100,
            "description": "Test product description",
            "tax_id_number": manufacturer_tax_id,
            "categories": ["Fiction"],
        }
        data.update(overrides)
        return data

    @staticmethod
    def generate_customer_data(**overrides):
        """Generate valid customer creation data."""
        import uuid

        unique_id = uuid.uuid4().hex[:8]
        data = {
            "full_name": f"Customer {unique_id}",
            "username": f"user{unique_id}",
            "email": f"user{unique_id}@example.com",
            "password": "testpass123",
            "birthdate": "1990-01-01",
            "default_address": "123 Test St",
        }
        data.update(overrides)
        return data

    @staticmethod
    def generate_staff_data(**overrides):
        """Generate valid staff creation data."""
        import uuid

        unique_id = uuid.uuid4().hex[:8]
        data = {
            "staff_id": f"ST{unique_id[:5]}",
            "full_name": f"Staff {unique_id}",
            "username": f"staff{unique_id}",
            "email": f"staff{unique_id}@bookstream.com",
            "password": "testpass123",
            "role": "Sales",
            "salary": 50000.00,
        }
        data.update(overrides)
        return data

    @staticmethod
    def generate_voucher_data(**overrides):
        """Generate valid voucher creation data."""
        import uuid

        data = {
            "code": f"CODE{uuid.uuid4().hex[:8].upper()}",
            "expiration_date": "2025-12-31",
            "discount_percentage": 10.00,
            "date_issued": "2025-01-01",
        }
        data.update(overrides)
        return data


class ValidationHelper:
    """Helper methods for validation testing."""

    @staticmethod
    def assert_validation_error(response, expected_status=400):
        """Assert response contains validation error."""
        assert response.status_code == expected_status
        assert "detail" in response.json()

    @staticmethod
    def assert_constraint_error(response):
        """Assert response contains constraint violation error."""
        assert response.status_code in [400, 409, 422]
        assert "detail" in response.json()

    @staticmethod
    def assert_not_found(response):
        """Assert response is 404 not found."""
        assert response.status_code == 404
