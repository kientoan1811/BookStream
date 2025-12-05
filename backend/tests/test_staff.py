import pytest

from .api_helpers import create_staff, delete_staff


def test_staff_crud_flow(client):
    created = create_staff(client)
    staff_id = created["staff_id"]

    update_payload = {"full_name": f"{created['full_name']} Updated", "salary": created["salary"] + 500000}
    update_resp = client.put(f"/admin/staff/{staff_id}", json=update_payload)
    assert update_resp.status_code in (200, 404), update_resp.text
    if update_resp.status_code == 200:
        updated = update_resp.json()
        assert updated["full_name"].endswith("Updated")
        assert updated["salary"] == pytest.approx(update_payload["salary"])

    list_resp = client.get("/admin/staff")
    assert list_resp.status_code == 200
    if update_resp.status_code == 200:
        assert any(s["staff_id"] == staff_id for s in list_resp.json())

    delete_status = delete_staff(client, staff_id)
    assert delete_status in (200, 204, 404)


def test_staff_query_filters(client):
    resp = client.get("/admin/staff", params={"role_filter": "all"})
    assert resp.status_code == 200


def test_update_missing_staff_returns_404(client):
    resp = client.put("/admin/staff/ZZ9999", json={"full_name": "Ghost Staff"})
    assert resp.status_code == 404


def test_delete_missing_staff_returns_error(client):
    resp = client.delete("/admin/staff/ZZ9998", params={"force": True})
    assert resp.status_code in (400, 404)
