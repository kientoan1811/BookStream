import pytest

from .api_helpers import (
    build_book_payload,
    create_author,
    create_manufacturer,
    create_publisher,
    delete_author,
    delete_manufacturer,
    delete_product,
    delete_publisher,
    random_text,
    today_plus,
)


def _bootstrap_book_dependencies(client):
    author = create_author(client)
    publisher = create_publisher(client)
    manufacturer = create_manufacturer(client)
    return author, publisher, manufacturer


def test_book_full_crud_flow(client):
    author, publisher, manufacturer = _bootstrap_book_dependencies(client)
    payload = build_book_payload(
        author_ids=[author["author_id"]],
        publisher_id=publisher["publisher_id"],
        tax_id_number=manufacturer["tax_id_number"],
        name=random_text("Book"),
    )

    create_resp = client.post("/admin/products", json=payload)
    assert create_resp.status_code == 200, create_resp.text
    created = create_resp.json()
    product_id = created["product_id"]

    detail_resp = client.get(f"/books/{product_id}")
    assert detail_resp.status_code == 200, detail_resp.text
    detail = detail_resp.json()
    assert detail["name"] == payload["name"]
    assert detail["product_id"] == product_id

    updated_payload = {**payload, "price": payload["price"] + 10_000, "name": payload["name"] + " Updated"}
    update_resp = client.put(f"/admin/products/{product_id}", json=updated_payload)
    assert update_resp.status_code == 200, update_resp.text
    updated = update_resp.json()
    assert updated["price"] == pytest.approx(updated_payload["price"])
    assert updated["name"].endswith("Updated")

    list_resp = client.get("/books", params={"search": payload["name"].split()[0]})
    assert list_resp.status_code == 200
    assert any(item["product_id"] == product_id for item in list_resp.json().get("items", []))

    delete_status, delete_body = delete_product(client, product_id, force=False)
    assert delete_status in (200, 204, 400), delete_body
    delete_author(client, author["author_id"])
    delete_publisher(client, publisher["publisher_id"])
    delete_manufacturer(client, manufacturer["tax_id_number"])


@pytest.mark.parametrize(
    "override,expected_status",
    [
        ({"price": 0}, 400),
        ({"publication_date": today_plus(365)}, 400),
        ({"author_ids": []}, 400),
        ({"is_hardcopy": False, "has_softcopy": False}, 400),
    ],
)
def test_book_creation_negative_cases(client, override, expected_status):
    author, publisher, manufacturer = _bootstrap_book_dependencies(client)
    payload = build_book_payload(
        author_ids=[author["author_id"]],
        publisher_id=publisher["publisher_id"],
        tax_id_number=manufacturer["tax_id_number"],
    )
    payload.update(override)

    resp = client.post("/admin/products", json=payload)
    assert resp.status_code == expected_status

    delete_author(client, author["author_id"])
    delete_publisher(client, publisher["publisher_id"])
    delete_manufacturer(client, manufacturer["tax_id_number"])


def test_book_missing_required_fields(client):
    resp = client.post("/admin/products", json={"product_type": "book"})
    assert resp.status_code in (400, 422)


def test_book_detail_not_found(client):
    resp = client.get("/books/999999")
    assert resp.status_code == 404


def test_delete_missing_product_returns_error(client):
    status, body = delete_product(client, 999999, force=False)
    assert status in (400, 404), body
