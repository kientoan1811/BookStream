# BookStream Test Suite

Comprehensive CRUD testing for all entities in the BookStream e-commerce system.

## Setup

### 1. Install Test Dependencies

```bash
cd backend
pip install -r requirements-test.txt
```

### 2. Configure Test Database

Create a test database in MySQL:

```sql
CREATE DATABASE bookstream_test;
GRANT ALL PRIVILEGES ON bookstream_test.* TO 'root'@'localhost';
```

Or configure custom test database settings in `.env.test`:

```
TEST_MYSQL_HOST=localhost
TEST_MYSQL_PORT=3306
TEST_MYSQL_USER=root
TEST_MYSQL_PASSWORD=your_password
TEST_MYSQL_DATABASE=bookstream_test
```

### 3. Run Database Migrations

Ensure your test database has the latest schema:

```bash
# Run the schema.sql file
mysql -u root -p bookstream_test < ../database/schema.sql
```

## Running Tests

### Run All Tests

```bash
pytest
```

### Run Specific Test Categories

```bash
# Run only unit tests
pytest -m unit

# Run only property-based tests
pytest -m property

# Run only product tests
pytest -m product

# Run only customer tests
pytest -m customer
```

### Run Specific Test Files

```bash
# Run product CRUD tests
pytest tests/unit/test_product_crud.py

# Run property tests for products
pytest tests/property/test_product_properties.py
```

### Run with Coverage

```bash
pytest --cov=app --cov-report=html
```

View coverage report by opening `htmlcov/index.html` in your browser.

### Run with Verbose Output

```bash
pytest -v
```

## Test Structure

```
tests/
├── conftest.py                 # Shared fixtures and configuration
├── factories/                  # Test data factories
│   ├── base.py
│   ├── manufacturer_factory.py
│   ├── publisher_factory.py
│   ├── author_factory.py
│   ├── product_factory.py
│   ├── customer_factory.py
│   ├── staff_factory.py
│   ├── voucher_factory.py
│   └── order_factory.py
├── strategies/                 # Hypothesis strategies
│   ├── basic_strategies.py
│   └── entity_strategies.py
├── unit/                       # Unit tests
│   ├── test_product_crud.py
│   ├── test_customer_crud.py
│   ├── test_order_crud.py
│   └── ...
├── property/                   # Property-based tests
│   ├── test_product_properties.py
│   ├── test_customer_properties.py
│   └── ...
└── integration/                # Integration tests
    ├── test_order_workflow.py
    └── test_cascade_deletes.py
```

## Writing Tests

### Using Factories

Factories provide an easy way to create valid test data:

```python
from tests.factories.manufacturer_factory import ManufacturerFactory
from tests.factories.product_factory import ProductFactory

def test_example(db: Session):
    # Create a manufacturer
    manufacturer = ManufacturerFactory.create(db)
    
    # Create a product
    product = ProductFactory.create(
        db,
        manufacturer=manufacturer,
        name="Custom Product",
        price=99.99
    )
    
    assert product.product_id is not None
```

### Using Hypothesis Strategies

Property-based tests use Hypothesis to generate random test data:

```python
from hypothesis import given
from tests.strategies.entity_strategies import product_data

@given(product_data())
def test_product_property(db: Session, data):
    # Test with randomly generated product data
    pass
```

### Test Markers

Use pytest markers to organize tests:

```python
@pytest.mark.unit
@pytest.mark.product
def test_create_product(db: Session):
    pass
```

Available markers:
- `unit`: Unit tests
- `property`: Property-based tests
- `integration`: Integration tests
- `slow`: Slow-running tests
- `crud`: CRUD operation tests
- `product`, `customer`, `order`, `staff`, `voucher`, `review`, `author`, `manufacturer`, `publisher`: Entity-specific tests

## Test Coverage Goals

- **Line Coverage**: 90%+
- **Branch Coverage**: 85%+
- **Property Coverage**: All 87 correctness properties tested
- **Entity Coverage**: All entities have comprehensive CRUD tests

## Continuous Integration

Tests run automatically on every commit via CI/CD pipeline.

### Local CI Simulation

```bash
# Run the full test suite as CI would
pytest --cov=app --cov-report=term-missing --cov-report=html --tb=short
```

## Troubleshooting

### Database Connection Errors

Ensure your test database is running and accessible:

```bash
mysql -u root -p -e "SHOW DATABASES;"
```

### Import Errors

Ensure you're running tests from the `backend` directory:

```bash
cd backend
pytest
```

### Slow Tests

Skip slow tests during development:

```bash
pytest -m "not slow"
```

### Failed Tests

View detailed failure information:

```bash
pytest -vv --tb=long
```

## Contributing

When adding new features:

1. Write unit tests for basic CRUD operations
2. Write property-based tests for universal properties
3. Update factories if new entities are added
4. Update strategies if new data types are needed
5. Ensure all tests pass before committing

## Resources

- [Pytest Documentation](https://docs.pytest.org/)
- [Hypothesis Documentation](https://hypothesis.readthedocs.io/)
- [SQLAlchemy Testing](https://docs.sqlalchemy.org/en/14/orm/session_transaction.html#joining-a-session-into-an-external-transaction-such-as-for-test-suites)
