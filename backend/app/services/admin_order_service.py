"""Order management service - handles order listing and status updates."""
from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one, fetch_value
from ..utils.formatting import format_currency_vnd, format_date_vn
from ..views.admin import AdminOrderItem, AdminOrderSummary, OrderQueryParams, OrderCalculationRequest, OrderCalculationResponse


# ---------- Pydantic models for order creation ----------
from pydantic import BaseModel


class OrderItemInput(BaseModel):
    product_id: int
    quantity: int


class CreateOrderRequest(BaseModel):
    customer_id: int
    staff_id: str
    voucher_id: int | None = None
    items: List[OrderItemInput]
    payment_method: str = "online"  # "online" or "in_person"
    payment_provider: str | None = None  # e.g. "Momo", "VNPay", "ZaloPay"
    shipping_address: str | None = None
    shipping_method: str = "Standard"  # "Standard" or "Express"
    mark_completed: bool = False  # If True, mark order+payment as Completed immediately


def create_order_for_customer(db: Session, payload: CreateOrderRequest) -> AdminOrderSummary:
    """Create a new order on behalf of a customer (admin feature)."""
    
    # Validate customer exists
    customer = fetch_one(db, "SELECT customer_id, full_name, default_address FROM customer WHERE customer_id = :cid", {"cid": payload.customer_id})
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    
    # Validate staff exists
    staff = fetch_one(db, "SELECT staff_id FROM staff WHERE staff_id = :sid", {"sid": payload.staff_id})
    if not staff:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
    
    # Validate products and check stock
    for item in payload.items:
        product = fetch_one(db, "SELECT product_id, name, stock_quantity, price FROM product WHERE product_id = :pid", {"pid": item.product_id})
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Product {item.product_id} not found")
        if product["stock_quantity"] < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail=f"Insufficient stock for '{product['name']}': requested {item.quantity}, only {product['stock_quantity']} available"
            )
    
    # Validate voucher is assigned to this customer with quantity > 0
    if payload.voucher_id:
        customer_voucher = fetch_one(
            db, 
            """
            SELECT cv.voucher_id, cv.quantity 
            FROM customer_voucher cv
            JOIN voucher v ON v.voucher_id = cv.voucher_id
            WHERE cv.voucher_id = :vid AND cv.customer_id = :cid AND cv.quantity > 0
            """, 
            {"vid": payload.voucher_id, "cid": payload.customer_id}
        )
        if not customer_voucher:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher not available for this customer")
    
    # Determine initial status
    initial_status = "Completed" if payload.mark_completed else "Pending"
    
    # 1. Create customer_order
    execute(
        db,
        """
        INSERT INTO customer_order (customer_id, staff_id, voucher_id, order_status, order_date)
        VALUES (:customer_id, :staff_id, :voucher_id, :order_status, :order_date)
        """,
        {
            "customer_id": payload.customer_id,
            "staff_id": payload.staff_id,
            "voucher_id": payload.voucher_id,
            "order_status": initial_status,
            "order_date": datetime.now(),
        },
    )
    
    # Get the new order_id
    order_id = fetch_value(db, "SELECT LAST_INSERT_ID()")
    
    # 2. Insert order_product items
    for item in payload.items:
        execute(
            db,
            "INSERT INTO order_product (order_id, product_id, quantity) VALUES (:order_id, :product_id, :quantity)",
            {"order_id": order_id, "product_id": item.product_id, "quantity": item.quantity},
        )
        # Reduce stock
        execute(
            db,
            "UPDATE product SET stock_quantity = stock_quantity - :qty WHERE product_id = :pid",
            {"qty": item.quantity, "pid": item.product_id},
        )
    
    # 2.5 Decrement voucher quantity for this customer if voucher was used
    # Constraint: quantity > 0, so we must DELETE if quantity = 1, else decrement
    if payload.voucher_id:
        # First, delete if quantity is 1 (would become 0)
        execute(
            db,
            "DELETE FROM customer_voucher WHERE voucher_id = :vid AND customer_id = :cid AND quantity = 1",
            {"vid": payload.voucher_id, "cid": payload.customer_id},
        )
        # Then, decrement if quantity > 1 (row still exists)
        execute(
            db,
            "UPDATE customer_voucher SET quantity = quantity - 1 WHERE voucher_id = :vid AND customer_id = :cid",
            {"vid": payload.voucher_id, "cid": payload.customer_id},
        )
    
    # 3. Create payment record (trigger will calculate total_amount)
    payment_status = "Completed" if payload.mark_completed else "Pending"
    transaction_ref = f"PAY{datetime.now().strftime('%Y%m%d%H%M%S')}{order_id}"
    
    execute(
        db,
        """
        INSERT INTO payment (order_id, status, transaction_reference, total_amount)
        VALUES (:order_id, :status, :transaction_ref, 0)
        """,
        {"order_id": order_id, "status": payment_status, "transaction_ref": transaction_ref},
    )
    
    # Get payment_id
    payment_id = fetch_value(db, "SELECT LAST_INSERT_ID()")
    
    # 4. Create online_payment or in_person_payment
    if payload.payment_method == "online":
        provider = payload.payment_provider or "Admin"
        execute(
            db,
            "INSERT INTO online_payment (payment_id, provider, timestamp) VALUES (:pid, :provider, :ts)",
            {"pid": payment_id, "provider": provider, "ts": datetime.now()},
        )
    else:
        invoice_id = f"INV{datetime.now().strftime('%Y%m%d%H%M%S')}{order_id}"
        execute(
            db,
            "INSERT INTO in_person_payment (payment_id, invoice_id, physical_address) VALUES (:pid, :inv, :addr)",
            {"pid": payment_id, "inv": invoice_id, "addr": payload.shipping_address or customer["default_address"]},
        )
    
    # 5. Create shipping_record
    shipping_address = payload.shipping_address or customer["default_address"] or "N/A"
    shipping_status = "Delivered" if payload.mark_completed else "Preparing"
    arrival_date = datetime.now().date() if payload.mark_completed else None
    execute(
        db,
        """
        INSERT INTO shipping_record (order_id, company_name, address, method, status, start_delivery_date, arrival_date)
        VALUES (:order_id, :company, :address, :method, :status, :start_date, :arrival_date)
        """,
        {
            "order_id": order_id,
            "company": "Giao Hang Nhanh",
            "address": shipping_address,
            "method": payload.shipping_method,
            "status": shipping_status,
            "start_date": datetime.now().date(),
            "arrival_date": arrival_date,
        },
    )
    
    db.commit()
    
    # Return the created order
    return get_order_by_id(db, order_id)


def get_order_by_id(db: Session, order_id: int) -> AdminOrderSummary:
    """Get a single order by ID."""
    order = fetch_one(
        db,
        """
        SELECT
            co.order_id,
            co.order_status,
            co.order_date,
            co.customer_id,
            c.full_name AS customer_name,
            c.email AS customer_email,
            c.default_address AS customer_address
        FROM customer_order co
        LEFT JOIN customer c ON c.customer_id = co.customer_id
        WHERE co.order_id = :order_id
        """,
        {"order_id": order_id},
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    
    items = fetch_all(
        db,
        """
        SELECT op.product_id, op.quantity, p.name, p.price
        FROM order_product op
        LEFT JOIN product p ON p.product_id = op.product_id
        WHERE op.order_id = :order_id
        """,
        {"order_id": order_id},
    )
    
    total = float(fetch_value(db, "SELECT func_calculate_order_total(:order_id)", {"order_id": order_id}) or 0)
    
    payment = fetch_one(
        db,
        """
        SELECT p.payment_id, p.status, p.transaction_reference, op.provider AS online_provider, ip.invoice_id
        FROM payment p
        LEFT JOIN online_payment op ON op.payment_id = p.payment_id
        LEFT JOIN in_person_payment ip ON ip.payment_id = p.payment_id
        WHERE p.order_id = :order_id
        """,
        {"order_id": order_id},
    )
    
    shipping = fetch_one(
        db,
        "SELECT address, method FROM shipping_record WHERE order_id = :order_id",
        {"order_id": order_id},
    )
    
    payment_provider = None
    payment_bank = None
    payment_status = None
    payment_reference = None
    if payment:
        payment_status = payment["status"]
        payment_reference = payment["transaction_reference"]
        if payment["online_provider"]:
            payment_provider = "Online"
            payment_bank = payment["online_provider"]
        elif payment["invoice_id"]:
            payment_provider = "In Person"
    
    order_date = order["order_date"]
    if hasattr(order_date, "date"):
        order_date = order_date.date()
    
    return AdminOrderSummary(
        order_id=order["order_id"],
        order_status=order["order_status"],
        order_date=order_date,
        customer_name=order["customer_name"] or "Customer",
        customer_email=order["customer_email"],
        customer_address=order["customer_address"],
        total=round(total, 2),
        payment_status=payment_status,
        payment_provider=payment_provider,
        payment_reference=payment_reference,
        payment_bank=payment_bank,
        shipping_address=shipping["address"] if shipping else order["customer_address"],
        shipping_method=shipping["method"] if shipping else None,
        item_count=sum(item["quantity"] for item in items),
        items_total=round(total, 2),
        items=[
            AdminOrderItem(
                product_id=item["product_id"],
                name=item["name"] or f"Product #{item['product_id']}",
                quantity=item["quantity"],
                price=float(item["price"] or 0),
            )
            for item in items
        ],
    )


def list_orders(db: Session) -> List[AdminOrderSummary]:
    orders = fetch_all(
        db,
        """
        SELECT
            co.order_id,
            co.order_status,
            co.order_date,
            co.customer_id,
            c.full_name AS customer_name,
            c.email AS customer_email,
            c.default_address AS customer_address
        FROM customer_order co
        LEFT JOIN customer c ON c.customer_id = co.customer_id
        ORDER BY co.order_date DESC
        """,
    )

    summaries: List[AdminOrderSummary] = []
    for order in orders:
        items = fetch_all(
            db,
            """
            SELECT
                op.product_id,
                op.quantity,
                p.name,
                p.price
            FROM order_product op
            LEFT JOIN product p ON p.product_id = op.product_id
            WHERE op.order_id = :order_id
            """,
            {"order_id": order["order_id"]},
        )
        # Use SQL function to calculate order total (includes voucher discount)
        total = float(fetch_value(db, "SELECT func_calculate_order_total(:order_id)", {"order_id": order["order_id"]}) or 0)
        payment = fetch_one(
            db,
            """
            SELECT
                p.payment_id,
                p.status,
                p.transaction_reference,
                op.provider AS online_provider,
                ip.invoice_id
            FROM payment p
            LEFT JOIN online_payment op ON op.payment_id = p.payment_id
            LEFT JOIN in_person_payment ip ON ip.payment_id = p.payment_id
            WHERE p.order_id = :order_id
            """,
            {"order_id": order["order_id"]},
        )
        shipping = fetch_one(
            db,
            """
            SELECT address, method
            FROM shipping_record
            WHERE order_id = :order_id
            """,
            {"order_id": order["order_id"]},
        )
        payment_provider = None
        payment_bank = None
        payment_status = None
        payment_reference = None
        if payment:
            payment_status = payment["status"]
            payment_reference = payment["transaction_reference"]
            if payment["online_provider"]:
                payment_provider = "VNPAY"
                payment_bank = payment["online_provider"]
            elif payment["invoice_id"]:
                payment_provider = "In Person"
        order_date = order["order_date"]
        if hasattr(order_date, "date"):
            order_date = order_date.date()
        summaries.append(
            AdminOrderSummary(
                order_id=order["order_id"],
                order_status=payment_status or order["order_status"],
                order_date=order_date,
                customer_name=order["customer_name"] or "Customer",
                customer_email=order["customer_email"],
                customer_address=order["customer_address"],
                total=round(total, 2),
                payment_status=payment_status,
                payment_provider=payment_provider,
                payment_reference=payment_reference,
                payment_bank=payment_bank,
                shipping_address=shipping["address"] if shipping else order["customer_address"],
                shipping_method=shipping["method"] if shipping else None,
                item_count=sum(item["quantity"] for item in items),
                items_total=round(total, 2),
                items=[
                    AdminOrderItem(
                        product_id=item["product_id"],
                        name=item["name"] or f"Product #{item['product_id']}",
                        quantity=item["quantity"],
                        price=float(item["price"] or 0),
                    )
                    for item in items
                ],
            )
        )
    return summaries


def update_order_status(db: Session, order_id: int, status_value: str) -> AdminOrderSummary:
    allowed = {"Pending", "Processing", "Completed", "Cancelled"}
    normalized = status_value.title()
    if normalized not in allowed:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status")
    exists = fetch_one(db, "SELECT order_id FROM customer_order WHERE order_id = :order_id", {"order_id": order_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    execute(
        db,
        "UPDATE customer_order SET order_status = :status WHERE order_id = :order_id",
        {"status": normalized, "order_id": order_id},
    )
    execute(
        db,
        """
        UPDATE payment
        SET status = CASE
            WHEN :status = 'Cancelled' THEN 'Failed'
            WHEN :status = 'Completed' THEN 'Completed'
            ELSE status
        END
        WHERE order_id = :order_id
        """,
        {"status": normalized, "order_id": order_id},
    )
    db.commit()
    refreshed = fetch_one(
        db,
        """
        SELECT
            co.order_id,
            co.order_status,
            co.order_date,
            co.customer_id,
            c.full_name AS customer_name,
            c.email AS customer_email,
            c.default_address AS customer_address
        FROM customer_order co
        LEFT JOIN customer c ON c.customer_id = co.customer_id
        WHERE co.order_id = :order_id
        """,
        {"order_id": order_id},
    )
    if not refreshed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found after update")
    items = fetch_all(
        db,
        """
            SELECT
                op.product_id,
                op.quantity,
                p.name,
                p.price
            FROM order_product op
            LEFT JOIN product p ON p.product_id = op.product_id
            WHERE op.order_id = :order_id
            """,
            {"order_id": order_id},
    )
    total = sum(item["quantity"] * float(item["price"] or 0) for item in items)
    
    # Convert datetime to date if needed
    order_date = refreshed["order_date"]
    if hasattr(order_date, 'date'):  # It's a datetime object
        order_date = order_date.date()
    elif isinstance(order_date, str):  # It's a string
        order_date = order_date.split('T')[0]  # Extract date part from ISO string
    
    return AdminOrderSummary(
        order_id=refreshed["order_id"],
        order_status=normalized,
        order_date=order_date,
        customer_name=refreshed["customer_name"] or "Customer",
        customer_email=refreshed["customer_email"],
        customer_address=refreshed["customer_address"],
        total=round(total, 2),
        payment_status=None,
        payment_provider=None,
        payment_reference=None,
        payment_bank=None,
        shipping_address=None,
        shipping_method=None,
        item_count=sum(item["quantity"] for item in items),
        items_total=round(total, 2),
        items=[
            AdminOrderItem(
                product_id=item["product_id"],
                name=item["name"] or f"Product #{item['product_id']}",
                quantity=item["quantity"],
                price=float(item["price"] or 0),
            )
            for item in items
        ],
    )


def complete_order(db: Session, order_id: int) -> dict:
    """
    Complete an order using stored procedure.
    Uses stored procedure: sp_complete_order
    - Validates order status
    - Deducts stock quantities
    - Updates order status to Completed
    - All in a transaction (all or nothing)
    """
    # Check order exists
    exists = fetch_one(db, "SELECT order_id FROM customer_order WHERE order_id = :order_id", {"order_id": order_id})
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    
    try:
        execute(db, "CALL sp_complete_order(:order_id)", {"order_id": order_id})
        db.commit()
        return {"status": "success", "message": f"Order {order_id} completed successfully"}
    except Exception as e:
        db.rollback()
        error_msg = str(e)
        if "already completed" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Order is already completed")
        elif "cancelled" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot complete a cancelled order")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to complete order: {error_msg}")


# =============================================================================
# ORDER QUERY FUNCTIONS (filtering/sorting/searching)
# =============================================================================

def query_orders(db: Session, params: OrderQueryParams) -> List[dict]:
    """Query orders with filtering and sorting - ALL in SQL"""
    where_clauses = ["1=1"]
    query_params = {}
    
    if params.search:
        where_clauses.append("""
            (LOWER(c.full_name) LIKE LOWER(:search)
             OR CAST(co.order_id AS CHAR) LIKE :search
             OR LOWER(c.email) LIKE LOWER(:search))
        """)
        query_params["search"] = f"%{params.search}%"
    
    if params.status_filter and params.status_filter != 'all':
        where_clauses.append("co.order_status = :status")
        query_params["status"] = params.status_filter
    
    order_clause = "co.order_id DESC"
    if params.sort_by == 'orderId':
        order_clause = f"co.order_id {'DESC' if params.sort_dir == 'desc' else 'ASC'}"
    elif params.sort_by == 'orderDate':
        order_clause = f"co.order_date {'DESC' if params.sort_dir == 'desc' else 'ASC'}"
    elif params.sort_by == 'total':
        order_clause = f"order_total {'DESC' if params.sort_dir == 'desc' else 'ASC'}"
    elif params.sort_by == 'customerName':
        order_clause = f"c.full_name {'DESC' if params.sort_dir == 'desc' else 'ASC'}"
    
    sql = f"""
        SELECT 
            co.order_id,
            co.order_status,
            co.order_date,
            c.full_name AS customer_name,
            c.email AS customer_email,
            c.default_address AS customer_address,
            COALESCE(func_calculate_order_total(co.order_id), 0) AS order_total,
            py.status AS payment_status,
            op_pay.provider AS payment_provider,
            py.transaction_reference AS payment_reference,
            ip_pay.physical_address AS payment_address,
            sr.address AS shipping_address,
            sr.method AS shipping_method,
            sr.status AS shipping_status,
            (SELECT COUNT(*) FROM order_product op WHERE op.order_id = co.order_id) AS item_count,
            COALESCE(func_calculate_order_total(co.order_id), 0) AS items_total
        FROM customer_order co
        JOIN customer c ON c.customer_id = co.customer_id
        LEFT JOIN payment py ON py.order_id = co.order_id
        LEFT JOIN online_payment op_pay ON op_pay.payment_id = py.payment_id
        LEFT JOIN in_person_payment ip_pay ON ip_pay.payment_id = py.payment_id
        LEFT JOIN shipping_record sr ON sr.order_id = co.order_id
        WHERE {' AND '.join(where_clauses)}
        ORDER BY {order_clause}
    """
    
    rows = fetch_all(db, sql, query_params)
    result = []
    
    for row in rows:
        items = fetch_all(
            db,
            """SELECT op.quantity, p.name, p.price
               FROM order_product op
               JOIN product p ON p.product_id = op.product_id
               WHERE op.order_id = :oid""",
            {"oid": row["order_id"]}
        )
        
        order_date = row["order_date"]
        if hasattr(order_date, 'date'):
            order_date = order_date.date()
        
        result.append({
            "orderId": row["order_id"],
            "orderStatus": row["order_status"],
            "orderDate": str(order_date),
            "orderDateFormatted": format_date_vn(row["order_date"]) if row["order_date"] else "",
            "customerName": row["customer_name"] or "Customer",
            "customerEmail": row.get("customer_email"),
            "customerAddress": row.get("customer_address"),
            "total": float(row["order_total"]),
            "totalFormatted": format_currency_vnd(float(row["order_total"])),
            "paymentStatus": row.get("payment_status"),
            "paymentProvider": row.get("payment_provider"),
            "paymentReference": row.get("payment_reference"),
            "paymentAddress": row.get("payment_address"),
            "shippingAddress": row.get("shipping_address"),
            "shippingMethod": row.get("shipping_method"),
            "shippingStatus": row.get("shipping_status"),
            "itemCount": row.get("item_count", 0),
            "itemsTotal": float(row.get("items_total", 0)),
            "itemsTotalFormatted": format_currency_vnd(float(row.get("items_total", 0))),
            "items": [{
                "productId": 0,
                "name": item["name"],
                "quantity": item["quantity"],
                "price": float(item["price"]),
                "priceFormatted": format_currency_vnd(float(item["price"]))
            } for item in items]
        })
    
    return result


def calculate_order_totals(db: Session, request: OrderCalculationRequest) -> OrderCalculationResponse:
    """
    Calculate order subtotal, discount, and total.
    ALL calculation logic is here in backend - frontend just displays results.
    """
    subtotal = Decimal('0')
    item_count = len(request.items)
    unit_count = 0
    
    for item in request.items:
        product_id = item.get('productId') or item.get('product_id')
        quantity = item.get('quantity', 0)
        unit_count += quantity
        
        product = fetch_one(
            db,
            "SELECT price FROM product WHERE product_id = :pid",
            {"pid": product_id}
        )
        if product:
            price = Decimal(str(product['price']))
            subtotal += price * quantity
    
    discount_percentage = Decimal('0')
    discount_amount = Decimal('0')
    voucher_code = None
    
    if request.voucher_id:
        voucher = fetch_one(
            db,
            """SELECT code, discount_percentage 
               FROM voucher 
               WHERE voucher_id = :vid AND expiration_date >= CURDATE()""",
            {"vid": request.voucher_id}
        )
        if voucher:
            voucher_code = voucher['code']
            discount_percentage = Decimal(str(voucher['discount_percentage']))
            discount_amount = subtotal * (discount_percentage / 100)
    
    total = subtotal - discount_amount
    
    return OrderCalculationResponse(
        subtotal=float(subtotal),
        subtotal_formatted=format_currency_vnd(float(subtotal)),
        discount_amount=float(discount_amount),
        discount_amount_formatted=format_currency_vnd(float(discount_amount)),
        discount_percentage=float(discount_percentage),
        total=float(total),
        total_formatted=format_currency_vnd(float(total)),
        item_count=item_count,
        unit_count=unit_count,
        voucher_code=voucher_code
    )
