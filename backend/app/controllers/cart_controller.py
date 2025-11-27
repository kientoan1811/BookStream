from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .deps import get_current_customer, get_db
from ..models.context import CustomerContext
from ..views.cart import CartSummary, CheckoutRequest, OrderSummary
from ..views.payment import VnPayConfirmResponse, VnPayInitRequest, VnPayInitResponse
from ..services import cart_service, vnpay_service


class CartItemRequest(BaseModel):
    product_id: int
    quantity: int = 1


router = APIRouter(prefix="/cart", tags=["cart"])


@router.get("", response_model=CartSummary)
def get_cart(
    voucher_id: int | None = None,
    shipping_method: str | None = None,
    db: Session = Depends(get_db),
    customer: CustomerContext = Depends(get_current_customer),
):
    return cart_service.get_cart(db, customer, voucher_id, shipping_method)


@router.post("/items", response_model=CartSummary)
def add_item(payload: CartItemRequest, db: Session = Depends(get_db), customer: CustomerContext = Depends(get_current_customer)):
    return cart_service.add_item(db, customer, payload.product_id, payload.quantity)


@router.patch("/items/{product_id}", response_model=CartSummary)
def update_item(
    product_id: int,
    payload: CartItemRequest,
    db: Session = Depends(get_db),
    customer: CustomerContext = Depends(get_current_customer),
):
    return cart_service.update_item(db, customer, product_id, payload.quantity)


@router.delete("/items/{product_id}", response_model=CartSummary)
def remove_item(product_id: int, db: Session = Depends(get_db), customer: CustomerContext = Depends(get_current_customer)):
    return cart_service.remove_item(db, customer, product_id)


@router.post("/checkout", response_model=OrderSummary)
def checkout(payload: CheckoutRequest, db: Session = Depends(get_db), customer: CustomerContext = Depends(get_current_customer)):
    return cart_service.checkout(db, customer, payload)


@router.get("/vouchers")
def list_customer_vouchers(db: Session = Depends(get_db), customer: CustomerContext = Depends(get_current_customer)):
    return cart_service.list_customer_vouchers(db, customer.customer_id)

@router.post("/vnpay/url", response_model=VnPayInitResponse)
def create_vnpay_url(
    payload: VnPayInitRequest,
    request: Request,
    db: Session = Depends(get_db),
    customer: CustomerContext = Depends(get_current_customer),
) -> VnPayInitResponse:
    cart = cart_service.get_cart(db, customer, payload.voucher_id, payload.shipping_method)
    if not cart.items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cart is empty")

    client_ip = request.client.host if request.client else "127.0.0.1"
    txn_ref = payload.transaction_reference or vnpay_service.generate_reference()
    order_desc = payload.order_info or f"BookStream order {txn_ref}"
    try:
        payment_url = vnpay_service.generate_payment_url(
            amount=cart.total,
            txn_ref=txn_ref,
            order_desc=order_desc,
            ip_address=client_ip,
            bank_code=payload.bank_code,
            locale=payload.locale,
        )
    except vnpay_service.VnPayConfigurationError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    return VnPayInitResponse(payment_url=payment_url, transaction_reference=txn_ref, amount=cart.total)

@router.post("/orders/{order_id}/vnpay/url", response_model=VnPayInitResponse)
def create_order_vnpay_url(
    order_id: int,
    payload: VnPayInitRequest,
    request: Request,
    db: Session = Depends(get_db),
    customer: CustomerContext = Depends(get_current_customer),
) -> VnPayInitResponse:
    prepared = cart_service.prepare_payment_for_order(db, customer, order_id, payload.transaction_reference)
    client_ip = request.client.host if request.client else "127.0.0.1"
    order_desc = payload.order_info or f"Payment for order {order_id}"
    try:
        payment_url = vnpay_service.generate_payment_url(
            amount=prepared["amount"],
            txn_ref=prepared["transaction_reference"],
            order_desc=order_desc,
            ip_address=client_ip,
            bank_code=payload.bank_code,
            locale=payload.locale,
        )
    except vnpay_service.VnPayConfigurationError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    return VnPayInitResponse(
        payment_url=payment_url,
        transaction_reference=prepared["transaction_reference"],
        amount=prepared["amount"],
    )


@router.post("/vnpay/confirm", response_model=VnPayConfirmResponse)
def confirm_vnpay_payment(
    payload: dict[str, str],
    db: Session = Depends(get_db),
    customer: CustomerContext = Depends(get_current_customer),
) -> VnPayConfirmResponse:
    params = {key: str(value) for key, value in payload.items()}
    if not vnpay_service.verify_signature(params):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid VNPay signature")
    payment = cart_service.mark_vnpay_payment_status(db, params)
    if payment["customer_id"] != customer.customer_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Payment does not belong to this customer")
    message = "Payment confirmed" if payment["status"] == "Completed" else "Payment failed"
    return VnPayConfirmResponse(order_id=payment["order_id"], payment_status=payment["status"], message=message)


@router.get("/orders/{order_id}", response_model=OrderSummary)
def order_detail(order_id: int, db: Session = Depends(get_db), customer: CustomerContext = Depends(get_current_customer)):
    return cart_service.get_order(db, order_id, customer.customer_id)
