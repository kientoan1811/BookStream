import pytest

from .api_helpers import create_manufacturer, delete_manufacturer


def test_create_update_delete_manufacturer(client):
    created = create_manufacturer(client)
    tax_id = created["tax_id_number"]

    update_payload = {"company_name": f"{created['company_name']} Co", "phone_no": "0988123456"}
    update_resp = client.put(f"/manufacturers/{tax_id}", json=update_payload)
    assert update_resp.status_code == 200, update_resp.text
    updated = update_resp.json()
    assert updated["company_name"].endswith(" Co")
    assert updated["phone_no"] == "0988123456"

    delete_status = delete_manufacturer(client, tax_id)
    assert delete_status == 200


def test_update_missing_manufacturer_returns_404(client):
    resp = client.put("/manufacturers/doesnotexist", json={"company_name": "Ghost Co"})
    assert resp.status_code in (400, 404)


def test_list_manufacturers(client):
    resp = client.get("/manufacturers")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


def test_delete_missing_manufacturer(client):
    resp = client.delete("/manufacturers/doesnotexist")
    assert resp.status_code in (200, 400, 404)
