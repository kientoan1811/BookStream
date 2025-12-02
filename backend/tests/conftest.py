"""Pytest configuration and shared fixtures for BookStream tests."""
from __future__ import annotations

import os
from typing import Generator

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.db.base import Base
from app.models.entities import *  # noqa: F403, F401 - Import all models to register them


# Test database configuration
TEST_MYSQL_HOST = os.getenv("TEST_MYSQL_HOST", "localhost")
TEST_MYSQL_PORT = int(os.getenv("TEST_MYSQL_PORT", "3306"))
TEST_MYSQL_USER = os.getenv("TEST_MYSQL_USER", "root")
TEST_MYSQL_PASSWORD = os.getenv("TEST_MYSQL_PASSWORD", "")
TEST_MYSQL_DB = os.getenv("TEST_MYSQL_DATABASE", "bookstream_test")

TEST_DATABASE_URL = (
    f"mysql+pymysql://{TEST_MYSQL_USER}:"
    f"{TEST_MYSQL_PASSWORD}@{TEST_MYSQL_HOST}:{TEST_MYSQL_PORT}/{TEST_MYSQL_DB}"
)


@pytest.fixture(scope="session")
def test_engine():
    """Create test database engine for the entire test session."""
    engine = create_engine(TEST_DATABASE_URL, echo=False, pool_pre_ping=True)
    
    # Create test database if it doesn't exist
    temp_engine = create_engine(
        f"mysql+pymysql://{TEST_MYSQL_USER}:{TEST_MYSQL_PASSWORD}@{TEST_MYSQL_HOST}:{TEST_MYSQL_PORT}",
        isolation_level="AUTOCOMMIT"
    )
    with temp_engine.connect() as conn:
        conn.execute(text(f"CREATE DATABASE IF NOT EXISTS {TEST_MYSQL_DB}"))
    temp_engine.dispose()
    
    # Create all tables
    Base.metadata.create_all(engine)
    
    yield engine
    
    # Drop all tables after tests
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture(scope="session")
def TestSessionLocal(test_engine):
    """Create session factory for tests."""
    return sessionmaker(autocommit=False, autoflush=False, bind=test_engine, expire_on_commit=False)


@pytest.fixture(scope="function")
def db_session(TestSessionLocal) -> Generator[Session, None, None]:
    """
    Provide a clean database session for each test with automatic rollback.
    
    Each test runs in a transaction that is rolled back after completion,
    ensuring test isolation and a clean state for each test.
    """
    connection = TestSessionLocal().connection()
    transaction = connection.begin()
    session = Session(bind=connection)
    
    yield session
    
    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture(scope="function")
def db(db_session) -> Session:
    """Alias for db_session for convenience."""
    return db_session
