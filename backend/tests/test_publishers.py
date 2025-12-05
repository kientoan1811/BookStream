import pytest

from .api_helpers import create_publisher, delete_publisher


def test_create_update_delete_publisher(client, unique_suffix):
    created = create_publisher(client, name=f"NXB Lao Dong {unique_suffix}")
    publisher_id = created["publisher_id"]

    update_payload = {"address": "456 New Addr", "specialization": "Data"}
    update_resp = client.put(f"/publishers/{publisher_id}", json=update_payload)
    assert update_resp.status_code == 200, update_resp.text
    updated = update_resp.json()
    assert updated["address"] == "456 New Addr"
    assert updated["specialization"] == "Data"

    delete_status = delete_publisher(client, publisher_id)
    assert delete_status == 200
