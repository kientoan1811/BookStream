import pytest

from .api_helpers import (
    build_non_book_payload,
    create_manufacturer,
    delete_manufacturer,
    delete_product,
    random_text,
)


def test_non_book_full_crud_flow(client):
    manufacturer = create_manufacturer(client)
    payload = build_non_book_payload(
        tax_id_number=manufacturer["tax_id_number"], name=random_text("NonBook")
    )

    create_resp = client.post("/admin/products", json=payload)
    assert create_resp.status_code == 200, create_resp.text
    product_id = create_resp.json()["product_id"]

    detail_resp = client.get(f"/non-books/{product_id}")
    assert detail_resp.status_code == 200, detail_resp.text
    detail = detail_resp.json()
    assert detail["product_id"] == product_id
    assert detail["product_type"] == "non_book"

    updated_payload = {**payload, "name": payload["name"] + " Revive", "stock_quantity": payload["stock_quantity"] + 5}
    update_resp = client.put(f"/admin/products/{product_id}", json=updated_payload)
    assert update_resp.status_code == 200, update_resp.text
    assert update_resp.json()["stock_quantity"] == updated_payload["stock_quantity"]

    delete_status, delete_body = delete_product(client, product_id, force=False)
    assert delete_status in (200, 204, 400), delete_body
    delete_manufacturer(client, manufacturer["tax_id_number"])


@pytest.mark.parametrize(
    "override,expected_status",
    [
        ({"tax_id_number": "0000000000"}, 400),
        ({"non_book_brand": ""}, 400),
        ({"non_book_material": ""}, 400),
    ],
)
def test_non_book_creation_negative_cases(client, override, expected_status):
    manufacturer = create_manufacturer(client)
    payload = build_non_book_payload(tax_id_number=manufacturer["tax_id_number"], name=random_text("NonBook"))
    payload.update(override)

    resp = client.post("/admin/products", json=payload)
    assert resp.status_code == expected_status

    delete_manufacturer(client, manufacturer["tax_id_number"])


def test_non_book_missing_required_fields(client):
    resp = client.post("/admin/products", json={"product_type": "non_book"})
    assert resp.status_code in (400, 422)


def test_non_book_detail_not_found(client):
    resp = client.get("/non-books/999999")
    assert resp.status_code == 404


def test_delete_missing_non_book_returns_error(client):
    status, body = delete_product(client, 999998, force=False)
    assert status in (400, 404), body
