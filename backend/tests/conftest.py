import os
from uuid import uuid4

import pytest
import httpx


def _env(key: str, default: str) -> str:
    return os.getenv(key, default).rstrip("/")


BASE_URL = _env("TEST_BASE_URL", "http://localhost:8000/api")


@pytest.fixture(scope="session")
def base_url() -> str:
    """Base API url, override with TEST_BASE_URL env when running against a different host/port."""
    return BASE_URL


@pytest.fixture(scope="session")
def client(base_url: str) -> httpx.Client:
    """Shared HTTP client for hitting the running FastAPI app."""
    with httpx.Client(base_url=base_url, timeout=20.0) as http_client:
        yield http_client


@pytest.fixture
def unique_suffix() -> str:
    """Short random suffix to keep resource names unique between tests."""
    return uuid4().hex[:8]
