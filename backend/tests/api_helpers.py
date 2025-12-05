from __future__ import annotations

from datetime import date, timedelta
from typing import Dict, List, Tuple
from uuid import uuid4

import httpx


def random_text(prefix: str) -> str:
    return f"{prefix}-{uuid4().hex[:8]}"


def today_plus(days: int) -> str:
    return (date.today() + timedelta(days=days)).isoformat()


def create_author(client: httpx.Client, *, full_name: str | None = None) -> Dict:
    payload = {
        "full_name": full_name or random_text("Author"),
        "biography": "Test author bio",
        "genre": "Test genre",
    }
    resp = client.post("/authors", json=payload)
    assert resp.status_code == 200, resp.text
    return resp.json()


def create_publisher(client: httpx.Client, *, name: str | None = None) -> Dict:
    payload = {
        "name": name or random_text("Publisher"),
        "address": "123 Test Street",
        "website": "https://example.com",
        "specialization": "Tech",
    }
    resp = client.post("/publishers", json=payload)
    assert resp.status_code == 200, resp.text
    return resp.json()


def create_manufacturer(client: httpx.Client, *, tax_id: str | None = None) -> Dict:
    payload = {
        "tax_id_number": tax_id or str(int(uuid4().int % 10**10)).zfill(10),
        "company_name": random_text("Manufacturer"),
        "address": "KCN Bo Trai Song Da",
        "website": "https://manufacturer.example.com",
        "phone_no": "0900123456",
    }
    resp = client.post("/manufacturers", json=payload)
    assert resp.status_code == 200, resp.text
    return resp.json()


def build_book_payload(
    *,
    author_ids: List[int],
    publisher_id: int,
    tax_id_number: str,
    name: str | None = None,
    price: float = 500_000,
    stock_quantity: int = 100,
    publication_date: str | None = None,
) -> Dict:
    return {
        "name": name or "Database System HK251",
        "description": "HK251 sample book",
        "price": price,
        "stock_quantity": stock_quantity,
        "product_type": "book",
        "tax_id_number": tax_id_number,
        "publisher_id": publisher_id,
        "isbn": random_text("ISBN"),
        "publication_date": publication_date or today_plus(-365),
        "edition": "Fifth Edition",
        "author_ids": author_ids,
        "categories": ["Cong nghe", "Data", "Khoa hoc"],
        "is_hardcopy": True,
        "hardcopy_binding": "Paperback",
        "hardcopy_size": "A5",
        "hardcopy_print_edition": "Fifth Edition",
        "has_softcopy": True,
        "softcopy_license_key": random_text("SC"),
        "softcopy_file_format": "PDF",
    }


def build_non_book_payload(
    *,
    tax_id_number: str,
    name: str | None = None,
    price: float = 2_000_000,
    stock_quantity: int = 10,
) -> Dict:
    return {
        "name": name or "Gundam Model",
        "description": "Newest model kit release",
        "price": price,
        "stock_quantity": stock_quantity,
        "product_type": "non_book",
        "tax_id_number": tax_id_number,
        "non_book_type": "Plastic Model",
        "non_book_material": "Plastic, Metal",
        "non_book_brand": "Bandai",
        "categories": ["Nghe thuat", "Phu kien"],
        "is_hardcopy": False,
        "has_softcopy": False,
    }


def delete_product(client: httpx.Client, product_id: int, *, force: bool = True) -> Tuple[int, str]:
    resp = client.delete(f"/admin/products/{product_id}", params={"force": force})
    return resp.status_code, resp.text


def delete_author(client: httpx.Client, author_id: int) -> int:
    resp = client.delete(f"/authors/{author_id}")
    return resp.status_code


def delete_publisher(client: httpx.Client, publisher_id: int) -> int:
    resp = client.delete(f"/publishers/{publisher_id}")
    return resp.status_code


def delete_manufacturer(client: httpx.Client, tax_id_number: str) -> int:
    resp = client.delete(f"/manufacturers/{tax_id_number}")
    return resp.status_code


def create_voucher(client: httpx.Client, *, code: str | None = None) -> Dict:
    payload = {
        "code": code or random_text("VC"),
        "expiration_date": today_plus(30),
        "discount_percentage": 10.0,
        "date_issued": today_plus(0),
    }
    resp = client.post("/admin/vouchers", json=payload)
    assert resp.status_code in (200, 201), resp.text
    return resp.json()


def delete_voucher(client: httpx.Client, voucher_id: int, *, force: bool = True) -> int:
    resp = client.delete(f"/admin/vouchers/{voucher_id}", params={"force": force})
    return resp.status_code


def create_staff(client: httpx.Client, *, staff_id: str | None = None) -> Dict:
    suffix = uuid4().hex[:4]
    payload = {
        "staff_id": staff_id or f"ST{suffix}",
        "full_name": f"Staff {suffix}",
        "username": f"user_{suffix}",
        "email": f"{suffix}@example.com",
        "password": "P@ssw0rd!",
        "role": "Admin",
        "salary": 10000000,
    }
    resp = client.post("/admin/staff", json=payload)
    assert resp.status_code in (200, 201), resp.text
    return resp.json()


def delete_staff(client: httpx.Client, staff_id: str) -> int:
    resp = client.delete(f"/admin/staff/{staff_id}", params={"force": True})
    return resp.status_code
