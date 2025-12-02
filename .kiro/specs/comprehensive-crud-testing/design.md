# Design Document: Comprehensive CRUD Testing

## Overview

This design document outlines a comprehensive testing strategy for all CRUD operations across all entities in the BookStream e-commerce system. The testing framework will use pytest for unit testing and Hypothesis for property-based testing to ensure correctness across a wide range of inputs and scenarios.

The testing approach follows a layered strategy:
1. **Unit Tests**: Validate specific examples, edge cases, and error conditions for each CRUD operation
2. **Property-Based Tests**: Verify universal properties that should hold across all valid inputs
3. **Integration Tests**: Ensure relationships and cascading operations work correctly across entities

## Architecture

### Testing Framework Stack

- **pytest**: Primary testing framework for organizing and running tests
- **Hypothesis**: Property-based testing library for generating random test data
- **pytest-asyncio**: For testing async operations if needed
- **SQLAlchemy**: ORM for database interactions (already in use)
- **Factory Pattern**: For generating test data with valid relationships

### Test Organization Structure

```
backend/tests/
├── conftest.py                    # Shared fixtures and configuration
├── factories/                     # Test data factories
│   ├── __init__.py
│   ├── product_factory.py
│   ├── customer_factory.py
│   ├── order_factory.py
│   └── ...
├── unit/                          # Unit tests
│   ├── test_product_crud.py
│   ├── test_customer_crud.py
│   ├── test_order_crud.py
│   └── ...
├── property/                      # Property-based tests
│   ├── test_product_properties.py
│   ├── test_customer_properties.py
│   ├── test_order_properties.py
│   └── ...
└── integration/                   # Integration tests
    ├── test_order_workflow.py
    ├── test_cascade_deletes.py
    └── ...
```

### Database Test Strategy

- **Test Database**: Use a separate test database instance
- **Transaction Rollback**: Each test runs in a transaction that rolls back after completion
- **Fixtures**: Provide clean database state for each test
- **Isolation**: Tests should not depend on each other

## Components and Interfaces

### Test Fixtures (conftest.py)

```python
@pytest.fixture(scope="function")
def db_session():
    """Provides a clean database session for each test with automatic rollback."""
    
@pytest.fixture(scope="function")
def test_manufacturer():
    """Creates a test manufacturer for product tests."""
    
@pytest.fixture(scope="function")
def test_publisher():
    """Creates a test publisher for book tests."""
    
@pytest.fixture(scope="function")
def test_customer():
    """Creates a test customer for order tests."""
    
@pytest.fixture(scope="function")
def test_staff():
    """Creates a test staff member for order tests."""
```

### Factory Classes

Factory classes will generate valid test data with proper relationships:

```python
class ManufacturerFactory:
    @staticmethod
    def create(db: Session, **kwargs) -> Manufacturer
    
class PublisherFactory:
    @staticmethod
    def create(db: Session, **kwargs) -> Publisher
    
class ProductFactory:
    @staticmethod
    def create_book(db: Session, **kwargs) -> Product
    
    @staticmethod
    def create_non_book(db: Session, **kwargs) -> Product
    
class CustomerFactory:
    @staticmethod
    def create(db: Session, **kwargs) -> Customer
    
class OrderFactory:
    @staticmethod
    def create(db: Session, **kwargs) -> CustomerOrder
```

### Hypothesis Strategies

Custom Hypothesis strategies for generating valid test data:

```python
# String strategies with constraints
valid_email = st.emails()
valid_username = st.text(min_size=3, max_size=50, alphabet=st.characters(whitelist_categories=('Lu', 'Ll', 'Nd')))
valid_phone = st.text(min_size=10, max_size=20, alphabet=st.characters(whitelist_categories=('Nd')))

# Numeric strategies with constraints
positive_price = st.decimals(min_value=0.01, max_value=999999.99, places=2)
stock_quantity = st.integers(min_value=0, max_value=10000)
rating = st.integers(min_value=1, max_value=5)
discount_percentage = st.decimals(min_value=0, max_value=100, places=2)

# Date strategies
past_date = st.dates(min_value=date(1900, 1, 1), max_value=date.today())
future_date = st.dates(min_value=date.today(), max_value=date(2100, 12, 31))
```

## Data Models

### Test Data Requirements

Each entity requires specific test data patterns:

**Product/Book:**
- Valid manufacturer reference
- Valid publisher reference (for books)
- At least one author (for books)
- At least one category
- At least one format (hardcopy or softcopy for books)
- Positive price and stock

**Customer:**
- Unique username and email
- Valid birthdate (age >= 0)
- Non-negative loyalty points
- At least one phone number

**Order:**
- Valid customer reference
- Valid staff reference
- At least one order item
- Valid product references with sufficient stock
- Optional valid voucher reference

**Staff:**
- Unique staff_id, username, and email
- Valid role (Sales, Manager, Admin)
- Non-negative salary

**Voucher:**
- Unique code
- Discount percentage between 0-100
- Expiration date >= issue date

**Review:**
- Valid customer, product, and order references
- Rating between 1-5
- Unique customer-product combination

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Product Entity Properties

Property 1: Create-Read Round Trip
*For any* valid product data, creating a product and then reading it by ID should return equivalent product data
**Validates: Requirements 1.1, 1.7**

Property 2: Missing Required Fields Rejection
*For any* product data with missing required fields (name, price, stock_quantity, tax_id_number), the system should reject creation with a validation error
**Validates: Requirements 1.2**

Property 3: Duplicate Name Rejection
*For any* existing product, attempting to create another product with the same name should be rejected with a unique constraint error
**Validates: Requirements 1.5**

Property 4: Invalid Foreign Key Rejection
*For any* non-existent manufacturer tax_id, attempting to create a product with that manufacturer should be rejected with a foreign key error
**Validates: Requirements 1.6**

Property 5: Non-Existent ID Returns Not Found
*For any* non-existent product ID, attempting to read that product should return a not found error
**Validates: Requirements 1.8**

Property 6: Update Persistence
*For any* existing product and valid update data, updating the product and then reading it should reflect the changes
**Validates: Requirements 1.9**

Property 7: Failed Update Preserves State
*For any* existing product and invalid update data, a failed update should leave the product in its original state
**Validates: Requirements 1.10**

Property 8: Delete Removes Product and Related Records
*For any* product without order references, deleting it should remove the product and all related category records
**Validates: Requirements 1.11**

### Book Entity Properties

Property 9: Book Creation Multi-Table
*For any* valid book data with ISBN, publisher, authors, and format, creating a book should create records in product, book, and format tables
**Validates: Requirements 2.1**

Property 10: Book Requires ISBN
*For any* book data without ISBN, the system should reject creation with a validation error
**Validates: Requirements 2.2**

Property 11: Duplicate ISBN Rejection
*For any* existing book, attempting to create another book with the same ISBN should be rejected with a unique constraint error
**Validates: Requirements 2.3**

Property 12: Book Requires Authors
*For any* book data without authors, the system should reject creation with a validation error
**Validates: Requirements 2.4**

Property 13: Book Requires Format
*For any* book data without hardcopy or softcopy format selected, the system should reject creation with a validation error
**Validates: Requirements 2.5**

Property 14: Hardcopy Requires Fields
*For any* book with hardcopy format selected but missing required hardcopy fields (print_edition, size, binding_type), the system should reject creation with a validation error
**Validates: Requirements 2.6**

Property 15: Softcopy Requires Fields
*For any* book with softcopy format selected but missing required softcopy fields (file_format, license_key), the system should reject creation with a validation error
**Validates: Requirements 2.7**

Property 16: Author Relationship Update
*For any* existing book, updating it with new authors should remove old book_author records and create new ones
**Validates: Requirements 2.8**

Property 17: Format Update
*For any* existing book, updating it to add or remove formats should correctly create or delete hardcopy and softcopy records
**Validates: Requirements 2.9**

Property 18: Book Cascade Delete
*For any* book, deleting it should cascade delete the product, book, format, and book_author records
**Validates: Requirements 2.10**

### Non-Book Entity Properties

Property 19: Non-Book Creation Multi-Table
*For any* valid non-book data with item_type, material, and brand, creating a non-book should create records in product and non_book tables
**Validates: Requirements 3.1**

Property 20: Non-Book Requires Brand
*For any* non-book data without brand, the system should reject creation with a validation error
**Validates: Requirements 3.2**

Property 21: Non-Book Requires Material
*For any* non-book data without material, the system should reject creation with a validation error
**Validates: Requirements 3.3**

Property 22: Non-Book Update Persistence
*For any* existing non-book and valid update data, updating the non-book should persist the changes correctly
**Validates: Requirements 3.4**

Property 23: Non-Book Cascade Delete
*For any* non-book, deleting it should cascade delete the product and non_book records
**Validates: Requirements 3.5**

### Customer Entity Properties

Property 24: Customer Creation with Password Hash
*For any* valid customer data with password, creating a customer should hash the password and store it securely
**Validates: Requirements 4.1**

Property 25: Duplicate Username Rejection
*For any* existing customer, attempting to create another customer with the same username should be rejected with a unique constraint error
**Validates: Requirements 4.2**

Property 26: Duplicate Email Rejection
*For any* existing customer, attempting to create another customer with the same email should be rejected with a unique constraint error
**Validates: Requirements 4.3**

Property 27: Customer Phone Creation
*For any* customer data with phone numbers, creating the customer should create corresponding customer_phone records
**Validates: Requirements 4.5**

Property 28: Customer Read Includes Phones
*For any* existing customer, reading the customer should return aggregated phone numbers
**Validates: Requirements 4.6**

Property 29: Customer Phone Update
*For any* existing customer, updating with new phone numbers should replace old customer_phone records with new ones
**Validates: Requirements 4.7**

Property 30: Customer Cascade Delete
*For any* customer with orders, deleting the customer should cascade delete related orders, reviews, vouchers, and phone records
**Validates: Requirements 4.8, 4.9**

### Order Entity Properties

Property 31: Order Creation Multi-Table
*For any* valid order data with items, customer, and staff, creating an order should create records in customer_order, order_product, payment, and shipping_record tables
**Validates: Requirements 5.1**

Property 32: Insufficient Stock Rejection
*For any* order with items where product stock is less than order quantity, the system should reject creation with a stock error
**Validates: Requirements 5.2**

Property 33: Non-Existent Product Rejection
*For any* order with non-existent product IDs, the system should reject creation with a not found error
**Validates: Requirements 5.3**

Property 34: Invalid Voucher Rejection
*For any* order with a voucher not assigned to the customer or with zero quantity, the system should reject creation with a validation error
**Validates: Requirements 5.4**

Property 35: Voucher Application
*For any* order with a valid voucher, creating the order should apply the discount and decrement the customer_voucher quantity by 1
**Validates: Requirements 5.5**

Property 36: Stock Reduction
*For any* order, creating it should reduce product stock quantities by the ordered amounts
**Validates: Requirements 5.6**

Property 37: Order Read Includes Related Data
*For any* existing order, reading it should return complete details including items, payment, and shipping information
**Validates: Requirements 5.7**

Property 38: Order Status Synchronization - Completed
*For any* order, updating its status to Completed should also update the payment status to Completed
**Validates: Requirements 5.8**

Property 39: Order Status Synchronization - Cancelled
*For any* order, updating its status to Cancelled should update the payment status to Failed
**Validates: Requirements 5.9**

Property 40: Order Total Calculation
*For any* order with items and optional voucher, calculating the total should correctly apply the voucher discount percentage
**Validates: Requirements 5.10**

### Staff Entity Properties

Property 41: Staff Creation with Password Hash
*For any* valid staff data with password, creating staff should hash the password and store it securely
**Validates: Requirements 6.1**

Property 42: Duplicate Staff ID Rejection
*For any* existing staff, attempting to create another staff with the same staff_id should be rejected with a unique constraint error
**Validates: Requirements 6.2**

Property 43: Duplicate Staff Username Rejection
*For any* existing staff, attempting to create another staff with the same username should be rejected with a unique constraint error
**Validates: Requirements 6.3**

Property 44: Duplicate Staff Email Rejection
*For any* existing staff, attempting to create another staff with the same email should be rejected with a unique constraint error
**Validates: Requirements 6.4**

Property 45: Staff Password Update Hash
*For any* existing staff, updating with a new password should hash the new password
**Validates: Requirements 6.6**

Property 46: Staff Partial Update
*For any* existing staff, updating with partial data should only modify the provided fields and leave others unchanged
**Validates: Requirements 6.7**

### Voucher Entity Properties

Property 47: Voucher Creation
*For any* valid voucher data with code and discount, creating a voucher should persist the record
**Validates: Requirements 7.1**

Property 48: Duplicate Voucher Code Rejection
*For any* existing voucher, attempting to create another voucher with the same code should be rejected with a unique constraint error
**Validates: Requirements 7.2**

Property 49: Voucher Update Persistence
*For any* existing voucher and valid update data, updating the voucher should persist the changes
**Validates: Requirements 7.4**

Property 50: Voucher Cascade Delete
*For any* voucher, deleting it should cascade delete all customer_voucher assignment records
**Validates: Requirements 7.5**

Property 51: Voucher Assignment
*For any* voucher and customer, assigning the voucher should create a customer_voucher record with the specified quantity
**Validates: Requirements 7.6**

Property 52: Voucher Usage Decrement
*For any* order using a voucher, the customer_voucher quantity should be decremented by 1
**Validates: Requirements 7.7**

### Review Entity Properties

Property 53: Review Creation
*For any* valid review data with rating and content, creating a review should persist the record
**Validates: Requirements 8.1**

Property 54: Duplicate Review Rejection
*For any* existing review, attempting to create another review for the same customer and product should be rejected with a unique constraint error
**Validates: Requirements 8.3**

Property 55: Review Read Includes Customer Details
*For any* product, reading reviews should return all reviews with associated customer information
**Validates: Requirements 8.4**

Property 56: Review Deletion
*For any* review, deleting it should remove the review record
**Validates: Requirements 8.5**

### Manufacturer and Publisher Entity Properties

Property 57: Manufacturer Creation
*For any* valid manufacturer data with tax ID, creating a manufacturer should persist the record
**Validates: Requirements 9.1**

Property 58: Duplicate Tax ID Rejection
*For any* existing manufacturer, attempting to create another manufacturer with the same tax_id_number should be rejected with a primary key violation
**Validates: Requirements 9.2**

Property 59: Duplicate Company Name Rejection
*For any* existing manufacturer, attempting to create another manufacturer with the same company_name should be rejected with a unique constraint error
**Validates: Requirements 9.3**

Property 60: Publisher Creation
*For any* valid publisher data, creating a publisher should persist the record
**Validates: Requirements 9.4**

Property 61: Duplicate Publisher Name Rejection
*For any* existing publisher, attempting to create another publisher with the same name should be rejected with a unique constraint error
**Validates: Requirements 9.5**

Property 62: Publisher Delete Restriction
*For any* publisher with associated books, attempting to delete the publisher should be prevented due to foreign key constraint
**Validates: Requirements 9.7**

### Author Entity Properties

Property 63: Author Creation
*For any* valid author data with name, creating an author should persist the record
**Validates: Requirements 10.1**

Property 64: Duplicate Author Name Rejection
*For any* existing author, attempting to create another author with the same full_name should be rejected with a unique constraint error
**Validates: Requirements 10.2**

Property 65: Author Update Persistence
*For any* existing author and valid update data, updating the author should persist the changes
**Validates: Requirements 10.3**

Property 66: Author Cascade Delete
*For any* author, deleting it should cascade delete all book_author relationship records
**Validates: Requirements 10.4**

### Category Management Properties

Property 67: Product Requires Categories
*For any* product data without categories, the system should reject creation with a validation error
**Validates: Requirements 11.1**

Property 68: Multiple Category Creation
*For any* product data with multiple categories, creating the product should create all corresponding product_category records
**Validates: Requirements 11.2**

Property 69: Category Replacement
*For any* existing product, updating with new categories should delete old product_category records and create new ones
**Validates: Requirements 11.3**

Property 70: Category Cascade Delete
*For any* product, deleting it should cascade delete all product_category records
**Validates: Requirements 11.4**

### Payment and Shipping Properties

Property 71: Online Payment Creation
*For any* order with online payment method, creating the order should create payment and online_payment records
**Validates: Requirements 12.1**

Property 72: In-Person Payment Creation
*For any* order with in-person payment method, creating the order should create payment and in_person_payment records
**Validates: Requirements 12.2**

Property 73: Shipping Record Creation
*For any* order, creating it should create a shipping_record with status "Preparing"
**Validates: Requirements 12.3**

Property 74: Shipping Status Update on Completion
*For any* order, marking it as completed should update the shipping status to "Delivered"
**Validates: Requirements 12.4**

Property 75: Payment Total Calculation
*For any* completed payment, the total_amount should equal the sum of order items minus voucher discount
**Validates: Requirements 12.5**

### Data Integrity Properties

Property 76: Check Constraint Enforcement
*For any* entity with check constraints (negative prices, stock, salary, loyalty points, ratings), violating the constraint should reject the operation
**Validates: Requirements 13.1**

Property 77: Foreign Key Constraint Enforcement
*For any* entity with foreign key references, providing a non-existent foreign key should reject the operation
**Validates: Requirements 13.2**

Property 78: Unique Constraint Enforcement
*For any* entity with unique constraints, creating a duplicate should reject the operation
**Validates: Requirements 13.3**

Property 79: Cascade Delete Correctness
*For any* entity with cascade delete relationships, deleting the parent should remove all dependent child records
**Validates: Requirements 13.4**

Property 80: Restrict Delete Enforcement
*For any* entity with restrict delete relationships, attempting to delete a referenced parent should be prevented
**Validates: Requirements 13.5**

### Query and Filter Properties

Property 81: Search Functionality
*For any* search term, querying products should return only products whose names contain the search term (case-insensitive)
**Validates: Requirements 14.1**

Property 82: Category Filter
*For any* category, querying products with that category filter should return only products assigned to that category
**Validates: Requirements 14.2**

Property 83: Stock Filter
*For any* stock status filter (in, low, out), querying products should return only products matching that stock status
**Validates: Requirements 14.3**

Property 84: Price Sorting
*For any* sort direction (asc, desc), querying products sorted by price should return products in correct price order
**Validates: Requirements 14.4**

Property 85: Order Status Filter
*For any* order status, querying orders with that status filter should return only orders with that status
**Validates: Requirements 14.5**

Property 86: Order Date Range Filter
*For any* date range, querying orders should return only orders within that date range
**Validates: Requirements 14.6**

### Edge Case Properties

Property 87: Nullable Foreign Key Handling
*For any* entity with nullable foreign keys (e.g., product.tax_id_number), creating with null should be accepted if the field is nullable
**Validates: Requirements 15.6**

## Error Handling

### Error Categories

1. **Validation Errors (400 Bad Request)**
   - Missing required fields
   - Invalid data types
   - Constraint violations (negative values, out of range)
   - Business rule violations (insufficient stock, invalid voucher)

2. **Not Found Errors (404 Not Found)**
   - Entity does not exist
   - Invalid ID references

3. **Conflict Errors (409 Conflict)**
   - Unique constraint violations
   - Duplicate keys

4. **Database Errors (500 Internal Server Error)**
   - Foreign key constraint violations
   - Check constraint violations
   - Transaction failures

### Error Response Format

All errors should return consistent JSON responses:

```json
{
  "detail": "Human-readable error message",
  "status_code": 400
}
```

### Transaction Management

- All multi-table operations (order creation, book creation) should be wrapped in transactions
- Failed operations should rollback all changes
- Database state should remain consistent after any error

## Testing Strategy

### Unit Testing Approach

Unit tests will cover:
- **Happy Path**: Valid inputs that should succeed
- **Validation Errors**: Invalid inputs that should be rejected
- **Edge Cases**: Boundary conditions (empty strings, zero values, max lengths)
- **Error Handling**: Proper error messages and status codes
- **Relationship Management**: Correct creation/update/deletion of related records

### Property-Based Testing Approach

Property-based tests will use Hypothesis to:
- **Generate Random Valid Data**: Test properties across many valid inputs
- **Generate Random Invalid Data**: Test error handling across many invalid inputs
- **Test Invariants**: Verify properties that should always hold (e.g., stock reduction, cascade deletes)
- **Test Round Trips**: Create-read, update-read cycles should preserve data
- **Test Idempotence**: Operations that should be idempotent (e.g., deleting non-existent records)

### Property-Based Testing Configuration

- **Minimum Iterations**: 100 examples per property test
- **Shrinking**: Hypothesis will automatically find minimal failing examples
- **Seed Control**: Tests should be reproducible with fixed seeds
- **Database Cleanup**: Each test should start with a clean database state

### Integration Testing Approach

Integration tests will cover:
- **Complete Workflows**: End-to-end order creation and fulfillment
- **Cascade Operations**: Deleting entities with complex relationships
- **Cross-Entity Validation**: Operations that span multiple entities
- **Stored Procedures**: Testing database functions and procedures

### Test Data Management

- **Factories**: Use factory pattern to generate valid test data
- **Fixtures**: Provide reusable test data setups
- **Cleanup**: Automatic rollback after each test
- **Isolation**: Tests should not depend on each other

### Coverage Goals

- **Line Coverage**: Aim for 90%+ coverage of service layer code
- **Branch Coverage**: Test all conditional branches
- **Property Coverage**: Every correctness property should have a corresponding test
- **Entity Coverage**: Every entity should have comprehensive CRUD tests

### Test Execution

- **Fast Feedback**: Unit tests should run in < 1 second each
- **Parallel Execution**: Tests should be parallelizable
- **CI Integration**: All tests should run on every commit
- **Failure Reporting**: Clear error messages with context

## Implementation Notes

### Database Setup for Testing

```python
# Use a separate test database
TEST_DATABASE_URL = "mysql://test_user:test_pass@localhost/bookstream_test"

# Create tables before tests
@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    engine = create_engine(TEST_DATABASE_URL)
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)
```

### Transaction Rollback Pattern

```python
@pytest.fixture(scope="function")
def db_session():
    connection = engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)
    
    yield session
    
    session.close()
    transaction.rollback()
    connection.close()
```

### Hypothesis Strategy Examples

```python
from hypothesis import strategies as st

# Generate valid product data
@st.composite
def valid_product_data(draw, manufacturer):
    return {
        "name": draw(st.text(min_size=1, max_size=255)),
        "price": draw(st.decimals(min_value=0.01, max_value=999999.99, places=2)),
        "stock_quantity": draw(st.integers(min_value=0, max_value=10000)),
        "tax_id_number": manufacturer.tax_id_number,
        "description": draw(st.text(max_size=1000)),
        "categories": draw(st.lists(st.text(min_size=1, max_size=100), min_size=1, max_size=5))
    }
```

### Test Naming Conventions

- Unit tests: `test_<entity>_<operation>_<scenario>`
  - Example: `test_product_create_with_valid_data`
  - Example: `test_product_create_with_missing_name`

- Property tests: `test_property_<number>_<description>`
  - Example: `test_property_1_create_read_round_trip`
  - Example: `test_property_5_non_existent_id_returns_not_found`

### Assertion Patterns

```python
# Successful creation
assert result.product_id is not None
assert result.name == expected_name

# Error handling
with pytest.raises(HTTPException) as exc_info:
    create_product(db, invalid_data)
assert exc_info.value.status_code == 400
assert "validation error" in str(exc_info.value.detail).lower()

# Cascade deletes
delete_product(db, product_id)
assert fetch_one(db, "SELECT * FROM product WHERE product_id = :id", {"id": product_id}) is None
assert fetch_all(db, "SELECT * FROM product_category WHERE product_id = :id", {"id": product_id}) == []
```

## Dependencies

- **pytest**: ^7.4.0 - Testing framework
- **hypothesis**: ^6.90.0 - Property-based testing
- **pytest-cov**: ^4.1.0 - Coverage reporting
- **faker**: ^20.0.0 - Generate realistic test data
- **factory-boy**: ^3.3.0 - Test data factories (optional alternative)

## Success Criteria

The testing implementation will be considered successful when:

1. All 87 correctness properties have corresponding property-based tests
2. All property-based tests run with minimum 100 iterations
3. All entities have comprehensive unit tests covering CRUD operations
4. Test coverage exceeds 90% for service layer code
5. All tests pass consistently
6. Tests execute in reasonable time (< 5 minutes for full suite)
7. Clear documentation exists for running and extending tests
8. CI/CD pipeline successfully runs all tests on every commit
