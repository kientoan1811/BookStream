from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .deps import get_current_staff, get_db
from ...models.context import StaffContext
from ...views.admin import AdminOrderSummary, AdminProduct, UpsertProductRequest
from ...services import admin_service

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
