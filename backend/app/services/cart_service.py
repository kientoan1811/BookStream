from __future__ import annotations

from contextlib import contextmanager
from datetime import date, datetime
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from ..models.entities import (
    Customer,
    CustomerOrder,
    OrderItem,
    Payment,
    Product,
    ShippingRecord,
    Voucher,
    VoucherUse,
    OnlinePayment,
    InPersonPayment,
)
from ..schemas.cart import CartItem, CartSummary, CheckoutRequest, OrderItemDetail, OrderSummary, PaymentDetail, ShippingDetail
from .vnpay_service import generate_reference as generate_transaction_reference


def _get_or_create_cart(db: Session, customer_id: int) -> CustomerOrder:
    cart = (
        db.query(CustomerOrder)
        .options(joinedload(CustomerOrder.items).joinedload(OrderItem.product))
        .filter(CustomerOrder.customer_id == customer_id, CustomerOrder.order_status == "Cart")
        .first()
    )
    if not cart:
        cart = CustomerOrder(customer_id=customer_id, order_status="Cart", order_date=date.today())
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart


def _build_cart_items(cart: CustomerOrder) -> List[CartItem]:
    items: List[CartItem] = []
    for item in cart.items:
        product = item.product
        if not product:
            continue
        authors = [f"Author #{author_book.author_id}" for author_book in product.book.authors] if product.book else []
        categories = [category.category for category in product.categories]
        price = float(product.price)
        items.append(
            CartItem(
                product_id=product.product_id,
                name=product.name,
                quantity=item.quantity,
                price=price,
                subtotal=price * item.quantity,
                authors=authors,
                categories=categories,
            )
        )
    return items


def _cart_totals(items: List[CartItem], voucher_discount: float = 0, voucher_id: int | None = None) -> CartSummary:
    subtotal = sum(item.subtotal for item in items)
    shipping = 0 if subtotal > 200 else 5
    tax = round(subtotal * 0.08, 2)
    discount = round(subtotal * voucher_discount, 2)
    total = round(subtotal + shipping + tax - discount, 2)
    return CartSummary(
        items=items,
        subtotal=round(subtotal, 2),
        shipping=shipping,
        tax=tax,
        discount=discount,
        total=total,
        voucher_id=voucher_id,
    )


def get_cart(db: Session, customer: Customer) -> CartSummary:
    cart = _get_or_create_cart(db, customer.customer_id)
    items = _build_cart_items(cart)
    return _cart_totals(items)


def add_item(db: Session, customer: Customer, product_id: int, quantity: int) -> CartSummary:
    cart = _get_or_create_cart(db, customer.customer_id)
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    if product.stock_quantity < quantity:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Insufficient stock")

    order_item = next((item for item in cart.items if item.product_id == product_id), None)
    if order_item:
        order_item.quantity += quantity
    else:
        order_item = OrderItem(order_id=cart.order_id, product_id=product_id, quantity=quantity)
        db.add(order_item)
    db.commit()
    db.refresh(cart)
    return _cart_totals(_build_cart_items(cart))


def update_item(db: Session, customer: Customer, product_id: int, quantity: int) -> CartSummary:
    cart = _get_or_create_cart(db, customer.customer_id)
    order_item = next((item for item in cart.items if item.product_id == product_id), None)
    if not order_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    if quantity <= 0:
        db.delete(order_item)
    else:
        order_item.quantity = quantity
    db.commit()
    db.refresh(cart)
    return _cart_totals(_build_cart_items(cart))


def remove_item(db: Session, customer: Customer, product_id: int) -> CartSummary:
    cart = _get_or_create_cart(db, customer.customer_id)
    order_item = next((item for item in cart.items if item.product_id == product_id), None)
    if order_item:
        db.delete(order_item)
        db.commit()
    db.refresh(cart)
    return _cart_totals(_build_cart_items(cart))


def _validate_voucher(db: Session, customer_id: int, voucher_id: int) -> float:
    voucher = db.get(Voucher, voucher_id)
    if not voucher:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher not found")
    if voucher.expiration_date and voucher.expiration_date < date.today():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher expired")
    used = (
        db.query(VoucherUse)
        .filter(VoucherUse.voucher_id == voucher_id, VoucherUse.customer_id == customer_id)
        .first()
    )
    if used:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher already used")
    return float(voucher.discount_percentage or 0) / 100


def _record_voucher_use(db: Session, customer_id: int, voucher_id: int) -> None:
    record = VoucherUse(customer_id=customer_id, voucher_id=voucher_id)
    db.add(record)


def _create_payment_records(db: Session, order: CustomerOrder, payload: CheckoutRequest, total: float) -> Payment:
    reference = payload.payment.transaction_reference or generate_transaction_reference()
    payment = Payment(order_id=order.order_id, status="Pending", transaction_reference=reference)
    db.add(payment)
    db.flush()

    if payload.payment.method == "online":
        online = OnlinePayment(
            payment_id=payment.payment_id,
            provider=payload.payment.provider,
            paid_at=datetime.utcnow(),
        )
        db.add(online)
    else:
        in_person = InPersonPayment(payment_id=payment.payment_id, physical_address=payload.shipping.address, invoice_id=payload.payment.invoice_id)
        db.add(in_person)
    return payment


def mark_vnpay_payment_status(db: Session, params: dict[str, str]) -> Payment:
    txn_ref = params.get("vnp_TxnRef")
    if not txn_ref:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing transaction reference")
    payment = (
        db.query(Payment)
        .options(joinedload(Payment.order), joinedload(Payment.online_payment))
        .filter(Payment.transaction_reference == txn_ref)
        .first()
    )
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")

    success = params.get("vnp_ResponseCode") == "00" and params.get("vnp_TransactionStatus") == "00"
    if success:
        payment.status = "Paid"
        if payment.online_payment:
            payment.online_payment.paid_at = datetime.utcnow()
            payment.online_payment.provider = params.get("vnp_BankCode") or payment.online_payment.provider
        payment.order.order_status = "Paid"
    else:
        payment.status = "Failed"
        payment.order.order_status = "Failed"

    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


def checkout(db: Session, customer: Customer, payload: CheckoutRequest) -> OrderSummary:
    cart = _get_or_create_cart(db, customer.customer_id)
    if not cart.items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cart is empty")

    items = _build_cart_items(cart)
    voucher_discount = 0
    if payload.voucher_id:
        voucher_discount = _validate_voucher(db, customer.customer_id, payload.voucher_id)
    totals = _cart_totals(items, voucher_discount, payload.voucher_id)

    for item in cart.items:
        product = item.product
        if product.stock_quantity < item.quantity:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Stock not available")
        product.stock_quantity -= item.quantity

    cart.order_status = "Processing"
    db.add(cart)

    shipping = ShippingRecord(
        order_id=cart.order_id,
        address=payload.shipping.address,
        method=payload.shipping.method,
        status="Preparing",
        start_delivery_date=date.today(),
    )
    db.add(shipping)

    payment = _create_payment_records(db, cart, payload, totals.total)

    if payload.voucher_id:
        _record_voucher_use(db, customer.customer_id, payload.voucher_id)

    customer.loyalty_points += int(totals.total // 10)
    db.commit()
    db.refresh(cart)

    summary = OrderSummary(
        order_id=cart.order_id,
        order_status=cart.order_status,
        order_date=cart.order_date,
        customer_name=customer.username,
        total=totals.total,
        voucher_id=payload.voucher_id,
        items=[
            OrderItemDetail(
                product_id=item.product_id,
                name=item.name,
                quantity=item.quantity,
                price=item.price,
                categories=item.categories,
            )
            for item in items
        ],
        shipping=ShippingDetail(
            delivery_id=shipping.delivery_id,
            address=shipping.address,
            method=shipping.method,
            status=shipping.status,
            start_delivery_date=shipping.start_delivery_date,
            arrival_date=shipping.arrival_date,
        ),
        payment=PaymentDetail(
            payment_id=payment.payment_id,
            status=payment.status,
            transaction_reference=payment.transaction_reference,
            method=payload.payment.method,
            provider=payload.payment.provider,
            paid_at=datetime.utcnow().isoformat() if payload.payment.method == "online" else None,
            invoice_id=payload.payment.invoice_id,
        ),
    )

    # Prepare a new empty cart for future purchases
    new_cart = CustomerOrder(customer_id=customer.customer_id, order_status="Cart", order_date=date.today())
    db.add(new_cart)
    db.commit()
    return summary


def get_order(db: Session, order_id: int, customer: Optional[Customer] = None) -> OrderSummary:
    query = (
        db.query(CustomerOrder)
        .options(
            joinedload(CustomerOrder.items).joinedload(OrderItem.product).joinedload(Product.categories),
            joinedload(CustomerOrder.shipping_records),
            joinedload(CustomerOrder.payments).joinedload(Payment.online_payment),
            joinedload(CustomerOrder.payments).joinedload(Payment.in_person_payment),
            joinedload(CustomerOrder.customer),
        )
        .filter(CustomerOrder.order_id == order_id)
    )
    order = query.first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if customer and order.customer_id != customer.customer_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    shipping = order.shipping_records[0] if order.shipping_records else None
    payment = order.payments[0] if order.payments else None

    return OrderSummary(
        order_id=order.order_id,
        order_status=payment.status or order.order_status if payment else order.order_status,
        order_date=order.order_date,
        customer_name=order.customer.username,
        total=sum(item.quantity * float(item.product.price) for item in order.items),
        voucher_id=None,
        items=[
            OrderItemDetail(
                product_id=item.product_id,
                name=item.product.name,
                quantity=item.quantity,
                price=float(item.product.price),
                categories=[cat.category for cat in item.product.categories],
            )
            for item in order.items
        ],
        shipping=ShippingDetail(
            delivery_id=shipping.delivery_id,
            address=shipping.address,
            method=shipping.method,
            status=shipping.status,
            start_delivery_date=shipping.start_delivery_date,
            arrival_date=shipping.arrival_date,
        )
        if shipping
        else None,
        payment=PaymentDetail(
            payment_id=payment.payment_id,
            status=payment.status,
            transaction_reference=payment.transaction_reference,
            method="online" if payment.online_payment else "in_person",
            provider=payment.online_payment.provider if payment.online_payment else None,
            paid_at=payment.online_payment.paid_at.isoformat() if (payment.online_payment and payment.online_payment.paid_at) else None,
            invoice_id=payment.in_person_payment.invoice_id if payment.in_person_payment else None,
        )
        if payment
        else None,
    )
