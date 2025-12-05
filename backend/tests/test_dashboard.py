from datetime import date, timedelta

import pytest


def test_dashboard_summary(client):
    resp = client.get("/admin/dashboard/summary")
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert "kpis" in data
    assert "monthly_revenue" in data
    assert "top_sellers" in data
    assert "inventory" in data


@pytest.mark.parametrize(
    "delta_days",
    [7, 30],
)
def test_dashboard_sales_summary_report(client, delta_days):
    end = date.today()
    start = end - timedelta(days=delta_days)
    resp = client.get(
        "/admin/reports/sales-summary",
        params={"start_date": start.isoformat(), "end_date": end.isoformat(), "min_revenue": 0},
    )
    assert resp.status_code in (200, 404), resp.text
