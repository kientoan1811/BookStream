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

SHIPPING_FEES = {"standard": 10000.0, "express": 20000.0}


def _ensure_cart(db: Session, customer_id: int):
    staff = fetch_one(db, "SELECT staff_id FROM staff ORDER BY staff_id LIMIT 1")
    if not staff:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="No staff available")
    staff_id = staff["staff_id"]
    cart = fetch_one(
        db,
        """
        SELECT order_id, order_status, order_date
        FROM customer_order
        WHERE customer_id = :customer_id AND order_status = 'Pending'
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
        INSERT INTO customer_order (customer_id, staff_id, order_status, order_date)
        VALUES (:customer_id, :staff_id, 'Pending', :order_date)
        """,
        {"customer_id": customer_id, "staff_id": staff_id, "order_date": datetime.utcnow()},
    )
    db.commit()
    return {"order_id": int(result.lastrowid), "order_status": "Pending", "order_date": datetime.utcnow()}


def _fetch_items_for_order(db: Session, order_id: int) -> List[CartItem]:
    rows = fetch_all(
        db,
        """
        SELECT
            op.product_id,
            op.quantity,
            p.name,
            p.price,
            GROUP_CONCAT(DISTINCT a.full_name) AS author_names,
            GROUP_CONCAT(DISTINCT pc.category) AS category_names
        FROM order_product op
        JOIN product p ON p.product_id = op.product_id
        LEFT JOIN book_author ba ON ba.book_id = p.product_id
        LEFT JOIN authors a ON a.author_id = ba.author_id
        LEFT JOIN product_category pc ON pc.product_id = p.product_id
        WHERE op.order_id = :order_id
        GROUP BY op.product_id, op.quantity, p.name, p.price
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


def _cart_totals(
    items: List[CartItem], voucher_discount: float = 0, voucher_id: Optional[int] = None, shipping_method: Optional[str] = None
) -> CartSummary:
    subtotal = sum(item.subtotal for item in items)
    if shipping_method and shipping_method in SHIPPING_FEES:
        shipping = SHIPPING_FEES[shipping_method]
    else:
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
        shipping_method=shipping_method,
    )


def get_cart(
    db: Session, customer: CustomerContext, voucher_id: Optional[int] = None, shipping_method: Optional[str] = None
) -> CartSummary:
    cart = _ensure_cart(db, customer.customer_id)
    items = _fetch_items_for_order(db, cart["order_id"])
    voucher_discount = 0
    if voucher_id:
        voucher_discount = _validate_voucher(db, customer.customer_id, voucher_id)
    return _cart_totals(items, voucher_discount, voucher_id, shipping_method)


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
        FROM order_product
        WHERE order_id = :order_id AND product_id = :product_id
        """,
        {"order_id": cart["order_id"], "product_id": product_id},
    )
    if existing:
        execute(
            db,
            """
            UPDATE order_product
            SET quantity = quantity + :quantity
            WHERE order_id = :order_id AND product_id = :product_id
            """,
            {"quantity": quantity, "order_id": cart["order_id"], "product_id": product_id},
        )
    else:
        execute(
            db,
            """
            INSERT INTO order_product (order_id, product_id, quantity)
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
            "DELETE FROM order_product WHERE order_id = :order_id AND product_id = :product_id",
            {"order_id": cart["order_id"], "product_id": product_id},
        )
    else:
        result = execute(
            db,
            """
            UPDATE order_product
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
        "DELETE FROM order_product WHERE order_id = :order_id AND product_id = :product_id",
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
        SELECT quantity
        FROM customer_voucher
        WHERE voucher_id = :voucher_id AND customer_id = :customer_id AND quantity > 0
        """,
        {"voucher_id": voucher_id, "customer_id": customer_id},
    )
    # If a specific assignment exists, ensure it has remaining quantity. Otherwise allow general voucher use.
    if used is not None and used.get("quantity", 0) <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher not available")
    return float(voucher["discount_percentage"] or 0) / 100


def _record_voucher_use(db: Session, customer_id: int, voucher_id: int) -> None:
    row = fetch_one(
        db,
        """
        SELECT quantity
        FROM customer_voucher
        WHERE voucher_id = :voucher_id AND customer_id = :customer_id
        """,
        {"voucher_id": voucher_id, "customer_id": customer_id},
    )
    if row:
        qty = int(row.get("quantity") or 0)
        if qty <= 0:
            db.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher not available")
        if qty == 1:
            execute(
                db,
                "DELETE FROM customer_voucher WHERE voucher_id = :voucher_id AND customer_id = :customer_id",
                {"voucher_id": voucher_id, "customer_id": customer_id},
            )
        else:
            execute(
                db,
                """
                UPDATE customer_voucher
                SET quantity = quantity - 1
                WHERE voucher_id = :voucher_id AND customer_id = :customer_id
                """,
                {"voucher_id": voucher_id, "customer_id": customer_id},
            )
    # If no specific assignment exists, allow one-time use without creating a new row.


def _create_payment_records(db: Session, order_id: int, payload: CheckoutRequest, total_amount: float) -> dict:
    reference = payload.payment.transaction_reference or generate_transaction_reference()
    result = execute(
        db,
        """
        INSERT INTO payment (order_id, status, transaction_reference, total_amount)
        VALUES (:order_id, :status, :reference, :total_amount)
        """,
        {"order_id": order_id, "status": "Pending", "reference": reference, "total_amount": total_amount},
    )
    payment_id = int(result.lastrowid)
    if payload.payment.method == "online":
        execute(
            db,
            """
            INSERT INTO online_payment (payment_id, provider, timestamp)
            VALUES (:payment_id, :provider, :timestamp)
            """,
            {"payment_id": payment_id, "provider": payload.payment.provider or "VNPAY", "timestamp": datetime.utcnow()},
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
            p.total_amount,
            op.provider AS online_provider,
            op.timestamp AS paid_at,
            ip.invoice_id,
            ip.physical_address
        FROM payment p
        LEFT JOIN online_payment op ON op.payment_id = p.payment_id
        LEFT JOIN in_person_payment ip ON ip.payment_id = p.payment_id
        WHERE p.order_id = :order_id
        """,
        {"order_id": order_id},
    )

def prepare_payment_for_order(db: Session, customer: CustomerContext, order_id: int, transaction_reference: Optional[str] = None) -> dict:
    order = fetch_one(
        db,
        """
        SELECT order_id, customer_id
        FROM customer_order
        WHERE order_id = :order_id
        """,
        {"order_id": order_id},
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if order["customer_id"] != customer.customer_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    payment = _load_payment(db, order_id)
    if not payment:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No payment record for this order")
    if payment["status"] == "Completed":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Order already paid")

    txn_ref = transaction_reference or generate_transaction_reference()
    execute(
        db,
        """
        UPDATE payment
        SET transaction_reference = :reference, status = 'Pending'
        WHERE payment_id = :payment_id
        """,
        {"reference": txn_ref, "payment_id": payment["payment_id"]},
    )
    db.commit()
    amount = float(payment.get("total_amount") or 0)
    return {"amount": amount, "transaction_reference": txn_ref}


def _load_shipping(db: Session, order_id: int) -> Optional[dict]:
    return fetch_one(
        db,
        """
        SELECT shipping_id, address, method, status, start_delivery_date, arrival_date
        FROM shipping_record
        WHERE order_id = :order_id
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
    totals = _cart_totals(items, voucher_discount, payload.voucher_id, payload.shipping.method)

    order_lines = fetch_all(
        db,
        """
        SELECT product_id, quantity
        FROM order_product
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
        SET order_status = 'Processing',
            order_date = :order_date,
            voucher_id = :voucher_id
        WHERE order_id = :order_id
        """,
        {"order_id": cart["order_id"], "order_date": datetime.utcnow(), "voucher_id": payload.voucher_id},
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
        "SELECT shipping_id, address, method, status, start_delivery_date, arrival_date FROM shipping_record WHERE shipping_id = :shipping_id",
        {"shipping_id": int(shipping_result.lastrowid)},
    )

    payment_info = _create_payment_records(db, cart["order_id"], payload, totals.total)

    if payload.voucher_id:
        _record_voucher_use(db, customer.customer_id, payload.voucher_id)

    points = int(totals.total // 10)
    if points:
        execute(
            db,
            "UPDATE customer SET loyalty_points = loyalty_points + :points WHERE customer_id = :customer_id",
            {"points": points, "customer_id": customer.customer_id},
        )

    new_cart_staff = fetch_one(db, "SELECT staff_id FROM staff ORDER BY staff_id LIMIT 1")
    if not new_cart_staff:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="No staff available")
    execute(
        db,
        """
        INSERT INTO customer_order (customer_id, staff_id, order_status, order_date)
        VALUES (:customer_id, :staff_id, 'Pending', :order_date)
        """,
        {"customer_id": customer.customer_id, "staff_id": new_cart_staff["staff_id"], "order_date": datetime.utcnow()},
    )
    db.commit()

    return OrderSummary(
        order_id=cart["order_id"],
        order_status="Processing",
        order_date=date.today(),
        customer_name=customer.full_name,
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
            shipping_id=shipping["shipping_id"],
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
        is_successful=False,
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
            "UPDATE payment SET status = 'Completed' WHERE payment_id = :payment_id",
            {"payment_id": payment["payment_id"]},
        )
        execute(
            db,
            """
            UPDATE online_payment
            SET timestamp = :paid_at, provider = COALESCE(:provider, provider)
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
            "UPDATE customer_order SET order_status = 'Completed' WHERE order_id = :order_id",
            {"order_id": payment["order_id"]},
        )
        status_value = "Completed"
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


def list_customer_vouchers(db: Session, customer_id: int) -> list[dict]:
    today = date.today()
    rows = fetch_all(
        db,
        """
        SELECT
            v.voucher_id,
            v.code,
            v.discount_percentage,
            v.expiration_date,
            COALESCE(cv.quantity, 1) AS quantity,
            CASE WHEN v.expiration_date < :today THEN 1 ELSE 0 END AS is_expired
        FROM customer_voucher cv
        RIGHT JOIN voucher v ON v.voucher_id = cv.voucher_id AND cv.customer_id = :customer_id
        ORDER BY v.expiration_date ASC
        """,
        {"customer_id": customer_id, "today": today},
    )
    return rows


def get_order(db: Session, order_id: int, customer_id: Optional[int] = None) -> OrderSummary:
    order = fetch_one(
        db,
        """
        SELECT
            co.order_id,
            co.order_status,
            co.order_date,
            co.customer_id,
            co.voucher_id,
            c.full_name AS customer_name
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
            shipping_id=shipping["shipping_id"],
            address=shipping["address"],
            method=shipping["method"],
            status=shipping["status"],
            start_delivery_date=shipping["start_delivery_date"],
            arrival_date=shipping["arrival_date"],
        )
        if shipping
        else None
    )

    raw_order_date = order["order_date"]
    if isinstance(raw_order_date, datetime):
        order_date = raw_order_date.date()
    elif isinstance(raw_order_date, date):
        order_date = raw_order_date
    else:
        try:
            order_date = datetime.fromisoformat(str(raw_order_date)).date()
        except Exception:
            order_date = date.today()

    # Compute discount if voucher was applied (based on current order total and subtotal).
    discount_amount = 0.0
    if order.get("voucher_id"):
        subtotal = sum(item.subtotal for item in items)
        discount_amount = max(0.0, round(subtotal - float(total), 2))

    success_statuses = {"completed", "paid", "success"}
    payment_status = (payment_detail.status or "").lower() if payment_detail else ""
    order_status = (order["order_status"] or "").lower()
    is_successful = payment_status in success_statuses or order_status in success_statuses

    return OrderSummary(
        order_id=order["order_id"],
        order_status=payment["status"] if payment else order["order_status"],
        order_date=order_date,
        customer_name=order["customer_name"],
        total=float(total),
        voucher_id=order.get("voucher_id"),
        discount=discount_amount,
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
        is_successful=is_successful,
    )
