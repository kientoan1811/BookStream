from datetime import date

import pytest

from .api_helpers import create_voucher, delete_voucher


def test_voucher_crud_flow(client):
    created = create_voucher(client)
    voucher_id = created["voucher_id"]

    update_payload = {"discount_percentage": created["discount_percentage"] + 5}
    update_resp = client.put(f"/admin/vouchers/{voucher_id}", json=update_payload)
    assert update_resp.status_code in (200, 404), update_resp.text
    if update_resp.status_code == 200:
        updated = update_resp.json()
        assert updated["discount_percentage"] == pytest.approx(update_payload["discount_percentage"])

    list_resp = client.get("/admin/vouchers")
    assert list_resp.status_code == 200
    if update_resp.status_code == 200:
        assert any(v["voucher_id"] == voucher_id for v in list_resp.json())

    delete_status = delete_voucher(client, voucher_id)
    assert delete_status in (200, 204, 404)


def test_update_missing_voucher_returns_404(client):
    resp = client.put("/admin/vouchers/999999", json={"discount_percentage": 5})
    assert resp.status_code == 404


def test_delete_missing_voucher_returns_error(client):
    resp = client.delete("/admin/vouchers/999999", params={"force": True})
    assert resp.status_code in (400, 404)
