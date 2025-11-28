from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .deps import get_current_staff, get_db
from ..models.context import StaffContext
from ..views.admin import AdminOrderSummary, AdminProduct, UpsertProductRequest
from ..views.admin_dashboard import AdminDashboardOverview
from ..views.voucher import VoucherCreateRequest, VoucherResponse, VoucherUpdateRequest
from ..views.staff import StaffCreateRequest, StaffResponse, StaffUpdateRequest
from ..views.review import ReviewModerationResponse
from ..views.customer_admin import AdminCustomerResponse
from ..services import admin_service

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/products", response_model=list[AdminProduct])
def admin_products(db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    return admin_service.list_products(db)


@router.post("/products", response_model=AdminProduct)
def create_product(
    payload: UpsertProductRequest,
    db: Session = Depends(get_db),
    staff: StaffContext = Depends(get_current_staff),
):
    return admin_service.create_product(db, payload)


@router.put("/products/{product_id}", response_model=AdminProduct)
def update_product(
    product_id: int,
    payload: UpsertProductRequest,
    db: Session = Depends(get_db),
    staff: StaffContext = Depends(get_current_staff),
):
    return admin_service.update_product(db, product_id, payload)


@router.delete("/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    admin_service.delete_product(db, product_id)
    return {"status": "deleted"}


@router.get("/orders", response_model=list[AdminOrderSummary])
def admin_orders(db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    return admin_service.list_orders(db)


@router.post("/orders/{order_id}/status", response_model=AdminOrderSummary)
def update_order_status(
    order_id: int,
    payload: dict[str, str],
    db: Session = Depends(get_db),
    staff: StaffContext = Depends(get_current_staff),
):
    status_value = payload.get("status")
    if not status_value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Status is required")
    return admin_service.update_order_status(db, order_id, status_value)


@router.get("/vouchers", response_model=list[VoucherResponse])
def list_vouchers(db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    return admin_service.list_vouchers(db)


@router.post("/vouchers", response_model=VoucherResponse, status_code=status.HTTP_201_CREATED)
def create_voucher(payload: VoucherCreateRequest, db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    return admin_service.create_voucher(db, payload)


@router.put("/vouchers/{voucher_id}", response_model=VoucherResponse)
def update_voucher(
    voucher_id: int,
    payload: VoucherUpdateRequest,
    db: Session = Depends(get_db),
    staff: StaffContext = Depends(get_current_staff),
):
    return admin_service.update_voucher(db, voucher_id, payload)


@router.delete("/vouchers/{voucher_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_voucher(voucher_id: int, db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    admin_service.delete_voucher(db, voucher_id)
    return None


@router.get("/staff", response_model=list[StaffResponse])
def list_staff(db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    return admin_service.list_staff(db)


@router.post("/staff", response_model=StaffResponse, status_code=status.HTTP_201_CREATED)
def create_staff(payload: StaffCreateRequest, db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    return admin_service.create_staff(db, payload)


@router.put("/staff/{staff_id}", response_model=StaffResponse)
def update_staff(
    staff_id: str,
    payload: StaffUpdateRequest,
    db: Session = Depends(get_db),
    staff: StaffContext = Depends(get_current_staff),
):
    return admin_service.update_staff(db, staff_id, payload)


@router.delete("/staff/{staff_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_staff_member(staff_id: str, db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    admin_service.delete_staff(db, staff_id)
    return None


@router.get("/reviews", response_model=list[ReviewModerationResponse])
def list_reviews(db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    return admin_service.list_reviews(db)


@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(review_id: int, db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    admin_service.delete_review(db, review_id)
    return None


@router.get("/customers", response_model=list[AdminCustomerResponse])
def list_customers(db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    return admin_service.list_customers(db)


@router.delete("/customers/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_customer(customer_id: int, db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    admin_service.delete_customer(db, customer_id)
    return None


@router.get("/dashboard/summary", response_model=AdminDashboardOverview)
def dashboard_overview(db: Session = Depends(get_db), staff: StaffContext = Depends(get_current_staff)):
    return admin_service.get_dashboard_overview(db)
