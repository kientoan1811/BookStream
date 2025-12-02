"""Base factory utilities for test data generation."""
from __future__ import annotations

from typing import Any, Dict, TypeVar

from faker import Faker
from sqlalchemy.orm import Session

T = TypeVar('T')

fake = Faker()


class BaseFactory:
    """Base factory class with common patterns for test data generation."""
    
    @staticmethod
    def _merge_kwargs(defaults: Dict[str, Any], overrides: Dict[str, Any]) -> Dict[str, Any]:
        """Merge default values with user-provided overrides."""
        result = defaults.copy()
        result.update({k: v for k, v in overrides.items() if v is not None})
        return result
    
    @staticmethod
    def commit_and_refresh(db: Session, instance: T) -> T:
        """Commit instance to database and refresh to get generated values."""
        db.add(instance)
        db.commit()
        db.refresh(instance)
        return instance
