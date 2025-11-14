from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ...api.deps import get_current_customer, get_db
from ...models.entities import Customer
from ...schemas.cart import CartSummary, CheckoutRequest, OrderSummary
from ...services import cart_service


class CartItemRequest(BaseModel):
    product_id: int
    quantity: int = 1


router = APIRouter(prefix="/cart", tags=["cart"])


@router.get("", response_model=CartSummary)
def get_cart(db: Session = Depends(get_db), customer: Customer = Depends(get_current_customer)):
    return cart_service.get_cart(db, customer)


@router.post("/items", response_model=CartSummary)
def add_item(payload: CartItemRequest, db: Session = Depends(get_db), customer: Customer = Depends(get_current_customer)):
    return cart_service.add_item(db, customer, payload.product_id, payload.quantity)


@router.patch("/items/{product_id}", response_model=CartSummary)
def update_item(
    product_id: int,
    payload: CartItemRequest,
    db: Session = Depends(get_db),
    customer: Customer = Depends(get_current_customer),
):
    return cart_service.update_item(db, customer, product_id, payload.quantity)


@router.delete("/items/{product_id}", response_model=CartSummary)
def remove_item(product_id: int, db: Session = Depends(get_db), customer: Customer = Depends(get_current_customer)):
    return cart_service.remove_item(db, customer, product_id)


@router.post("/checkout", response_model=OrderSummary)
def checkout(payload: CheckoutRequest, db: Session = Depends(get_db), customer: Customer = Depends(get_current_customer)):
    return cart_service.checkout(db, customer, payload)


@router.get("/orders/{order_id}", response_model=OrderSummary)
def order_detail(order_id: int, db: Session = Depends(get_db), customer: Customer = Depends(get_current_customer)):
    return cart_service.get_order(db, order_id, customer)
