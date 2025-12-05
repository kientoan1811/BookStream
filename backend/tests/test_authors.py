import pytest

from .api_helpers import create_author, delete_author


def test_create_update_delete_author(client, unique_suffix):
    created = create_author(client, full_name=f"Hoang Tue Minh {unique_suffix}")
    author_id = created["author_id"]

    update_payload = {"full_name": f"{created['full_name']} Updated", "biography": "Updated bio"}
    update_resp = client.put(f"/authors/{author_id}", json=update_payload)
    assert update_resp.status_code == 200, update_resp.text
    updated = update_resp.json()
    assert updated["full_name"].endswith("Updated")
    assert updated["biography"] == "Updated bio"

    delete_status = delete_author(client, author_id)
    assert delete_status == 200


def test_update_missing_author_returns_404(client):
    resp = client.put("/authors/999999", json={"full_name": "Ghost Author"})
    assert resp.status_code in (400, 404)


def test_list_authors(client):
    resp = client.get("/authors")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


def test_delete_missing_author(client):
    resp = client.delete("/authors/999999")
    assert resp.status_code in (200, 400, 404)
