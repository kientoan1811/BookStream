from __future__ import annotations

import hashlib
import hmac
from datetime import datetime, timedelta, timezone
from typing import Optional
from urllib.parse import quote_plus
from uuid import uuid4
import unicodedata
import re

from ..core.config import settings


class VnPayConfigurationError(RuntimeError):
    """Raised when VNPay credentials are missing."""


def _ensure_configured() -> None:
    if not settings.vnpay_tmn_code or not settings.vnpay_hash_secret or not settings.vnpay_payment_url:
        raise VnPayConfigurationError("VNPay gateway is not fully configured")


def _amount_to_vnpay(amount: float) -> int:
    return int(round(amount * 100))


def _build_sorted_pairs(params: dict[str, str]) -> list[tuple[str, str]]:
    return sorted((k, str(v)) for k, v in params.items() if v is not None)


def _build_query(sorted_pairs: list[tuple[str, str]]) -> str:
    return "&".join(f"{k}={quote_plus(v)}" for k, v in sorted_pairs)


def generate_reference(prefix: str = "WEB") -> str:
    return f"{prefix}-{uuid4().hex[:10].upper()}"


def _sanitize_order_info(order_desc: str) -> str:
    normalized = unicodedata.normalize("NFD", order_desc or "")
    without_accents = "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")
    # Allow alphanumeric plus a limited punctuation set, collapse everything else to space.
    cleaned = re.sub(r"[^0-9A-Za-z :._-]", " ", without_accents)
    collapsed = re.sub(r"\s+", " ", cleaned).strip()
    return collapsed[:255] or "BookStream order"


def generate_payment_url(
    amount: float,
    txn_ref: str,
    order_desc: str,
    ip_address: str,
    bank_code: Optional[str] = None,
    locale: Optional[str] = None,
) -> str:
    _ensure_configured()
    if amount <= 0:
        raise ValueError("Amount must be greater than zero")

    locale_value = (locale or "vn").lower()
    if locale_value not in ("vn", "en"):
        locale_value = "vn"

    vn_timezone = timezone(timedelta(hours=7))
    now = datetime.now(vn_timezone)
    expire_time = now + timedelta(minutes=15)
    params = {
        "vnp_Version": "2.1.0",
        "vnp_Command": "pay",
        "vnp_TmnCode": settings.vnpay_tmn_code,
        "vnp_Amount": _amount_to_vnpay(amount),
        "vnp_BankCode": bank_code,
        "vnp_CreateDate": now.strftime("%Y%m%d%H%M%S"),
        "vnp_CurrCode": "VND",
        "vnp_ExpireDate": expire_time.strftime("%Y%m%d%H%M%S"),
        "vnp_IpAddr": ip_address or "127.0.0.1",
        "vnp_Locale": locale_value,
        "vnp_OrderInfo": _sanitize_order_info(order_desc),
        "vnp_OrderType": "other",
        "vnp_ReturnUrl": settings.vnpay_return_url,
        "vnp_TxnRef": txn_ref,
    }

    sorted_pairs = _build_sorted_pairs(params)
    query_string = _build_query(sorted_pairs)
    secure_hash = hmac.new(
        settings.vnpay_hash_secret.encode("utf-8"),
        query_string.encode("utf-8"),
        hashlib.sha512,
    ).hexdigest()
    return (
        f"{settings.vnpay_payment_url}?{query_string}"
        f"&vnp_SecureHashType=HMACSHA512&vnp_SecureHash={secure_hash}"
    )


def verify_signature(params: dict[str, str]) -> bool:
    """Validate VNPay callback data against the configured secret."""
    secure_hash = params.get("vnp_SecureHash")
    if not secure_hash:
        return False
    filtered = {
        k: str(v)
        for k, v in params.items()
        if k.startswith("vnp_") and k not in {"vnp_SecureHash", "vnp_SecureHashType"}
    }
    sorted_pairs = sorted(filtered.items())
    hash_data = "&".join(f"{k}={quote_plus(v)}" for k, v in sorted_pairs)
    expected = hmac.new(
        settings.vnpay_hash_secret.encode("utf-8"),
        hash_data.encode("utf-8"),
        hashlib.sha512,
    ).hexdigest()
    return hmac.compare_digest(expected.upper(), secure_hash.upper())
