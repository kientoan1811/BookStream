from __future__ import annotations

from typing import List

from pydantic import BaseModel


class AdminKpiSummary(BaseModel):
    revenue: float
    total_orders: int
    total_products: int
    total_books: int
    total_non_books: int
    unique_customers: int


class MonthlyRevenuePoint(BaseModel):
    month: str
    revenue: float


class TopSeller(BaseModel):
    product_id: int
    name: str
    quantity: int


class InventoryBuckets(BaseModel):
    green: int
    yellow: int
    red: int


class AdminDashboardOverview(BaseModel):
    kpis: AdminKpiSummary
    monthly_revenue: List[MonthlyRevenuePoint]
    top_sellers: List[TopSeller]
    inventory: InventoryBuckets
