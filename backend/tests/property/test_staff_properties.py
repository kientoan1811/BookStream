"""Property-based tests for Staff CRUD operations.

Feature: comprehensive-crud-testing
Properties validate Requirements 6.1-6.7
"""
import pytest
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.entities import Staff
from app.core.security import verify_password
from tests.factories.staff_factory import StaffFactory


@pytest.mark.property
class TestStaffProperties:
    """Property-based tests for Staff entity."""
    
    def test_property_41_staff_creation_with_password_hash(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 41: Staff Creation with Password Hash**
        **Validates: Requirements 6.1**
        
        For any staff with password, creating should hash the password.
        """
        plain_password = "StaffPass123!"
        staff = StaffFactory.create(db, password=plain_password)
        
        assert staff.password_hash != plain_password
        assert len(staff.password_hash) > 20
        assert verify_password(plain_password, staff.password_hash)
    
    def test_property_42_duplicate_staff_id_rejection(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 42: Duplicate Staff ID Rejection**
        **Validates: Requirements 6.2**
        
        For any staff_id, creating two staff with same ID should fail.
        """
        staff1 = StaffFactory.create(db, staff_id="S001")
        
        with pytest.raises(IntegrityError):
            StaffFactory.create(db, staff_id="S001")
        
        db.rollback()
    
    def test_property_43_duplicate_staff_username_rejection(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 43: Duplicate Staff Username Rejection**
        **Validates: Requirements 6.3**
        
        For any username, creating two staff with same username should fail.
        """
        staff1 = StaffFactory.create(db, username="staffuser")
        
        with pytest.raises(IntegrityError):
            StaffFactory.create(db, username="staffuser")
        
        db.rollback()
    
    def test_property_44_duplicate_staff_email_rejection(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 44: Duplicate Staff Email Rejection**
        **Validates: Requirements 6.4**
        
        For any email, creating two staff with same email should fail.
        """
        staff1 = StaffFactory.create(db, email="staff@example.com")
        
        with pytest.raises(IntegrityError):
            StaffFactory.create(db, email="staff@example.com")
        
        db.rollback()
    
    def test_property_45_staff_password_update_hash(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 45: Staff Password Update Hash**
        **Validates: Requirements 6.6**
        
        For any staff, updating password should hash the new password.
        """
        from app.core.security import get_password_hash
        
        staff = StaffFactory.create(db, password="OldPass123!")
        old_hash = staff.password_hash
        
        new_password = "NewPass456!"
        staff.password_hash = get_password_hash(new_password)
        db.commit()
        
        db.refresh(staff)
        assert staff.password_hash != old_hash
        assert verify_password(new_password, staff.password_hash)
    
    def test_property_46_staff_partial_update(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 46: Staff Partial Update**
        **Validates: Requirements 6.7**
        
        For any staff, updating only some fields should preserve other fields.
        """
        staff = StaffFactory.create(db, full_name="Original Name", salary=50000.0)
        original_email = staff.email
        
        # Update only name
        staff.full_name = "Updated Name"
        db.commit()
        
        db.refresh(staff)
        assert staff.full_name == "Updated Name"
        assert staff.email == original_email
        assert staff.salary == 50000.0
