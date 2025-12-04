"""Property-based tests for Customer CRUD operations.

Feature: comprehensive-crud-testing
Properties validate Requirements 4.1-4.9
"""
import pytest
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.entities import Customer, CustomerPhone
from app.core.security import verify_password
from tests.factories.customer_factory import CustomerFactory


@pytest.mark.property
class TestCustomerProperties:
    """Property-based tests for Customer entity."""
    
    def test_property_24_customer_creation_with_password_hash(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 24: Customer Creation with Password Hash**
        **Validates: Requirements 4.1**
        
        For any valid customer data with password, creating the customer should hash the password.
        """
        # Test with multiple random customers
        for _ in range(10):
            plain_password = f"TestPass{_}123!"
            customer = CustomerFactory.create(db, password=plain_password)
            
            # Password should be hashed
            assert customer.password_hash != plain_password
            assert len(customer.password_hash) > 20
            assert verify_password(plain_password, customer.password_hash)
    
    def test_property_25_duplicate_username_rejection(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 25: Duplicate Username Rejection**
        **Validates: Requirements 4.2**
        
        For any username, attempting to create two customers with the same username should fail.
        """
        # Create first customer
        customer1 = CustomerFactory.create(db, username="testuser123")
        
        # Attempt to create second customer with same username
        with pytest.raises(IntegrityError):
            CustomerFactory.create(db, username="testuser123")
        
        db.rollback()
    
    def test_property_26_duplicate_email_rejection(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 26: Duplicate Email Rejection**
        **Validates: Requirements 4.3**
        
        For any email, attempting to create two customers with the same email should fail.
        """
        # Create first customer
        customer1 = CustomerFactory.create(db, email="test@example.com")
        
        # Attempt to create second customer with same email
        with pytest.raises(IntegrityError):
            CustomerFactory.create(db, email="test@example.com")
        
        db.rollback()
    
    def test_property_27_customer_phone_creation(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 27: Customer Phone Creation**
        **Validates: Requirements 4.5**
        
        For any customer with phone numbers, all phones should be persisted correctly.
        """
        phones = ["111-222-3333", "444-555-6666", "777-888-9999"]
        customer = CustomerFactory.create(db, phone_numbers=phones)
        
        db.refresh(customer)
        assert len(customer.phones) == len(phones)
        
        stored_phones = [p.phone_number for p in customer.phones]
        for phone in phones:
            assert phone in stored_phones
    
    def test_property_28_customer_read_includes_phones(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 28: Customer Read Includes Phones**
        **Validates: Requirements 4.6**
        
        For any customer, reading the customer should include all associated phone numbers.
        """
        phones = ["123-456-7890", "098-765-4321"]
        customer = CustomerFactory.create(db, phone_numbers=phones)
        customer_id = customer.customer_id
        
        # Read customer from database
        found = db.query(Customer).filter(Customer.customer_id == customer_id).first()
        
        assert found is not None
        assert len(found.phones) == len(phones)
        found_phones = [p.phone_number for p in found.phones]
        for phone in phones:
            assert phone in found_phones
    
    def test_property_29_customer_phone_update(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 29: Customer Phone Update**
        **Validates: Requirements 4.7**
        
        For any customer, updating phone numbers should replace old phones with new ones.
        """
        # Create customer with initial phones
        customer = CustomerFactory.create(db, phone_numbers=["111-111-1111"])
        
        # Remove old phones and add new ones
        db.query(CustomerPhone).filter(
            CustomerPhone.customer_id == customer.customer_id
        ).delete()
        
        new_phones = ["222-222-2222", "333-333-3333"]
        for phone in new_phones:
            db.add(CustomerPhone(customer_id=customer.customer_id, phone_number=phone))
        
        db.commit()
        db.refresh(customer)
        
        assert len(customer.phones) == len(new_phones)
        stored_phones = [p.phone_number for p in customer.phones]
        for phone in new_phones:
            assert phone in stored_phones
        assert "111-111-1111" not in stored_phones
    
    def test_property_30_customer_cascade_delete(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 30: Customer Cascade Delete**
        **Validates: Requirements 4.8, 4.9**
        
        For any customer, deleting the customer should cascade delete all phone numbers.
        """
        phones = ["111-111-1111", "222-222-2222"]
        customer = CustomerFactory.create(db, phone_numbers=phones)
        customer_id = customer.customer_id
        
        # Delete customer
        db.delete(customer)
        db.commit()
        
        # Verify phones were deleted
        remaining_phones = db.query(CustomerPhone).filter(
            CustomerPhone.customer_id == customer_id
        ).all()
        
        assert len(remaining_phones) == 0
