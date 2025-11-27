from __future__ import annotations

from datetime import date
from typing import List, Optional

from pydantic import BaseModel

from .base import ORMModel


class CartItem(ORMModel):
    product_id: int
    name: str
    quantity: int
    price: float
    subtotal: float
    authors: List[str]
    categories: List[str]


class CartSummary(BaseModel):
    items: List[CartItem]
    subtotal: float
    shipping: float
    tax: float
    discount: float
    total: float
    voucher_id: Optional[int] = None
    shipping_method: Optional[str] = None


class CheckoutShipping(BaseModel):
    full_name: str
    email: str
    phone: str
    address: str
    city: str
    state: str
    postal_code: str
    country: str
    method: str


class CheckoutPayment(BaseModel):
    method: str
    provider: Optional[str] = None
    transaction_reference: Optional[str] = None
    invoice_id: Optional[str] = None


class CheckoutRequest(BaseModel):
    shipping: CheckoutShipping
    payment: CheckoutPayment
    voucher_id: Optional[int] = None


class OrderItemDetail(ORMModel):
    product_id: int
    name: str
    quantity: int
    price: float
    categories: List[str]


class ShippingDetail(ORMModel):
    shipping_id: int
    address: str
    method: Optional[str]
    status: Optional[str]
    start_delivery_date: Optional[date]
    arrival_date: Optional[date]


class PaymentDetail(ORMModel):
    payment_id: int
    status: Optional[str]
    transaction_reference: Optional[str]
    method: str
    provider: Optional[str]
    paid_at: Optional[str]
    invoice_id: Optional[str]


class OrderSummary(ORMModel):
    order_id: int
    order_status: str
    order_date: date
    customer_name: str
    total: float
    discount: float = 0.0
    voucher_id: Optional[int]
    items: List[OrderItemDetail]
    shipping: Optional[ShippingDetail]
    payment: Optional[PaymentDetail]
    is_successful: bool = False
