"""Unit tests for Customer CRUD operations.

Tests cover:
- Creating customers with valid data and password hashing
- Duplicate username/email validation
- Phone number management
- Customer deletion with cascades
"""
import pytest
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.entities import Customer, CustomerPhone
from app.core.security import verify_password
from tests.factories.customer_factory import CustomerFactory


@pytest.mark.unit
class TestCustomerCreate:
    """Test customer creation operations."""
    
    def test_create_customer_with_valid_data(self, db: Session):
        """Test creating a customer with valid data."""
        customer = CustomerFactory.create(db)
        
        assert customer.customer_id is not None
        assert customer.username is not None
        assert customer.email is not None
        assert customer.password_hash is not None
        assert customer.loyalty_points >= 0
    
    def test_create_customer_password_is_hashed(self, db: Session):
        """Test that customer password is hashed, not stored in plain text."""
        plain_password = "testpassword123"
        customer = CustomerFactory.create(db, password=plain_password)
        
        # Password should be hashed
        assert customer.password_hash != plain_password
        assert len(customer.password_hash) > 20  # Hashed passwords are long
        
        # Should be able to verify the password
        assert verify_password(plain_password, customer.password_hash)
    
    def test_create_customer_with_duplicate_username(self, db: Session):
        """Test that duplicate usernames are rejected."""
        customer1 = CustomerFactory.create(db, username="testuser")
        
        with pytest.raises(IntegrityError):
            CustomerFactory.create(db, username="testuser")
        
        db.rollback()
    
    def test_create_customer_with_duplicate_email(self, db: Session):
        """Test that duplicate emails are rejected."""
        customer1 = CustomerFactory.create(db, email="test@example.com")
        
        with pytest.raises(IntegrityError):
            CustomerFactory.create(db, email="test@example.com")
        
        db.rollback()
    
    def test_create_customer_with_negative_loyalty_points(self, db: Session):
        """Test that negative loyalty points are rejected."""
        from datetime import date
        from sqlalchemy.exc import OperationalError
        
        with pytest.raises((IntegrityError, ValueError, OperationalError)):
            customer = Customer(
                username="testuser",
                email="test@example.com",
                password_hash="hashed",
                full_name="Test User",
                birthdate=date(1990, 1, 1),
                default_address="123 Test St",
                loyalty_points=-10  # Invalid
            )
            db.add(customer)
            db.commit()
        
        db.rollback()
    
    def test_create_customer_with_phone_numbers(self, db: Session):
        """Test creating a customer with phone numbers."""
        # Create customer with specific phone numbers
        customer = CustomerFactory.create(db, phone_numbers=["123-456-7890", "098-765-4321"])
        
        # Verify phones were created
        assert len(customer.phones) == 2
        phone_numbers = [p.phone_number for p in customer.phones]
        assert "123-456-7890" in phone_numbers
        assert "098-765-4321" in phone_numbers


@pytest.mark.unit
class TestCustomerRead:
    """Test customer read operations."""
    
    def test_read_customer_by_id(self, db: Session):
        """Test reading a customer by ID."""
        customer = CustomerFactory.create(db)
        customer_id = customer.customer_id
        
        # Read customer
        found = db.query(Customer).filter(Customer.customer_id == customer_id).first()
        
        assert found is not None
        assert found.customer_id == customer_id
        assert found.username == customer.username
    
    def test_read_customer_includes_phones(self, db: Session):
        """Test that reading a customer includes phone numbers."""
        # Create customer with specific phone numbers
        customer = CustomerFactory.create(db, phone_numbers=["111-222-3333", "444-555-6666"])
        
        # Read customer with phones
        db.refresh(customer)
        
        assert len(customer.phones) == 2
        phone_numbers = [p.phone_number for p in customer.phones]
        assert "111-222-3333" in phone_numbers
        assert "444-555-6666" in phone_numbers
    
    def test_read_nonexistent_customer(self, db: Session):
        """Test reading a non-existent customer returns None."""
        found = db.query(Customer).filter(Customer.customer_id == 999999).first()
        
        assert found is None


@pytest.mark.unit
class TestCustomerUpdate:
    """Test customer update operations."""
    
    def test_update_customer_basic_fields(self, db: Session):
        """Test updating customer basic fields."""
        customer = CustomerFactory.create(db, full_name="Original Name")
        customer_id = customer.customer_id
        
        # Update customer
        customer.full_name = "Updated Name"
        customer.email = "newemail@example.com"
        db.commit()
        
        # Verify update
        db.refresh(customer)
        assert customer.full_name == "Updated Name"
        assert customer.email == "newemail@example.com"
    
    def test_update_customer_loyalty_points(self, db: Session):
        """Test updating customer loyalty points."""
        customer = CustomerFactory.create(db, loyalty_points=100)
        
        # Update loyalty points
        customer.loyalty_points = 250
        db.commit()
        
        db.refresh(customer)
        assert customer.loyalty_points == 250
    
    def test_update_customer_phone_numbers(self, db: Session):
        """Test updating customer phone numbers."""
        customer = CustomerFactory.create(db)
        
        # Add initial phone
        phone1 = CustomerPhone(customer_id=customer.customer_id, phone_number="111-111-1111")
        db.add(phone1)
        db.commit()
        
        # Remove old phone and add new one
        db.query(CustomerPhone).filter(
            CustomerPhone.customer_id == customer.customer_id
        ).delete()
        
        phone2 = CustomerPhone(customer_id=customer.customer_id, phone_number="222-222-2222")
        phone3 = CustomerPhone(customer_id=customer.customer_id, phone_number="333-333-3333")
        db.add_all([phone2, phone3])
        db.commit()
        
        # Verify update
        db.refresh(customer)
        assert len(customer.phones) == 2
        phone_numbers = [p.phone_number for p in customer.phones]
        assert "222-222-2222" in phone_numbers
        assert "333-333-3333" in phone_numbers
        assert "111-111-1111" not in phone_numbers


@pytest.mark.unit
class TestCustomerDelete:
    """Test customer delete operations."""
    
    def test_delete_customer_without_references(self, db: Session):
        """Test deleting a customer without any references."""
        customer = CustomerFactory.create(db)
        customer_id = customer.customer_id
        
        # Delete customer
        db.delete(customer)
        db.commit()
        
        # Verify deletion
        found = db.query(Customer).filter(Customer.customer_id == customer_id).first()
        assert found is None
    
    def test_delete_customer_cascades_phones(self, db: Session):
        """Test that deleting a customer cascades to phone numbers."""
        customer = CustomerFactory.create(db)
        customer_id = customer.customer_id
        
        # Add phones
        phone1 = CustomerPhone(customer_id=customer.customer_id, phone_number="111-111-1111")
        phone2 = CustomerPhone(customer_id=customer.customer_id, phone_number="222-222-2222")
        db.add_all([phone1, phone2])
        db.commit()
        
        # Delete customer
        db.delete(customer)
        db.commit()
        
        # Verify phones were also deleted
        phones = db.query(CustomerPhone).filter(
            CustomerPhone.customer_id == customer_id
        ).all()
        assert len(phones) == 0
    
    def test_delete_customer_with_orders(self, db: Session):
        """Test deleting a customer with orders (should cascade or restrict based on schema)."""
        from tests.factories.manufacturer_factory import ManufacturerFactory
        from tests.factories.product_factory import ProductFactory
        from tests.factories.staff_factory import StaffFactory
        from tests.factories.order_factory import OrderFactory
        
        customer = CustomerFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        staff = StaffFactory.create(db)
        
        # Create order for customer
        order = OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 2)])
        
        customer_id = customer.customer_id
        order_id = order.order_id
        
        # Try to delete customer - this may fail or cascade depending on schema
        try:
            db.delete(customer)
            db.commit()
            
            # If deletion succeeded, check if order was cascaded
            from app.models.entities import CustomerOrder
            order_exists = db.query(CustomerOrder).filter(CustomerOrder.order_id == order_id).first()
            
            # Order should either be deleted or have NULL customer_id
            if order_exists:
                assert order_exists.customer_id is None or order_exists.customer_id != customer_id
        except IntegrityError:
            # Deletion was prevented by foreign key constraint - this is also valid
            db.rollback()
            assert True
