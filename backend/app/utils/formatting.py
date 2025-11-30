"""Formatting utilities for currency, dates, and display values."""
from __future__ import annotations

from datetime import datetime


def format_currency_vnd(value: float) -> str:
    """Format a number as Vietnamese Dong currency.
    
    Args:
        value: The numeric value to format
        
    Returns:
        Formatted string like "1.234.567 ₫"
    """
    return f"{value:,.0f} ₫".replace(",", ".")


def format_date_vn(value: datetime) -> str:
    """Format a date in Vietnamese locale style.
    
    Args:
        value: The datetime to format
        
    Returns:
        Formatted string like "15 tháng 11, 2025"
    """
    if not value:
        return ""
    months_vn = [
        "", "tháng 1", "tháng 2", "tháng 3", "tháng 4", "tháng 5", "tháng 6",
        "tháng 7", "tháng 8", "tháng 9", "tháng 10", "tháng 11", "tháng 12"
    ]
    return f"{value.day} {months_vn[value.month]}, {value.year}"


def format_rating(value: float) -> str:
    """Format a rating to one decimal place.
    
    Args:
        value: The rating value
        
    Returns:
        Formatted string like "4.5"
    """
    return f"{value:.1f}"


def format_percentage(value: float) -> str:
    """Format a percentage value.
    
    Args:
        value: The percentage value (0-100)
        
    Returns:
        Formatted string like "15.5%"
    """
    return f"{value:.1f}%"


def format_quantity(value: int) -> str:
    """Format a quantity with thousand separators.
    
    Args:
        value: The quantity value
        
    Returns:
        Formatted string like "1.234"
    """
    return f"{value:,}".replace(",", ".")
