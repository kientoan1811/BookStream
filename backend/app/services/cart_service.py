from __future__ import annotations

from datetime import date, datetime
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..models.context import CustomerContext
from ..views.cart import (
    CartItem,
    CartSummary,
    CheckoutRequest,
    OrderItemDetail,
    OrderSummary,
    PaymentDetail,
    ShippingDetail,
)
from .vnpay_service import generate_reference as generate_transaction_reference


def _ensure_cart(db: Session, customer_id: int):
    cart = fetch_one(
        db,
        """
        SELECT order_id, order_status, order_date
        FROM customer_order
        WHERE customer_id = :customer_id AND order_status = 'Cart'
        ORDER BY order_id DESC
        LIMIT 1
        """,
        {"customer_id": customer_id},
    )
    if cart:
        return cart
    result = execute(
        db,
        """
        INSERT INTO customer_order (customer_id, order_status, order_date)
        VALUES (:customer_id, 'Cart', :order_date)
        """,
        {"customer_id": customer_id, "order_date": date.today()},
    )
    db.commit()
    return {"order_id": int(result.lastrowid), "order_status": "Cart", "order_date": date.today()}


def _fetch_items_for_order(db: Session, order_id: int) -> List[CartItem]:
    rows = fetch_all(
        db,
        """
        SELECT
            oi.product_id,
            oi.quantity,
            p.name,
            p.price,
            GROUP_CONCAT(DISTINCT CONCAT('Author #', ab.author_id)) AS author_names,
            GROUP_CONCAT(DISTINCT pc.category) AS category_names
        FROM order_item oi
        JOIN product p ON p.product_id = oi.product_id
        LEFT JOIN author_book ab ON ab.product_id = p.product_id
        LEFT JOIN product_category pc ON pc.product_id = p.product_id
        WHERE oi.order_id = :order_id
        GROUP BY oi.product_id, oi.quantity, p.name, p.price
        """,
        {"order_id": order_id},
    )
    items: List[CartItem] = []
    for row in rows:
        price = float(row["price"] or 0)
        authors = row["author_names"].split(",") if row["author_names"] else []
        categories = row["category_names"].split(",") if row["category_names"] else []
        items.append(
            CartItem(
                product_id=row["product_id"],
                name=row["name"],
                quantity=row["quantity"],
                price=price,
                subtotal=price * row["quantity"],
                authors=authors,
                categories=categories,
            )
        )
    return items


def _cart_totals(items: List[CartItem], voucher_discount: float = 0, voucher_id: Optional[int] = None) -> CartSummary:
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


def get_cart(db: Session, customer: CustomerContext) -> CartSummary:
    cart = _ensure_cart(db, customer.customer_id)
    items = _fetch_items_for_order(db, cart["order_id"])
    return _cart_totals(items)


def add_item(db: Session, customer: CustomerContext, product_id: int, quantity: int) -> CartSummary:
    cart = _ensure_cart(db, customer.customer_id)
    product = fetch_one(
        db,
        "SELECT product_id, stock_quantity FROM product WHERE product_id = :product_id",
        {"product_id": product_id},
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    if product["stock_quantity"] < quantity:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Insufficient stock")
    existing = fetch_one(
        db,
        """
        SELECT quantity
        FROM order_item
        WHERE order_id = :order_id AND product_id = :product_id
        """,
        {"order_id": cart["order_id"], "product_id": product_id},
    )
    if existing:
        execute(
            db,
            """
            UPDATE order_item
            SET quantity = quantity + :quantity
            WHERE order_id = :order_id AND product_id = :product_id
            """,
            {"quantity": quantity, "order_id": cart["order_id"], "product_id": product_id},
        )
    else:
        execute(
            db,
            """
            INSERT INTO order_item (order_id, product_id, quantity)
            VALUES (:order_id, :product_id, :quantity)
            """,
            {"order_id": cart["order_id"], "product_id": product_id, "quantity": quantity},
        )
    db.commit()
    return get_cart(db, customer)


def update_item(db: Session, customer: CustomerContext, product_id: int, quantity: int) -> CartSummary:
    cart = _ensure_cart(db, customer.customer_id)
    if quantity <= 0:
        execute(
            db,
            "DELETE FROM order_item WHERE order_id = :order_id AND product_id = :product_id",
            {"order_id": cart["order_id"], "product_id": product_id},
        )
    else:
        result = execute(
            db,
            """
            UPDATE order_item
            SET quantity = :quantity
            WHERE order_id = :order_id AND product_id = :product_id
            """,
            {"quantity": quantity, "order_id": cart["order_id"], "product_id": product_id},
        )
        if result.rowcount == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    db.commit()
    return get_cart(db, customer)


def remove_item(db: Session, customer: CustomerContext, product_id: int) -> CartSummary:
    cart = _ensure_cart(db, customer.customer_id)
    execute(
        db,
        "DELETE FROM order_item WHERE order_id = :order_id AND product_id = :product_id",
        {"order_id": cart["order_id"], "product_id": product_id},
    )
    db.commit()
    return get_cart(db, customer)


def _validate_voucher(db: Session, customer_id: int, voucher_id: int) -> float:
    voucher = fetch_one(
        db,
        """
        SELECT voucher_id, expiration_date, discount_percentage
        FROM voucher
        WHERE voucher_id = :voucher_id
        """,
        {"voucher_id": voucher_id},
    )
    if not voucher:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher not found")
    if voucher["expiration_date"] and voucher["expiration_date"] < date.today():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher expired")
    used = fetch_one(
        db,
        """
        SELECT voucher_id
        FROM voucher_use
        WHERE voucher_id = :voucher_id AND customer_id = :customer_id
        """,
        {"voucher_id": voucher_id, "customer_id": customer_id},
    )
    if used:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher already used")
    return float(voucher["discount_percentage"] or 0) / 100


def _record_voucher_use(db: Session, customer_id: int, voucher_id: int) -> None:
    execute(
        db,
        "INSERT INTO voucher_use (voucher_id, customer_id) VALUES (:voucher_id, :customer_id)",
        {"voucher_id": voucher_id, "customer_id": customer_id},
    )


def _create_payment_records(db: Session, order_id: int, payload: CheckoutRequest) -> dict:
    reference = payload.payment.transaction_reference or generate_transaction_reference()
    result = execute(
        db,
        """
        INSERT INTO payment (order_id, status, transaction_reference)
        VALUES (:order_id, :status, :reference)
        """,
        {"order_id": order_id, "status": "Pending", "reference": reference},
    )
    payment_id = int(result.lastrowid)
    if payload.payment.method == "online":
        execute(
            db,
            """
            INSERT INTO online_payment (payment_id, provider, paid_at)
            VALUES (:payment_id, :provider, :paid_at)
            """,
            {"payment_id": payment_id, "provider": payload.payment.provider, "paid_at": datetime.utcnow()},
        )
    else:
        execute(
            db,
            """
            INSERT INTO in_person_payment (payment_id, physical_address, invoice_id)
            VALUES (:payment_id, :physical_address, :invoice_id)
            """,
            {
                "payment_id": payment_id,
                "physical_address": payload.shipping.address,
                "invoice_id": payload.payment.invoice_id,
            },
        )
    return {"payment_id": payment_id, "status": "Pending", "transaction_reference": reference}


def _load_payment(db: Session, order_id: int) -> Optional[dict]:
    return fetch_one(
        db,
        """
        SELECT
            p.payment_id,
            p.status,
            p.transaction_reference,
            op.provider AS online_provider,
            op.paid_at,
            ip.invoice_id
        FROM payment p
        LEFT JOIN online_payment op ON op.payment_id = p.payment_id
        LEFT JOIN in_person_payment ip ON ip.payment_id = p.payment_id
        WHERE p.order_id = :order_id
        ORDER BY p.payment_id DESC
        LIMIT 1
        """,
        {"order_id": order_id},
    )


def _load_shipping(db: Session, order_id: int) -> Optional[dict]:
    return fetch_one(
        db,
        """
        SELECT delivery_id, address, method, status, start_delivery_date, arrival_date
        FROM shipping_record
        WHERE order_id = :order_id
        ORDER BY delivery_id DESC
        LIMIT 1
        """,
        {"order_id": order_id},
    )


def checkout(db: Session, customer: CustomerContext, payload: CheckoutRequest) -> OrderSummary:
    cart = _ensure_cart(db, customer.customer_id)
    items = _fetch_items_for_order(db, cart["order_id"])
    if not items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cart is empty")

    voucher_discount = 0
    if payload.voucher_id:
        voucher_discount = _validate_voucher(db, customer.customer_id, payload.voucher_id)
    totals = _cart_totals(items, voucher_discount, payload.voucher_id)

    order_lines = fetch_all(
        db,
        """
        SELECT product_id, quantity
        FROM order_item
        WHERE order_id = :order_id
        """,
        {"order_id": cart["order_id"]},
    )
    for line in order_lines:
        product = fetch_one(
            db,
            "SELECT stock_quantity FROM product WHERE product_id = :product_id",
            {"product_id": line["product_id"]},
        )
        if not product or product["stock_quantity"] < line["quantity"]:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Stock not available")
        execute(
            db,
            """
            UPDATE product
            SET stock_quantity = stock_quantity - :quantity
            WHERE product_id = :product_id
            """,
            {"quantity": line["quantity"], "product_id": line["product_id"]},
        )

    execute(
        db,
        """
        UPDATE customer_order
        SET order_status = 'Processing', order_date = :order_date
        WHERE order_id = :order_id
        """,
        {"order_id": cart["order_id"], "order_date": date.today()},
    )

    shipping_result = execute(
        db,
        """
        INSERT INTO shipping_record (order_id, address, method, status, start_delivery_date)
        VALUES (:order_id, :address, :method, :status, :start_date)
        """,
        {
            "order_id": cart["order_id"],
            "address": payload.shipping.address,
            "method": payload.shipping.method,
            "status": "Preparing",
            "start_date": date.today(),
        },
    )
    shipping = fetch_one(
        db,
        "SELECT delivery_id, address, method, status, start_delivery_date, arrival_date FROM shipping_record WHERE delivery_id = :delivery_id",
        {"delivery_id": int(shipping_result.lastrowid)},
    )

    payment_info = _create_payment_records(db, cart["order_id"], payload)

    if payload.voucher_id:
        _record_voucher_use(db, customer.customer_id, payload.voucher_id)

    points = int(totals.total // 10)
    if points:
        execute(
            db,
            "UPDATE customer SET loyalty_points = loyalty_points + :points WHERE customer_id = :customer_id",
            {"points": points, "customer_id": customer.customer_id},
        )

    execute(
        db,
        """
        INSERT INTO customer_order (customer_id, order_status, order_date)
        VALUES (:customer_id, 'Cart', :order_date)
        """,
        {"customer_id": customer.customer_id, "order_date": date.today()},
    )
    db.commit()

    return OrderSummary(
        order_id=cart["order_id"],
        order_status="Processing",
        order_date=date.today(),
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
            delivery_id=shipping["delivery_id"],
            address=shipping["address"],
            method=shipping["method"],
            status=shipping["status"],
            start_delivery_date=shipping["start_delivery_date"],
            arrival_date=shipping["arrival_date"],
        )
        if shipping
        else None,
        payment=PaymentDetail(
            payment_id=payment_info["payment_id"],
            status=payment_info["status"],
            transaction_reference=payment_info["transaction_reference"],
            method=payload.payment.method,
            provider=payload.payment.provider,
            paid_at=datetime.utcnow().isoformat() if payload.payment.method == "online" else None,
            invoice_id=payload.payment.invoice_id,
        ),
    )


def mark_vnpay_payment_status(db: Session, params: dict[str, str]) -> dict:
    txn_ref = params.get("vnp_TxnRef")
    if not txn_ref:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing transaction reference")
    payment = fetch_one(
        db,
        """
        SELECT
            p.payment_id,
            p.order_id,
            p.status,
            p.transaction_reference,
            co.customer_id
        FROM payment p
        JOIN customer_order co ON co.order_id = p.order_id
        WHERE p.transaction_reference = :reference
        """,
        {"reference": txn_ref},
    )
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")

    success = params.get("vnp_ResponseCode") == "00" and params.get("vnp_TransactionStatus") == "00"
    if success:
        execute(
            db,
            "UPDATE payment SET status = 'Paid' WHERE payment_id = :payment_id",
            {"payment_id": payment["payment_id"]},
        )
        execute(
            db,
            """
            UPDATE online_payment
            SET paid_at = :paid_at, provider = COALESCE(:provider, provider)
            WHERE payment_id = :payment_id
            """,
            {
                "paid_at": datetime.utcnow(),
                "provider": params.get("vnp_BankCode"),
                "payment_id": payment["payment_id"],
            },
        )
        execute(
            db,
            "UPDATE customer_order SET order_status = 'Paid' WHERE order_id = :order_id",
            {"order_id": payment["order_id"]},
        )
        status_value = "Paid"
    else:
        execute(
            db,
            "UPDATE payment SET status = 'Failed' WHERE payment_id = :payment_id",
            {"payment_id": payment["payment_id"]},
        )
        execute(
            db,
            "UPDATE customer_order SET order_status = 'Failed' WHERE order_id = :order_id",
            {"order_id": payment["order_id"]},
        )
        status_value = "Failed"
    db.commit()
    return {
        "payment_id": payment["payment_id"],
        "order_id": payment["order_id"],
        "customer_id": payment["customer_id"],
        "status": status_value,
        "transaction_reference": payment["transaction_reference"],
    }


def get_order(db: Session, order_id: int, customer_id: Optional[int] = None) -> OrderSummary:
    order = fetch_one(
        db,
        """
        SELECT
            co.order_id,
            co.order_status,
            co.order_date,
            co.customer_id,
            c.username AS customer_name
        FROM customer_order co
        JOIN customer c ON c.customer_id = co.customer_id
        WHERE co.order_id = :order_id
        """,
        {"order_id": order_id},
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if customer_id and order["customer_id"] != customer_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    items = _fetch_items_for_order(db, order_id)
    total = sum(item.price * item.quantity for item in items)
    shipping = _load_shipping(db, order_id)
    payment = _load_payment(db, order_id)

    payment_detail = (
        PaymentDetail(
            payment_id=payment["payment_id"],
            status=payment["status"],
            transaction_reference=payment["transaction_reference"],
            method="online" if payment.get("online_provider") else "in_person",
            provider=payment.get("online_provider"),
            paid_at=payment.get("paid_at").isoformat() if payment.get("paid_at") else None,
            invoice_id=payment.get("invoice_id"),
        )
        if payment
        else None
    )

    shipping_detail = (
        ShippingDetail(
            delivery_id=shipping["delivery_id"],
            address=shipping["address"],
            method=shipping["method"],
            status=shipping["status"],
            start_delivery_date=shipping["start_delivery_date"],
            arrival_date=shipping["arrival_date"],
        )
        if shipping
        else None
    )

    return OrderSummary(
        order_id=order["order_id"],
        order_status=payment["status"] if payment else order["order_status"],
        order_date=order["order_date"],
        customer_name=order["customer_name"],
        total=float(total),
        voucher_id=None,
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
        shipping=shipping_detail,
        payment=payment_detail,
    )
