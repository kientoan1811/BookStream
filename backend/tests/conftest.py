"""Pytest configuration and shared fixtures for BookStream tests."""
from __future__ import annotations

import os
from pathlib import Path
from typing import Generator

import pytest
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.db.base import Base
from app.models.entities import *  # noqa: F403, F401 - Import all models to register them

# Load test environment variables
env_path = Path(__file__).parent.parent / ".env.test"
load_dotenv(env_path)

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
    
    # Create database functions and stored procedures
    with engine.connect() as conn:
        # Create get_sold_a_product_type function
        conn.execute(text("""
            DROP FUNCTION IF EXISTS get_sold_a_product_type
        """))
        conn.execute(text("""
            CREATE FUNCTION get_sold_a_product_type(p_product_id BIGINT)
            RETURNS INT
            DETERMINISTIC
            READS SQL DATA
            BEGIN
                DECLARE v_qty INT;
                
                IF p_product_id IS NULL OR p_product_id <= 0 THEN
                    RETURN 0;
                END IF;
                
                SELECT COALESCE(SUM(op.quantity), 0)
                INTO v_qty
                FROM order_product AS op
                JOIN customer_order AS co ON co.order_id = op.order_id
                JOIN payment AS pay ON pay.order_id = co.order_id
                WHERE op.product_id = p_product_id
                  AND co.order_status = 'Completed'
                  AND pay.status = 'Completed';
                
                RETURN v_qty;
            END
        """))
        
        # Create sp_get_admin_product_details stored procedure
        conn.execute(text("""
            DROP PROCEDURE IF EXISTS sp_get_admin_product_details
        """))
        conn.execute(text("""
            CREATE PROCEDURE sp_get_admin_product_details(
                IN p_product_id BIGINT,
                IN p_filter_type VARCHAR(20)
            )
            BEGIN
                SELECT
                    p.product_id,
                    p.name,
                    p.price,
                    p.stock_quantity,
                    p.tax_id_number,
                    CASE
                        WHEN b.product_id IS NOT NULL THEN 'book'
                        WHEN nb.product_id IS NOT NULL THEN 'non_book'
                        ELSE 'product'
                    END AS product_type,
                    pub.name AS publisher,
                    m.company_name AS manufacturer,
                    nb.item_type AS non_book_type,
                    nb.material AS non_book_material,
                    nb.brand AS non_book_brand,
                    GROUP_CONCAT(DISTINCT pc.category) AS category_names,
                    GROUP_CONCAT(DISTINCT a.full_name) AS author_names,
                    COALESCE(get_sold_a_product_type(p.product_id), 0) AS sold_quantity,
                    CASE
                        WHEN p.stock_quantity = 0 THEN 'out_of_stock'
                        WHEN p.stock_quantity < 10 THEN 'low_stock'
                        ELSE 'ok'
                    END AS stock_status
                FROM product p
                LEFT JOIN book b ON b.product_id = p.product_id
                LEFT JOIN publisher pub ON pub.publisher_id = b.publisher_id
                LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
                LEFT JOIN non_book nb ON nb.product_id = p.product_id
                LEFT JOIN product_category pc ON pc.product_id = p.product_id
                LEFT JOIN book_author ba ON ba.product_id = p.product_id
                LEFT JOIN authors a ON a.author_id = ba.author_id
                WHERE
                    (p_product_id IS NULL OR p.product_id = p_product_id)
                    AND (p_filter_type IS NULL OR p_filter_type = '' 
                         OR (p_filter_type = 'book' AND b.product_id IS NOT NULL)
                         OR (p_filter_type = 'non_book' AND nb.product_id IS NOT NULL))
                GROUP BY
                    p.product_id,
                    p.name,
                    p.price,
                    p.stock_quantity,
                    p.tax_id_number,
                    b.product_id,
                    nb.product_id,
                    pub.name,
                    m.company_name,
                    nb.item_type,
                    nb.material,
                    nb.brand
                ORDER BY p.product_id;
            END
        """))
        conn.commit()
    
    yield engine
    
    # Drop all tables after tests
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture(scope="session")
def TestSessionLocal(test_engine):
    """Create session factory for tests."""
    return sessionmaker(autocommit=False, autoflush=False, bind=test_engine, expire_on_commit=False)


@pytest.fixture(scope="function")
def db_session(test_engine) -> Generator[Session, None, None]:
    """
    Provide a clean database session for each test with automatic rollback.
    
    Each test runs in a transaction that is rolled back after completion,
    ensuring test isolation and a clean state for each test.
    """
    connection = test_engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)
    
    yield session
    
    session.close()
    # Only rollback if transaction is still active
    if transaction.is_active:
        transaction.rollback()
    connection.close()


@pytest.fixture(scope="function")
def db(db_session) -> Session:
    """Alias for db_session for convenience."""
    return db_session
