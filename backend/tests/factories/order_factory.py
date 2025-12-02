"""Factory for creating test Order instances."""
from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.entities import (
    Customer,
    CustomerOrder,
    InPersonPayment,
    OnlinePayment,
    OrderProduct,
    Payment,
    Product,
    ShippingRecord,
    Staff,
    Voucher,
)
from .base import BaseFactory, fake


class OrderFactory(BaseFactory):
    """Factory for creating Order test data."""
    
    @staticmethod
    def create(
        db: Session,
        customer: Customer,
        staff: Staff,
        items: list[tuple[Product, int]] | None = None,
        voucher: Voucher | None = None,
        payment_method: str = "online",
        order_status: str = "Pending",
        **kwargs
    ) -> CustomerOrder:
        """
        Create an order with valid test data.
        
        Args:
            db: Database session
            customer: Customer instance
            staff: Staff instance
            items: List of (Product, quantity) tuples
            voucher: Optional Voucher instance
            payment_method: "online" or "in_person"
            order_status: Order status
            **kwargs: Override default values
            
        Returns:
            Created CustomerOrder instance
        """
        defaults = {
            "customer_id": customer.customer_id,
            "staff_id": staff.staff_id,
            "voucher_id": voucher.voucher_id if voucher else None,
            "order_status": order_status,
            "order_date": datetime.now(),
        }
        
        data = BaseFactory._merge_kwargs(defaults, kwargs)
        order = CustomerOrder(**data)
        db.add(order)
        db.commit()
        db.refresh(order)
        
        # Add order items
        if items:
            for product, quantity in items:
                order_product = OrderProduct(
                    order_id=order.order_id,
                    product_id=product.product_id,
                    quantity=quantity
                )
                db.add(order_product)
                
                # Reduce stock
                product.stock_quantity -= quantity
                db.add(product)
        
        db.commit()
        
        # Create payment
        transaction_ref = f"PAY{datetime.now().strftime('%Y%m%d%H%M%S')}{order.order_id}"
        
        # Calculate total
        subtotal = Decimal('0')
        if items:
            for product, quantity in items:
                subtotal += Decimal(str(product.price)) * quantity
        
        discount = Decimal('0')
        if voucher:
            discount = subtotal * (Decimal(str(voucher.discount_percentage)) / 100)
        
        total = subtotal - discount
        
        payment = Payment(
            order_id=order.order_id,
            status="Pending",
            transaction_reference=transaction_ref,
            total_amount=float(total)
        )
        db.add(payment)
        db.commit()
        db.refresh(payment)
        
        # Create payment type
        if payment_method == "online":
            online_payment = OnlinePayment(
                payment_id=payment.payment_id,
                provider=fake.random_element(elements=("Momo", "VNPay", "ZaloPay")),
                timestamp=datetime.now()
            )
            db.add(online_payment)
        else:
            in_person_payment = InPersonPayment(
                payment_id=payment.payment_id,
                invoice_id=f"INV{datetime.now().strftime('%Y%m%d%H%M%S')}{order.order_id}",
                physical_address=customer.default_address
            )
            db.add(in_person_payment)
        
        # Create shipping record
        shipping = ShippingRecord(
            order_id=order.order_id,
            address=customer.default_address,
            method=fake.random_element(elements=("Standard", "Express")),
            status="Preparing",
            start_delivery_date=date.today()
        )
        db.add(shipping)
        
        db.commit()
        db.refresh(order)
        return order
