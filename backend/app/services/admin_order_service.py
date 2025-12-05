"""Order management service - handles order listing and status updates."""
from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import List, Mapping, Optional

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


# =============================================================================
# STORED PROCEDURE CALLS
# =============================================================================

def _call_sp_list_orders(
    db: Session,
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    sort_by: Optional[str] = None,
    sort_dir: Optional[str] = None
) -> List[Mapping]:
    """
    Call sp_list_orders stored procedure.
    Handles search, status filter, and sorting for orders.
    """
    return fetch_all(
        db,
        "CALL sp_list_orders(:search, :status_filter, :sort_by, :sort_dir)",
        {
            "search": search or None,
            "status_filter": status_filter or None,
            "sort_by": sort_by or "orderId",
            "sort_dir": sort_dir or "desc"
        }
    )


def _call_sp_get_order_details(db: Session, order_id: int) -> Optional[Mapping]:
    """Call sp_get_order_details stored procedure."""
    rows = fetch_all(
        db,
        "CALL sp_get_order_details(:order_id)",
        {"order_id": order_id}
    )
    return rows[0] if rows else None


def _call_sp_get_order_items(db: Session, order_id: int) -> List[Mapping]:
    """Call sp_get_order_items stored procedure."""
    return fetch_all(
        db,
        "CALL sp_get_order_items(:order_id)",
        {"order_id": order_id}
    )


def _call_sp_create_order_full(
    db: Session,
    customer_id: int,
    staff_id: str,
    voucher_id: Optional[int],
    payment_method: str,
    payment_provider: Optional[str],
    shipping_address: Optional[str],
    shipping_method: str,
    mark_completed: bool,
    item_list: str
) -> int:
    """
    Call sp_create_order_full stored procedure.
    Creates order, items, payment, shipping in a single atomic transaction.
    
    Args:
        item_list: string format "product_id:quantity,product_id:quantity"
    
    Returns:
        new order_id
    """
    execute(db, "SET @new_order_id = 0")
    execute(
        db,
        """CALL sp_create_order_full(
            :customer_id, :staff_id, :voucher_id, :payment_method, 
            :payment_provider, :shipping_address, :shipping_method, 
            :mark_completed, :item_list, @new_order_id
        )""",
        {
            "customer_id": customer_id,
            "staff_id": staff_id,
            "voucher_id": voucher_id,
            "payment_method": payment_method,
            "payment_provider": payment_provider,
            "shipping_address": shipping_address,
            "shipping_method": shipping_method,
            "mark_completed": mark_completed,
            "item_list": item_list
        }
    )
    result = fetch_one(db, "SELECT @new_order_id AS order_id")
    return int(result["order_id"]) if result else 0


def _call_sp_update_order_full(
    db: Session,
    order_id: int,
    new_status: Optional[str] = None,
    shipping_address: Optional[str] = None,
    shipping_method: Optional[str] = None,
    item_list: Optional[str] = None
) -> Optional[Mapping]:
    """
    Call sp_update_order_full stored procedure.
    Updates order status, shipping details, and/or items atomically.
    
    Args:
        item_list: optional string format "product_id:quantity,..."
                   If provided, replaces all existing items (restores old stock, deducts new)
    
    Returns:
        Updated order info mapping
    """
    rows = fetch_all(
        db,
        """CALL sp_update_order_full(
            :order_id, :new_status, :shipping_address, :shipping_method, :item_list
        )""",
        {
            "order_id": order_id,
            "new_status": new_status,
            "shipping_address": shipping_address,
            "shipping_method": shipping_method,
            "item_list": item_list
        }
    )
    return rows[0] if rows else None


def _call_sp_delete_order(db: Session, order_id: int) -> None:
    """
    Call sp_delete_order stored procedure.
    Deletes order and restores stock for all items atomically.
    """
    execute(
        db,
        "CALL sp_delete_order(:order_id)",
        {"order_id": order_id}
    )


def _build_order_summary_from_sp(order: Mapping, items: List[Mapping]) -> AdminOrderSummary:
    """Build AdminOrderSummary from stored procedure results."""
    # Handle order_date
    order_date = order["order_date"]
    if hasattr(order_date, "date"):
        order_date = order_date.date()
    
    total = float(order.get("order_total") or 0)
    
    return AdminOrderSummary(
        order_id=order["order_id"],
        order_status=order["order_status"],
        order_date=order_date,
        customer_name=order.get("customer_name") or "Customer",
        customer_email=order.get("customer_email"),
        customer_address=order.get("customer_address"),
        total=round(total, 2),
        payment_status=order.get("payment_status"),
        payment_method=order.get("payment_method"),
        payment_provider=order.get("online_provider"),
        payment_reference=order.get("payment_reference"),
        payment_bank=None,
        shipping_address=order.get("shipping_address") or order.get("customer_address"),
        shipping_method=order.get("shipping_method"),
        voucher_code=order.get("voucher_code"),
        voucher_discount=float(order["discount_percentage"]) if order.get("discount_percentage") else None,
        item_count=sum(item["quantity"] for item in items),
        items_total=round(total, 2),
        items=[
            AdminOrderItem(
                product_id=item.get("product_id", 0),
                name=item.get("name") or f"Product #{item.get('product_id', 0)}",
                quantity=item["quantity"],
                price=float(item.get("price") or 0),
            )
            for item in items
        ],
    )


def create_order_for_customer(db: Session, payload: CreateOrderRequest) -> AdminOrderSummary:
    """
    Create a new order on behalf of a customer (admin feature).
    Uses stored procedure: sp_create_order_full (atomic transaction in SQL)
    """
    # Build item list string: "product_id:quantity,product_id:quantity"
    item_list = ",".join(
        f"{item.product_id}:{item.quantity}" for item in payload.items
    )
    
    if not item_list:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Order must have at least one item"
        )
    
    try:
        # Create order with all items in single atomic transaction
        order_id = _call_sp_create_order_full(
            db,
            customer_id=payload.customer_id,
            staff_id=payload.staff_id,
            voucher_id=payload.voucher_id,
            payment_method=payload.payment_method,
            payment_provider=payload.payment_provider,
            shipping_address=payload.shipping_address,
            shipping_method=payload.shipping_method,
            mark_completed=payload.mark_completed,
            item_list=item_list
        )
        
        if not order_id:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
                detail="Failed to create order"
            )
        
        # Return the created order
        return get_order_by_id(db, order_id)
        
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "Customer not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
        elif "Staff not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff not found")
        elif "Voucher not available" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher not available for this customer")
        elif "Insufficient stock" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error_msg)
        elif "Product not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error_msg)
        elif "Item list cannot be empty" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Order must have at least one item")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to create order: {error_msg}")


def get_order_by_id(db: Session, order_id: int) -> AdminOrderSummary:
    """Get a single order by ID using stored procedures."""
    order = _call_sp_get_order_details(db, order_id)
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    
    items = _call_sp_get_order_items(db, order_id)
    return _build_order_summary_from_sp(order, items)


def list_orders(db: Session) -> List[AdminOrderSummary]:
    """List all orders using stored procedure."""
    orders = _call_sp_list_orders(db)
    
    summaries: List[AdminOrderSummary] = []
    for order in orders:
        items = _call_sp_get_order_items(db, order["order_id"])
        
        order_date = order["order_date"]
        if hasattr(order_date, "date"):
            order_date = order_date.date()
        
        total = float(order.get("order_total") or 0)
        
        summaries.append(
            AdminOrderSummary(
                order_id=order["order_id"],
                order_status=order.get("order_status") or "Pending",
                order_date=order_date,
                customer_name=order.get("customer_name") or "Customer",
                customer_email=order.get("customer_email"),
                customer_address=order.get("customer_address"),
                total=round(total, 2),
                payment_status=order.get("payment_status"),
                payment_method=order.get("payment_method"),
                payment_provider=order.get("payment_provider"),
                payment_reference=order.get("payment_reference"),
                payment_bank=None,
                shipping_address=order.get("shipping_address") or order.get("customer_address"),
                shipping_method=order.get("shipping_method"),
                voucher_code=order.get("voucher_code"),
                voucher_discount=float(order["voucher_discount"]) if order.get("voucher_discount") else None,
                item_count=order.get("item_count") or sum(item["quantity"] for item in items),
                items_total=round(total, 2),
                items=[
                    AdminOrderItem(
                        product_id=item.get("product_id", 0),
                        name=item.get("name") or f"Product #{item.get('product_id', 0)}",
                        quantity=item["quantity"],
                        price=float(item.get("price") or 0),
                    )
                    for item in items
                ],
            )
        )
    return summaries


def update_order_status(db: Session, order_id: int, status_value: str) -> AdminOrderSummary:
    """
    Update order status using stored procedure.
    Uses sp_update_order_full (atomic transaction in SQL)
    """
    try:
        result = _call_sp_update_order_full(db, order_id, new_status=status_value)
        if not result:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        
        # Return full order details
        return get_order_by_id(db, order_id)
        
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "Invalid status" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status")
        elif "Order not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        elif "Cannot edit items of a completed order" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error_msg)
        elif "Cannot edit items of a cancelled order" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error_msg)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to update order: {error_msg}")


def update_order_full(
    db: Session,
    order_id: int,
    new_status: Optional[str] = None,
    shipping_address: Optional[str] = None,
    shipping_method: Optional[str] = None,
    items: Optional[List[OrderItemInput]] = None
) -> AdminOrderSummary:
    """
    Update an order with full edit capability.
    Uses stored procedure: sp_update_order_full (atomic transaction in SQL)
    
    Args:
        order_id: ID of the order to update
        new_status: New order status (optional)
        shipping_address: New shipping address (optional)
        shipping_method: New shipping method (optional)
        items: New list of items (optional). If provided, replaces all existing items.
    
    Returns:
        Updated order summary
    """
    # Build item list string if items provided
    item_list = None
    if items:
        item_list = ",".join(f"{item.product_id}:{item.quantity}" for item in items)
    
    try:
        result = _call_sp_update_order_full(
            db,
            order_id=order_id,
            new_status=new_status,
            shipping_address=shipping_address,
            shipping_method=shipping_method,
            item_list=item_list
        )
        
        if not result:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        
        # Return full order details
        return get_order_by_id(db, order_id)
        
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "Invalid status" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status")
        elif "Order not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        elif "Cannot edit items of a completed order" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error_msg)
        elif "Cannot edit items of a cancelled order" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error_msg)
        elif "Insufficient stock" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=error_msg)
        elif "Product not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error_msg)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to update order: {error_msg}")


def delete_order(db: Session, order_id: int) -> dict:
    """
    Delete an order and restore stock for all items.
    Uses stored procedure: sp_delete_order (atomic transaction in SQL)
    
    Args:
        order_id: ID of the order to delete
    
    Returns:
        Success message dict
    """
    try:
        _call_sp_delete_order(db, order_id)
        return {"status": "success", "message": f"Order {order_id} deleted successfully"}
        
    except Exception as e:
        error_msg = str(e)
        if "Order not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        elif "Invalid order_id" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid order ID")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to delete order: {error_msg}")


def complete_order(db: Session, order_id: int) -> dict:
    """
    Complete an order using stored procedure.
    Uses stored procedure: sp_complete_order (has internal transaction handling)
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
        return {"status": "success", "message": f"Order {order_id} completed successfully"}
    except Exception as e:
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
    """Query orders with filtering and sorting using stored procedure."""
    orders = _call_sp_list_orders(
        db,
        search=params.search,
        status_filter=params.status_filter,
        sort_by=params.sort_by,
        sort_dir=params.sort_dir
    )
    
    result = []
    for row in orders:
        items = _call_sp_get_order_items(db, row["order_id"])
        
        order_date = row["order_date"]
        if hasattr(order_date, 'date'):
            order_date = order_date.date()
        
        total = float(row.get("order_total") or 0)
        
        result.append({
            "orderId": row["order_id"],
            "orderStatus": row["order_status"],
            "orderDate": str(order_date),
            "orderDateFormatted": format_date_vn(row["order_date"]) if row["order_date"] else "",
            "customerName": row.get("customer_name") or "Customer",
            "customerEmail": row.get("customer_email"),
            "customerAddress": row.get("customer_address"),
            "total": total,
            "totalFormatted": format_currency_vnd(total),
            "paymentStatus": row.get("payment_status"),
            "paymentMethod": row.get("payment_method"),
            "paymentProvider": row.get("payment_provider"),
            "paymentReference": row.get("payment_reference"),
            "paymentAddress": row.get("payment_address"),
            "shippingAddress": row.get("shipping_address"),
            "shippingMethod": row.get("shipping_method"),
            "shippingStatus": row.get("shipping_status"),
            "voucherCode": row.get("voucher_code"),
            "voucherDiscount": float(row["voucher_discount"]) if row.get("voucher_discount") else None,
            "itemCount": row.get("item_count") or 0,
            "itemsTotal": total,
            "itemsTotalFormatted": format_currency_vnd(total),
            "items": [{
                "productId": item.get("product_id", 0),
                "name": item.get("name") or "",
                "quantity": item["quantity"],
                "price": float(item.get("price") or 0),
                "priceFormatted": format_currency_vnd(float(item.get("price") or 0))
            } for item in items]
        })
    
    return result


def calculate_order_totals(db: Session, request: OrderCalculationRequest) -> OrderCalculationResponse:
    """
    Calculate order subtotal, discount, and total.
    Uses stored procedure: sp_calculate_order_totals
    """
    # Build comma-separated lists for the stored procedure
    product_ids = ','.join(str(item.get('productId') or item.get('product_id')) for item in request.items)
    quantities = ','.join(str(item.get('quantity', 0)) for item in request.items)
    
    if not product_ids:
        # No items - return zeros
        return OrderCalculationResponse(
            subtotal=0.0,
            subtotal_formatted=format_currency_vnd(0),
            discount_amount=0.0,
            discount_amount_formatted=format_currency_vnd(0),
            discount_percentage=0.0,
            total=0.0,
            total_formatted=format_currency_vnd(0),
            item_count=0,
            unit_count=0,
            voucher_code=None
        )
    
    try:
        # Call the stored procedure
        rows = fetch_all(
            db,
            "CALL sp_calculate_order_totals(:voucher_id, :product_ids, :quantities)",
            {
                "voucher_id": request.voucher_id,
                "product_ids": product_ids,
                "quantities": quantities
            }
        )
        
        if rows:
            row = rows[0]
            subtotal = float(row.get('subtotal') or 0)
            discount_amount = float(row.get('discount_amount') or 0)
            discount_percentage = float(row.get('discount_percentage') or 0)
            total = float(row.get('total') or 0)
            item_count = int(row.get('item_count') or 0)
            unit_count = int(row.get('unit_count') or 0)
            voucher_code = row.get('voucher_code')
            
            return OrderCalculationResponse(
                subtotal=subtotal,
                subtotal_formatted=format_currency_vnd(subtotal),
                discount_amount=discount_amount,
                discount_amount_formatted=format_currency_vnd(discount_amount),
                discount_percentage=discount_percentage,
                total=total,
                total_formatted=format_currency_vnd(total),
                item_count=item_count,
                unit_count=unit_count,
                voucher_code=voucher_code
            )
    except Exception:
        # Fallback to Python calculation if stored procedure fails
        pass
    
    # Fallback: Python calculation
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
