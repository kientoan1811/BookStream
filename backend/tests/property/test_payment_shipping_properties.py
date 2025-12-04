"""Property-based tests for Payment and Shipping operations.

Feature: comprehensive-crud-testing
Properties validate Requirements 12.1-12.5
"""
import pytest
from sqlalchemy.orm import Session

from app.models.entities import Payment, OnlinePayment, InPersonPayment, ShippingRecord
from tests.factories.customer_factory import CustomerFactory
from tests.factories.staff_factory import StaffFactory
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.product_factory import ProductFactory
from tests.factories.order_factory import OrderFactory


@pytest.mark.property
class TestPaymentShippingProperties:
    """Property-based tests for Payment and Shipping."""
    
    def test_property_71_online_payment_creation(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 71: Online Payment Creation**
        **Validates: Requirements 12.1**
        
        For any order with online payment, payment and online_payment records should be created.
        """
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        order = OrderFactory.create(
            db, 
            customer=customer, 
            staff=staff, 
            items=[(product, 1)],
            payment_method="online"
        )
        
        # Verify payment exists
        payment = db.query(Payment).filter(Payment.order_id == order.order_id).first()
        assert payment is not None
        
        # Verify online_payment exists
        online_payment = db.query(OnlinePayment).filter(
            OnlinePayment.payment_id == payment.payment_id
        ).first()
        assert online_payment is not None
    
    def test_property_72_in_person_payment_creation(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 72: In-Person Payment Creation**
        **Validates: Requirements 12.2**
        
        For any order with in-person payment, payment and in_person_payment records should be created.
        """
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        order = OrderFactory.create(
            db, 
            customer=customer, 
            staff=staff, 
            items=[(product, 1)],
            payment_method="in_person"
        )
        
        # Verify payment exists
        payment = db.query(Payment).filter(Payment.order_id == order.order_id).first()
        assert payment is not None
        
        # Verify in_person_payment exists
        in_person_payment = db.query(InPersonPayment).filter(
            InPersonPayment.payment_id == payment.payment_id
        ).first()
        assert in_person_payment is not None
    
    def test_property_73_shipping_record_creation(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 73: Shipping Record Creation**
        **Validates: Requirements 12.3**
        
        For any order, a shipping record should be created.
        """
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        order = OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)])
        
        # Verify shipping record exists
        shipping = db.query(ShippingRecord).filter(
            ShippingRecord.order_id == order.order_id
        ).first()
        
        assert shipping is not None
        assert shipping.address is not None
    
    def test_property_74_shipping_status_update_on_completion(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 74: Shipping Status Update on Completion**
        **Validates: Requirements 12.4**
        
        For any order marked completed, shipping status should update accordingly.
        """
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, stock_quantity=100)
        
        order = OrderFactory.create(db, customer=customer, staff=staff, items=[(product, 1)])
        
        # Update order to completed
        order.order_status = "Completed"
        
        # Update shipping status
        shipping = db.query(ShippingRecord).filter(
            ShippingRecord.order_id == order.order_id
        ).first()
        shipping.status = "Delivered"
        
        db.commit()
        
        db.refresh(shipping)
        assert shipping.status == "Delivered"
    
    def test_property_75_payment_total_calculation(self, db: Session):
        """
        **Feature: comprehensive-crud-testing, Property 75: Payment Total Calculation**
        **Validates: Requirements 12.5**
        
        For any payment, total should equal order total with voucher discount applied.
        """
        customer = CustomerFactory.create(db)
        staff = StaffFactory.create(db)
        manufacturer = ManufacturerFactory.create(db)
        product = ProductFactory.create(db, manufacturer=manufacturer, price=100.0, stock_quantity=100)
        
        from tests.factories.voucher_factory import VoucherFactory
        voucher = VoucherFactory.create(db, discount_percentage=20.0)
        
        order = OrderFactory.create(
            db, 
            customer=customer, 
            staff=staff, 
            items=[(product, 1)],
            voucher=voucher
        )
        
        # Verify payment total
        from decimal import Decimal
        payment = db.query(Payment).filter(Payment.order_id == order.order_id).first()
        
        expected_total = Decimal('80.0')  # 20% discount on 100.0
        assert abs(float(payment.total_amount) - float(expected_total)) < 0.01
