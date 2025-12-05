from __future__ import annotations

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from .deps import get_db
from ..views.admin import AdminOrderSummary, AdminProduct, UpsertProductRequest
from ..views.admin_dashboard import AdminDashboardOverview
from ..views.voucher import VoucherCreateRequest, VoucherResponse, VoucherUpdateRequest
from ..views.staff import StaffCreateRequest, StaffResponse, StaffUpdateRequest
from ..views.review import ReviewModerationResponse
from ..views.customer_admin import AdminCustomerResponse
from ..services import (
    admin_product_service,
    admin_order_service,
    admin_voucher_service,
    admin_staff_service,
    admin_review_service,
    admin_customer_service,
    admin_dashboard_service,
)
from ..services.admin_order_service import CreateOrderRequest

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/products", response_model=list[AdminProduct])
def admin_products(db: Session = Depends(get_db)):
    return admin_product_service.list_products(db)


@router.get("/products/books", response_model=list[AdminProduct])
def admin_books(db: Session = Depends(get_db)):
    return admin_product_service.list_books(db)


@router.get("/products/non-books", response_model=list[AdminProduct])
def admin_non_books(db: Session = Depends(get_db)):
    return admin_product_service.list_non_books(db)


@router.post("/products", response_model=AdminProduct)
def create_product(
    payload: UpsertProductRequest,
    db: Session = Depends(get_db),
):
    return admin_product_service.create_product(db, payload)


@router.put("/products/{product_id}", response_model=AdminProduct)
def update_product(
    product_id: int,
    payload: UpsertProductRequest,
    db: Session = Depends(get_db),
):
    return admin_product_service.update_product(db, product_id, payload)


@router.delete("/products/{product_id}")
def delete_product(product_id: int, force: bool = False, db: Session = Depends(get_db)):
    admin_product_service.delete_product(db, product_id, force=force)
    return {"status": "deleted"}


@router.get("/orders", response_model=list[AdminOrderSummary])
def admin_orders(db: Session = Depends(get_db)):
    return admin_order_service.list_orders(db)


@router.get("/orders/recent", response_model=list[AdminOrderSummary])
def recent_orders(limit: int = 5, db: Session = Depends(get_db)):
    """Get the most recent orders for dashboard display."""
    return admin_dashboard_service.get_recent_orders(db, limit)


@router.post("/orders", response_model=AdminOrderSummary, status_code=status.HTTP_201_CREATED)
def create_order(payload: CreateOrderRequest, db: Session = Depends(get_db)):
    """Create a new order on behalf of a customer (admin feature)."""
    return admin_order_service.create_order_for_customer(db, payload)


@router.post("/orders/{order_id}/status", response_model=AdminOrderSummary)
def update_order_status(
    order_id: int,
    payload: dict[str, str],
    db: Session = Depends(get_db),
):
    status_value = payload.get("status")
    if not status_value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Status is required")
    return admin_order_service.update_order_status(db, order_id, status_value)


@router.delete("/orders/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_order(order_id: int, db: Session = Depends(get_db)):
    """Delete an order and restore product stock."""
    admin_order_service.delete_order(db, order_id)


@router.get("/customers/{customer_id}/vouchers", response_model=list[VoucherResponse])
def get_vouchers_for_customer(customer_id: int, db: Session = Depends(get_db)):
    """Get vouchers available to a specific customer based on customer_voucher table."""
    return admin_voucher_service.list_vouchers_for_customer(db, customer_id)


@router.get("/vouchers", response_model=list[VoucherResponse])
def list_vouchers(db: Session = Depends(get_db)):
    return admin_voucher_service.list_vouchers(db)


@router.post("/vouchers", response_model=VoucherResponse, status_code=status.HTTP_201_CREATED)
def create_voucher(payload: VoucherCreateRequest, db: Session = Depends(get_db)):
    return admin_voucher_service.create_voucher(db, payload)


@router.put("/vouchers/{voucher_id}", response_model=VoucherResponse)
def update_voucher(
    voucher_id: int,
    payload: VoucherUpdateRequest,
    db: Session = Depends(get_db),
):
    return admin_voucher_service.update_voucher(db, voucher_id, payload)


@router.delete("/vouchers/{voucher_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_voucher(voucher_id: int, force: bool = False, db: Session = Depends(get_db)):
    admin_voucher_service.delete_voucher(db, voucher_id, force=force)
    return None


# Voucher-Customer Assignment endpoints
@router.get("/vouchers/{voucher_id}/customers")
def get_voucher_assignments(voucher_id: int, db: Session = Depends(get_db)):
    """Get all customers assigned to a voucher."""
    return admin_voucher_service.get_voucher_assignments(db, voucher_id)


@router.post("/vouchers/{voucher_id}/customers/{customer_id}")
def assign_voucher_to_customer(
    voucher_id: int,
    customer_id: int,
    quantity: int = 1,
    db: Session = Depends(get_db),
):
    """Assign a voucher to a customer."""
    return admin_voucher_service.assign_voucher_to_customer(db, voucher_id, customer_id, quantity)


@router.delete("/vouchers/{voucher_id}/customers/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
def unassign_voucher_from_customer(voucher_id: int, customer_id: int, db: Session = Depends(get_db)):
    """Remove a voucher assignment from a customer."""
    admin_voucher_service.unassign_voucher_from_customer(db, voucher_id, customer_id)
    return None


@router.get("/staff", response_model=list[StaffResponse])
def list_staff(db: Session = Depends(get_db)):
    return admin_staff_service.list_staff(db)


@router.post("/staff", response_model=StaffResponse, status_code=status.HTTP_201_CREATED)
def create_staff(payload: StaffCreateRequest, db: Session = Depends(get_db)):
    return admin_staff_service.create_staff(db, payload)


@router.put("/staff/{staff_id}", response_model=StaffResponse)
def update_staff(
    staff_id: str,
    payload: StaffUpdateRequest,
    db: Session = Depends(get_db),
):
    return admin_staff_service.update_staff(db, staff_id, payload)


@router.delete("/staff/{staff_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_staff_member(staff_id: str, force: bool = False, db: Session = Depends(get_db)):
    admin_staff_service.delete_staff(db, staff_id, force=force)
    return None


@router.get("/reviews", response_model=list[ReviewModerationResponse])
def list_reviews(db: Session = Depends(get_db)):
    return admin_review_service.list_reviews(db)


@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(review_id: int, db: Session = Depends(get_db)):
    admin_review_service.delete_review(db, review_id)
    return None


@router.get("/customers", response_model=list[AdminCustomerResponse])
def list_customers(db: Session = Depends(get_db)):
    return admin_customer_service.list_customers(db)


@router.delete("/customers/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    admin_customer_service.delete_customer(db, customer_id)
    return None


@router.get("/dashboard/summary", response_model=AdminDashboardOverview)
def dashboard_overview(db: Session = Depends(get_db)):
    return admin_dashboard_service.get_dashboard_overview(db)


# =============================================================================
# MANAGER REPORTS - Uses stored procedures for complex analytics
# =============================================================================

@router.get("/reports/sales-summary")
def get_sales_summary_report(
    start_date: date = Query(..., description="Start date for the report"),
    end_date: date = Query(..., description="End date for the report"),
    min_revenue: float = Query(0, description="Minimum gross revenue filter"),
    db: Session = Depends(get_db),
):
    """
    Get sales summary by product within a date range.
    Uses stored procedure: sp_manager_sales_summary
    
    Returns gross revenue and net revenue (after voucher) per product.
    """
    if start_date > end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start date cannot be after end date"
        )
    return admin_dashboard_service.get_sales_summary(db, start_date, end_date, min_revenue)


@router.get("/reports/customer-segmentation")
def get_customer_segmentation_report(
    start_date: date = Query(..., description="Start date for the report"),
    end_date: date = Query(..., description="End date for the report"),
    min_total: float = Query(0, description="Minimum total spent filter"),
    min_orders: int = Query(1, description="Minimum number of orders filter"),
    db: Session = Depends(get_db),
):
    """
    Get customer segmentation (Gold/Silver/Bronze) based on spending.
    Uses stored procedure: sp_manager_customer_segmentation
    
    Segments:
    - Gold: >= 1,000,000 VND
    - Silver: >= 200,000 VND
    - Bronze: < 200,000 VND
    """
    if start_date > end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start date cannot be after end date"
        )
    return admin_customer_service.get_customer_segmentation(
        db, start_date, end_date, min_total, min_orders
    )


@router.get("/reports/young-customers")
def get_young_customers_report(
    max_age: int = Query(..., description="Maximum age of customers to include", ge=1),
    db: Session = Depends(get_db),
):
    """
    Get customers younger than specified age.
    Uses stored procedure: sp_get_young_customers
    """
    return admin_customer_service.get_young_customers(db, max_age)
