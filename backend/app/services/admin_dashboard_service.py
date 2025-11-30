"""Dashboard overview service - provides KPIs and analytics for admin dashboard."""
from __future__ import annotations

from datetime import date
from typing import List, Optional

from sqlalchemy.orm import Session

from ..db.sql_utils import fetch_one, fetch_all
from ..views.admin_dashboard import (
    AdminDashboardOverview,
    AdminKpiSummary,
    MonthlyRevenuePoint,
    TopSeller,
    InventoryBuckets,
)


# =============================================================================
# KPI FUNCTIONS - Individual metrics
# =============================================================================

def get_total_revenue(db: Session) -> float:
    """Get total revenue from completed orders (with voucher discounts applied)."""
    row = fetch_one(
        db,
        """
        SELECT COALESCE(SUM(func_calculate_order_total(co.order_id)), 0) AS revenue
        FROM customer_order co
        JOIN payment p ON p.order_id = co.order_id
        WHERE p.status = 'Completed'
        """,
    )
    return float(row["revenue"] or 0)


def get_total_orders(db: Session) -> int:
    """Get total number of orders."""
    row = fetch_one(db, "SELECT COUNT(*) AS cnt FROM customer_order")
    return row["cnt"]


def get_total_products(db: Session) -> int:
    """Get total number of products."""
    row = fetch_one(db, "SELECT COUNT(*) AS cnt FROM product")
    return row["cnt"]


def get_total_customers(db: Session) -> int:
    """Get total number of unique customers."""
    row = fetch_one(db, "SELECT COUNT(*) AS cnt FROM customer")
    return row["cnt"]


def get_kpi_summary(db: Session) -> AdminKpiSummary:
    """Get all KPIs as a summary object."""
    return AdminKpiSummary(
        revenue=get_total_revenue(db),
        total_orders=get_total_orders(db),
        total_books=get_total_products(db),
        unique_customers=get_total_customers(db),
    )


# =============================================================================
# CHART DATA FUNCTIONS
# =============================================================================

def get_monthly_revenue(db: Session) -> List[MonthlyRevenuePoint]:
    """Get monthly revenue data for charts."""
    rows = fetch_all(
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
    return [
        MonthlyRevenuePoint(month=row["month"], revenue=float(row["revenue"] or 0))
        for row in rows
    ]


def get_top_sellers(db: Session, limit: int = 5) -> List[TopSeller]:
    """
    Get top selling products.
    Uses stored procedure: sp_get_top_n_best_selling_products
    """
    rows = fetch_all(db, "CALL sp_get_top_n_best_selling_products(:limit)", {"limit": limit})
    return [
        TopSeller(
            product_id=row["product_id"],
            name=row["name"],
            quantity=int(row["quantity"] or 0),
        )
        for row in rows
    ]


# =============================================================================
# INVENTORY FUNCTIONS
# =============================================================================

def get_inventory_count_by_status(db: Session, min_stock: int, max_stock: int = None) -> int:
    """Get count of products within a stock range."""
    if max_stock is None:
        # No upper limit
        row = fetch_one(
            db,
            "SELECT COUNT(*) AS cnt FROM product WHERE stock_quantity >= :min_stock",
            {"min_stock": min_stock},
        )
    else:
        row = fetch_one(
            db,
            "SELECT COUNT(*) AS cnt FROM product WHERE stock_quantity >= :min_stock AND stock_quantity < :max_stock",
            {"min_stock": min_stock, "max_stock": max_stock},
        )
    return row["cnt"]


def get_inventory_buckets(db: Session) -> InventoryBuckets:
    """Get inventory status buckets (green/yellow/red)."""
    green = get_inventory_count_by_status(db, min_stock=20)  # >= 20
    yellow = get_inventory_count_by_status(db, min_stock=10, max_stock=20)  # 10-19
    red = get_inventory_count_by_status(db, min_stock=0, max_stock=10)  # 0-9
    
    return InventoryBuckets(green=green, yellow=yellow, red=red)


# =============================================================================
# MAIN DASHBOARD FUNCTION
# =============================================================================

def get_dashboard_overview(db: Session) -> AdminDashboardOverview:
    """Get complete dashboard overview with all data."""
    return AdminDashboardOverview(
        kpis=get_kpi_summary(db),
        monthly_revenue=get_monthly_revenue(db),
        top_sellers=get_top_sellers(db),
        inventory=get_inventory_buckets(db),
    )


# =============================================================================
# STORED PROCEDURE INTEGRATIONS
# =============================================================================

def get_sales_summary(
    db: Session,
    start_date: date,
    end_date: date,
    min_revenue: float = 0
) -> List[dict]:
    """
    Get sales summary by product within a date range.
    Uses stored procedure: sp_manager_sales_summary
    """
    rows = fetch_all(
        db,
        "CALL sp_manager_sales_summary(:start_date, :end_date, :min_revenue)",
        {
            "start_date": start_date,
            "end_date": end_date,
            "min_revenue": min_revenue,
        },
    )
    return [
        {
            "productId": row["product_id"],
            "productName": row["product_name"],
            "totalOrders": row["total_orders"],
            "totalQuantity": int(row["total_quantity"] or 0),
            "grossRevenue": float(row["gross_revenue"] or 0),
        }
        for row in rows
    ]
