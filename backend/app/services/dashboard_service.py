"""Dashboard overview service."""
from __future__ import annotations

from sqlalchemy.orm import Session

from ..db.sql_utils import fetch_one, fetch_all
from ..views.admin_dashboard import (
    AdminDashboardOverview,
    AdminKpiSummary,
    MonthlyRevenuePoint,
    TopSeller,
    InventoryBuckets,
)


def get_dashboard_overview(db: Session) -> AdminDashboardOverview:
    # KPIs - revenue using func_calculate_order_total for accurate totals (with voucher discounts)
    revenue_row = fetch_one(
        db,
        """
        SELECT COALESCE(SUM(func_calculate_order_total(co.order_id)), 0) AS revenue
        FROM customer_order co
        JOIN payment p ON p.order_id = co.order_id
        WHERE p.status = 'Completed'
        """,
    )
    revenue = float(revenue_row["revenue"] or 0)

    total_orders = fetch_one(db, "SELECT COUNT(*) AS cnt FROM customer_order")["cnt"]
    total_books = fetch_one(db, "SELECT COUNT(*) AS cnt FROM product")["cnt"]
    unique_customers = fetch_one(db, "SELECT COUNT(*) AS cnt FROM customer")["cnt"]

    kpis = AdminKpiSummary(
        revenue=revenue,
        total_orders=total_orders,
        total_books=total_books,
        unique_customers=unique_customers,
    )

    # Monthly revenue (all time - using func_calculate_order_total for accuracy)
    monthly_rows = fetch_all(
        db,
        """
        SELECT
            DATE_FORMAT(co.order_date, '%Y-%m') AS month,
            COALESCE(SUM(func_calculate_order_total(co.order_id)), 0) AS revenue
        FROM customer_order co
        JOIN payment p ON p.order_id = co.order_id
        WHERE p.status = 'Completed'
        GROUP BY DATE_FORMAT(co.order_date, '%Y-%m')
        ORDER BY month ASC
        """,
    )
    monthly_revenue = [
        MonthlyRevenuePoint(month=row["month"], revenue=float(row["revenue"] or 0))
        for row in monthly_rows
    ]

    # Top sellers
    top_rows = fetch_all(
        db,
        """
        SELECT
            p.product_id,
            p.name,
            COALESCE(SUM(op.quantity), 0) AS quantity
        FROM order_product op
        JOIN product p ON p.product_id = op.product_id
        JOIN customer_order co ON co.order_id = op.order_id
        WHERE co.order_status = 'Completed'
        GROUP BY p.product_id
        ORDER BY quantity DESC
        LIMIT 5
        """,
    )
    top_sellers = [
        TopSeller(
            product_id=row["product_id"],
            name=row["name"],
            quantity=int(row["quantity"] or 0),
        )
        for row in top_rows
    ]

    # Inventory buckets
    green = fetch_one(
        db,
        "SELECT COUNT(*) AS cnt FROM product WHERE stock_quantity >= 20",
    )["cnt"]
    yellow = fetch_one(
        db,
        "SELECT COUNT(*) AS cnt FROM product WHERE stock_quantity >= 10 AND stock_quantity < 20",
    )["cnt"]
    red = fetch_one(
        db,
        "SELECT COUNT(*) AS cnt FROM product WHERE stock_quantity < 10",
    )["cnt"]

    inventory = InventoryBuckets(green=green, yellow=yellow, red=red)

    return AdminDashboardOverview(
        kpis=kpis,
        monthly_revenue=monthly_revenue,
        top_sellers=top_sellers,
        inventory=inventory,
    )
