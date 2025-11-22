from __future__ import annotations

from typing import Any, Iterable, Mapping

from sqlalchemy import text
from sqlalchemy.engine import CursorResult
from sqlalchemy.orm import Session


def execute(db: Session, sql: str, params: Mapping[str, Any] | None = None) -> CursorResult:
    """Execute a raw SQL statement."""
    return db.execute(text(sql), params or {})


def fetch_one(db: Session, sql: str, params: Mapping[str, Any] | None = None) -> Mapping[str, Any] | None:
    """Run a SELECT and return the first row as a mapping."""
    result = execute(db, sql, params)
    return result.mappings().first()


def fetch_all(db: Session, sql: str, params: Mapping[str, Any] | None = None) -> Iterable[Mapping[str, Any]]:
    """Run a SELECT and return all rows as mappings."""
    result = execute(db, sql, params)
    return result.mappings().all()


def fetch_value(db: Session, sql: str, params: Mapping[str, Any] | None = None) -> Any:
    """Return a single scalar value from a query."""
    result = execute(db, sql, params)
    row = result.first()
    return row[0] if row else None
