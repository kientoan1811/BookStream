# Implementation Plan: Comprehensive CRUD Testing

- [x] 1. Set up testing infrastructure and configuration


  - Create `backend/tests/` directory structure
  - Set up `conftest.py` with database fixtures and session management
  - Configure pytest with test database connection
  - Install required dependencies (pytest, hypothesis, faker)
  - Create test database setup and teardown utilities
  - _Requirements: All requirements depend on this foundation_





- [x] 2. Create test data factories

  - [x] 2.1 Implement base factory utilities


    - Create factory base class with common patterns
    - Implement database session management for factories
    - _Requirements: All requirements_



  - [x] 2.2 Implement manufacturer and publisher factories


    - Create `ManufacturerFactory` with valid tax IDs and company names
    - Create `PublisherFactory` with valid names and addresses
    - _Requirements: 1.1, 1.6, 2.1, 9.1, 9.4_



  - [x] 2.3 Implement author factory



    - Create `AuthorFactory` with valid names and biographies
    - _Requirements: 2.1, 2.4, 10.1_



  - [x] 2.4 Implement product factories


    - Create `ProductFactory` for base products
    - Create `BookFactory` for books with ISBN, publisher, authors, formats




    - Create `NonBookFactory` for non-book items
    - _Requirements: 1.1, 2.1, 3.1_

  - [x] 2.5 Implement customer and staff factories


    - Create `CustomerFactory` with password hashing and phone numbers
    - Create `StaffFactory` with password hashing and roles
    - _Requirements: 4.1, 6.1_




  - [x] 2.6 Implement voucher factory







    - Create `VoucherFactory` with valid codes and discounts
    - _Requirements: 7.1_

  - [x] 2.7 Implement order factory



    - Create `OrderFactory` with items, payment, and shipping
    - Handle stock reduction and voucher application
    - _Requirements: 5.1_

- [x] 3. Create Hypothesis strategies for property-based testing


  - [x] 3.1 Implement basic data strategies



    - Create strategies for valid strings (names, emails, usernames)
    - Create strategies for valid numbers (prices, quantities, ratings)
    - Create strategies for valid dates (past, future, ranges)
    - _Requirements: All requirements_

  - [x] 3.2 Implement entity-specific strategies



    - Create strategies for product data
    - Create strategies for customer data
    - Create strategies for order data
    - Create strategies for invalid data (missing fields, constraint violations)
    - _Requirements: All requirements_

- [x] 4. Implement Product CRUD tests


  - [x] 4.1 Write unit tests for product CRUD operations




    - Test create with valid data
    - Test create with missing required fields
    - Test create with duplicate name
    - Test create with invalid manufacturer
    - Test read by valid and invalid IDs
    - Test update with valid and invalid data
    - Test delete without and with order references
    - _Requirements: 1.1, 1.2, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10, 1.11, 1.12_

  - [x] 4.2 Write property test for Property 1: Create-Read Round Trip


    - **Property 1: Create-Read Round Trip**
    - **Validates: Requirements 1.1, 1.7**

  - [x] 4.3 Write property test for Property 2: Missing Required Fields Rejection


    - **Property 2: Missing Required Fields Rejection**
    - **Validates: Requirements 1.2**

  - [x] 4.4 Write property test for Property 3: Duplicate Name Rejection


    - **Property 3: Duplicate Name Rejection**
    - **Validates: Requirements 1.5**

  - [x] 4.5 Write property test for Property 4: Invalid Foreign Key Rejection


    - **Property 4: Invalid Foreign Key Rejection**
    - **Validates: Requirements 1.6**

  - [x] 4.6 Write property test for Property 5: Non-Existent ID Returns Not Found


    - **Property 5: Non-Existent ID Returns Not Found**
    - **Validates: Requirements 1.8**

  - [x] 4.7 Write property test for Property 6: Update Persistence


    - **Property 6: Update Persistence**
    - **Validates: Requirements 1.9**

  - [x] 4.8 Write property test for Property 7: Failed Update Preserves State


    - **Property 7: Failed Update Preserves State**
    - **Validates: Requirements 1.10**

  - [x] 4.9 Write property test for Property 8: Delete Removes Product and Related Records


    - **Property 8: Delete Removes Product and Related Records**
    - **Validates: Requirements 1.11**

- [x] 5. Implement Book CRUD tests



  - [x] 5.1 Write unit tests for book CRUD operations

    - Test create with valid ISBN, publisher, authors, formats
    - Test create without ISBN
    - Test create with duplicate ISBN
    - Test create without authors
    - Test create without format
    - Test create hardcopy without required fields
    - Test create softcopy without required fields
    - Test update with new authors
    - Test update with format changes
    - Test delete with cascade
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10_

  - [x] 5.2 Write property test for Property 9: Book Creation Multi-Table


    - **Property 9: Book Creation Multi-Table**
    - **Validates: Requirements 2.1**


  - [x] 5.3 Write property test for Property 10: Book Requires ISBN

    - **Property 10: Book Requires ISBN**
    - **Validates: Requirements 2.2**

  - [x] 5.4 Write property test for Property 11: Duplicate ISBN Rejection

    - **Property 11: Duplicate ISBN Rejection**
    - **Validates: Requirements 2.3**

  - [x] 5.5 Write property test for Property 12: Book Requires Authors

    - **Property 12: Book Requires Authors**
    - **Validates: Requirements 2.4**

  - [x] 5.6 Write property test for Property 13: Book Requires Format

    - **Property 13: Book Requires Format**
    - **Validates: Requirements 2.5**

  - [x] 5.7 Write property test for Property 14: Hardcopy Requires Fields

    - **Property 14: Hardcopy Requires Fields**
    - **Validates: Requirements 2.6**

  - [x] 5.8 Write property test for Property 15: Softcopy Requires Fields

    - **Property 15: Softcopy Requires Fields**
    - **Validates: Requirements 2.7**

  - [x] 5.9 Write property test for Property 16: Author Relationship Update

    - **Property 16: Author Relationship Update**
    - **Validates: Requirements 2.8**

  - [x] 5.10 Write property test for Property 17: Format Update

    - **Property 17: Format Update**
    - **Validates: Requirements 2.9**

  - [x] 5.11 Write property test for Property 18: Book Cascade Delete

    - **Property 18: Book Cascade Delete**
    - **Validates: Requirements 2.10**

- [x] 6. Implement Non-Book CRUD tests

  - [x] 6.1 Write unit tests for non-book CRUD operations

    - Test create with valid item_type, material, brand
    - Test create without brand
    - Test create without material
    - Test update with new attributes
    - Test delete with cascade
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 6.2 Write property test for Property 19: Non-Book Creation Multi-Table

    - **Property 19: Non-Book Creation Multi-Table**
    - **Validates: Requirements 3.1**

  - [x] 6.3 Write property test for Property 20: Non-Book Requires Brand

    - **Property 20: Non-Book Requires Brand**
    - **Validates: Requirements 3.2**

  - [x] 6.4 Write property test for Property 21: Non-Book Requires Material

    - **Property 21: Non-Book Requires Material**
    - **Validates: Requirements 3.3**

  - [x] 6.5 Write property test for Property 22: Non-Book Update Persistence

    - **Property 22: Non-Book Update Persistence**
    - **Validates: Requirements 3.4**

  - [x] 6.6 Write property test for Property 23: Non-Book Cascade Delete

    - **Property 23: Non-Book Cascade Delete**
    - **Validates: Requirements 3.5**

- [x] 7. Checkpoint - Ensure all product-related tests pass

  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement Customer CRUD tests

  - [x] 8.1 Write unit tests for customer CRUD operations




    - Test create with valid data and password hashing
    - Test create with duplicate username
    - Test create with duplicate email
    - Test create with phone numbers
    - Test read includes phone numbers
    - Test update with new phone numbers
    - Test delete with cascade




    - _Requirements: 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9_

  - [x] 8.2 Write property test for Property 24: Customer Creation with Password Hash

    - **Property 24: Customer Creation with Password Hash**
    - **Validates: Requirements 4.1**

  - [x] 8.3 Write property test for Property 25: Duplicate Username Rejection

    - **Property 25: Duplicate Username Rejection**
    - **Validates: Requirements 4.2**

  - [x] 8.4 Write property test for Property 26: Duplicate Email Rejection

    - **Property 26: Duplicate Email Rejection**
    - **Validates: Requirements 4.3**

  - [x] 8.5 Write property test for Property 27: Customer Phone Creation

    - **Property 27: Customer Phone Creation**
    - **Validates: Requirements 4.5**

  - [x] 8.6 Write property test for Property 28: Customer Read Includes Phones

    - **Property 28: Customer Read Includes Phones**
    - **Validates: Requirements 4.6**

  - [x] 8.7 Write property test for Property 29: Customer Phone Update

    - **Property 29: Customer Phone Update**
    - **Validates: Requirements 4.7**

  - [x] 8.8 Write property test for Property 30: Customer Cascade Delete

    - **Property 30: Customer Cascade Delete**
    - **Validates: Requirements 4.8, 4.9**

- [x] 9. Implement Order CRUD tests

  - [x] 9.1 Write unit tests for order CRUD operations

    - Test create with valid items, customer, staff
    - Test create with insufficient stock
    - Test create with non-existent product
    - Test create with invalid voucher
    - Test create with valid voucher
    - Test stock reduction after order creation
    - Test read includes related data
    - Test update status to Completed
    - Test update status to Cancelled
    - Test order total calculation
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10_

  - [x] 9.2 Write property test for Property 31: Order Creation Multi-Table

    - **Property 31: Order Creation Multi-Table**
    - **Validates: Requirements 5.1**

  - [x] 9.3 Write property test for Property 32: Insufficient Stock Rejection

    - **Property 32: Insufficient Stock Rejection**
    - **Validates: Requirements 5.2**

  - [x] 9.4 Write property test for Property 33: Non-Existent Product Rejection

    - **Property 33: Non-Existent Product Rejection**
    - **Validates: Requirements 5.3**

  - [x] 9.5 Write property test for Property 34: Invalid Voucher Rejection

    - **Property 34: Invalid Voucher Rejection**
    - **Validates: Requirements 5.4**

  - [x] 9.6 Write property test for Property 35: Voucher Application

    - **Property 35: Voucher Application**
    - **Validates: Requirements 5.5**

  - [x] 9.7 Write property test for Property 36: Stock Reduction

    - **Property 36: Stock Reduction**
    - **Validates: Requirements 5.6**

  - [x] 9.8 Write property test for Property 37: Order Read Includes Related Data

    - **Property 37: Order Read Includes Related Data**
    - **Validates: Requirements 5.7**

  - [x] 9.9 Write property test for Property 38: Order Status Synchronization - Completed

    - **Property 38: Order Status Synchronization - Completed**
    - **Validates: Requirements 5.8**

  - [x] 9.10 Write property test for Property 39: Order Status Synchronization - Cancelled

    - **Property 39: Order Status Synchronization - Cancelled**
    - **Validates: Requirements 5.9**

  - [x] 9.11 Write property test for Property 40: Order Total Calculation

    - **Property 40: Order Total Calculation**
    - **Validates: Requirements 5.10**

- [x] 10. Checkpoint - Ensure all customer and order tests pass

  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Implement Staff CRUD tests

  - [x] 11.1 Write unit tests for staff CRUD operations

    - Test create with valid data and password hashing
    - Test create with duplicate staff_id
    - Test create with duplicate username
    - Test create with duplicate email
    - Test update with new password
    - Test update with partial data
    - Test delete with order references
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6, 6.7, 6.8_

  - [x] 11.2 Write property test for Property 41: Staff Creation with Password Hash

    - **Property 41: Staff Creation with Password Hash**
    - **Validates: Requirements 6.1**

  - [x] 11.3 Write property test for Property 42: Duplicate Staff ID Rejection

    - **Property 42: Duplicate Staff ID Rejection**
    - **Validates: Requirements 6.2**

  - [x] 11.4 Write property test for Property 43: Duplicate Staff Username Rejection

    - **Property 43: Duplicate Staff Username Rejection**
    - **Validates: Requirements 6.3**

  - [x] 11.5 Write property test for Property 44: Duplicate Staff Email Rejection

    - **Property 44: Duplicate Staff Email Rejection**
    - **Validates: Requirements 6.4**

  - [x] 11.6 Write property test for Property 45: Staff Password Update Hash

    - **Property 45: Staff Password Update Hash**
    - **Validates: Requirements 6.6**

  - [x] 11.7 Write property test for Property 46: Staff Partial Update

    - **Property 46: Staff Partial Update**
    - **Validates: Requirements 6.7**

- [x] 12. Implement Voucher CRUD tests

  - [x] 12.1 Write unit tests for voucher CRUD operations

    - Test create with valid code and discount
    - Test create with duplicate code
    - Test update voucher
    - Test delete with cascade
    - Test voucher assignment to customer
    - Test voucher usage decrement
    - _Requirements: 7.1, 7.2, 7.4, 7.5, 7.6, 7.7_

  - [x] 12.2 Write property test for Property 47: Voucher Creation

    - **Property 47: Voucher Creation**
    - **Validates: Requirements 7.1**

  - [x] 12.3 Write property test for Property 48: Duplicate Voucher Code Rejection

    - **Property 48: Duplicate Voucher Code Rejection**
    - **Validates: Requirements 7.2**

  - [x] 12.4 Write property test for Property 49: Voucher Update Persistence

    - **Property 49: Voucher Update Persistence**
    - **Validates: Requirements 7.4**

  - [x] 12.5 Write property test for Property 50: Voucher Cascade Delete

    - **Property 50: Voucher Cascade Delete**
    - **Validates: Requirements 7.5**

  - [x] 12.6 Write property test for Property 51: Voucher Assignment

    - **Property 51: Voucher Assignment**
    - **Validates: Requirements 7.6**

  - [x] 12.7 Write property test for Property 52: Voucher Usage Decrement

    - **Property 52: Voucher Usage Decrement**
    - **Validates: Requirements 7.7**

- [x] 13. Implement Review CRUD tests

  - [x] 13.1 Write unit tests for review CRUD operations

    - Test create with valid rating and content
    - Test create duplicate review
    - Test read reviews for product
    - Test delete review
    - _Requirements: 8.1, 8.3, 8.4, 8.5_

  - [x] 13.2 Write property test for Property 53: Review Creation

    - **Property 53: Review Creation**
    - **Validates: Requirements 8.1**

  - [x] 13.3 Write property test for Property 54: Duplicate Review Rejection

    - **Property 54: Duplicate Review Rejection**
    - **Validates: Requirements 8.3**

  - [x] 13.4 Write property test for Property 55: Review Read Includes Customer Details

    - **Property 55: Review Read Includes Customer Details**
    - **Validates: Requirements 8.4**

  - [x] 13.5 Write property test for Property 56: Review Deletion

    - **Property 56: Review Deletion**
    - **Validates: Requirements 8.5**

- [x] 14. Implement Manufacturer, Publisher, and Author CRUD tests

  - [x] 14.1 Write unit tests for manufacturer CRUD operations

    - Test create with valid tax ID
    - Test create with duplicate tax ID
    - Test create with duplicate company name
    - Test delete with product references
    - _Requirements: 9.1, 9.2, 9.3, 9.6_

  - [x] 14.2 Write unit tests for publisher CRUD operations

    - Test create with valid data
    - Test create with duplicate name
    - Test delete with book references (should fail)
    - _Requirements: 9.4, 9.5, 9.7_

  - [x] 14.3 Write unit tests for author CRUD operations

    - Test create with valid name
    - Test create with duplicate name
    - Test update author
    - Test delete with cascade
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

  - [x] 14.4 Write property test for Property 57: Manufacturer Creation

    - **Property 57: Manufacturer Creation**
    - **Validates: Requirements 9.1**

  - [x] 14.5 Write property test for Property 58: Duplicate Tax ID Rejection

    - **Property 58: Duplicate Tax ID Rejection**
    - **Validates: Requirements 9.2**

  - [x] 14.6 Write property test for Property 59: Duplicate Company Name Rejection

    - **Property 59: Duplicate Company Name Rejection**
    - **Validates: Requirements 9.3**

  - [x] 14.7 Write property test for Property 60: Publisher Creation

    - **Property 60: Publisher Creation**
    - **Validates: Requirements 9.4**

  - [x] 14.8 Write property test for Property 61: Duplicate Publisher Name Rejection

    - **Property 61: Duplicate Publisher Name Rejection**
    - **Validates: Requirements 9.5**

  - [x] 14.9 Write property test for Property 62: Publisher Delete Restriction

    - **Property 62: Publisher Delete Restriction**
    - **Validates: Requirements 9.7**

  - [x] 14.10 Write property test for Property 63: Author Creation

    - **Property 63: Author Creation**
    - **Validates: Requirements 10.1**

  - [x] 14.11 Write property test for Property 64: Duplicate Author Name Rejection

    - **Property 64: Duplicate Author Name Rejection**
    - **Validates: Requirements 10.2**

  - [x] 14.12 Write property test for Property 65: Author Update Persistence

    - **Property 65: Author Update Persistence**
    - **Validates: Requirements 10.3**

  - [x] 14.13 Write property test for Property 66: Author Cascade Delete

    - **Property 66: Author Cascade Delete**
    - **Validates: Requirements 10.4**

- [x] 15. Checkpoint - Ensure all entity tests pass

  - Ensure all tests pass, ask the user if questions arise.

- [x] 16. Implement Category Management tests

  - [x] 16.1 Write unit tests for category operations

    - Test create product without categories (should fail)
    - Test create product with multiple categories
    - Test update product categories
    - Test delete product cascades categories
    - _Requirements: 11.1, 11.2, 11.3, 11.4_

  - [x] 16.2 Write property test for Property 67: Product Requires Categories

    - **Property 67: Product Requires Categories**
    - **Validates: Requirements 11.1**

  - [x] 16.3 Write property test for Property 68: Multiple Category Creation

    - **Property 68: Multiple Category Creation**
    - **Validates: Requirements 11.2**

  - [x] 16.4 Write property test for Property 69: Category Replacement

    - **Property 69: Category Replacement**
    - **Validates: Requirements 11.3**

  - [x] 16.5 Write property test for Property 70: Category Cascade Delete

    - **Property 70: Category Cascade Delete**
    - **Validates: Requirements 11.4**

- [x] 17. Implement Payment and Shipping tests

  - [x] 17.1 Write unit tests for payment and shipping operations

    - Test create order with online payment
    - Test create order with in-person payment
    - Test shipping record creation
    - Test shipping status update on completion
    - Test payment total calculation
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

  - [x] 17.2 Write property test for Property 71: Online Payment Creation

    - **Property 71: Online Payment Creation**
    - **Validates: Requirements 12.1**

  - [x] 17.3 Write property test for Property 72: In-Person Payment Creation

    - **Property 72: In-Person Payment Creation**
    - **Validates: Requirements 12.2**

  - [x] 17.4 Write property test for Property 73: Shipping Record Creation

    - **Property 73: Shipping Record Creation**
    - **Validates: Requirements 12.3**

  - [x] 17.5 Write property test for Property 74: Shipping Status Update on Completion

    - **Property 74: Shipping Status Update on Completion**
    - **Validates: Requirements 12.4**

  - [x] 17.6 Write property test for Property 75: Payment Total Calculation

    - **Property 75: Payment Total Calculation**
    - **Validates: Requirements 12.5**

- [x] 18. Implement Data Integrity Constraint tests

  - [x] 18.1 Write unit tests for constraint enforcement

    - Test check constraint violations (negative values, out of range)
    - Test foreign key constraint violations
    - Test unique constraint violations
    - Test cascade delete behavior
    - Test restrict delete behavior
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

  - [x] 18.2 Write property test for Property 76: Check Constraint Enforcement

    - **Property 76: Check Constraint Enforcement**
    - **Validates: Requirements 13.1**

  - [x] 18.3 Write property test for Property 77: Foreign Key Constraint Enforcement

    - **Property 77: Foreign Key Constraint Enforcement**
    - **Validates: Requirements 13.2**

  - [x] 18.4 Write property test for Property 78: Unique Constraint Enforcement

    - **Property 78: Unique Constraint Enforcement**
    - **Validates: Requirements 13.3**

  - [x] 18.5 Write property test for Property 79: Cascade Delete Correctness

    - **Property 79: Cascade Delete Correctness**
    - **Validates: Requirements 13.4**

  - [x] 18.6 Write property test for Property 80: Restrict Delete Enforcement

    - **Property 80: Restrict Delete Enforcement**
    - **Validates: Requirements 13.5**

- [x] 19. Implement Query and Filter tests

  - [x] 19.1 Write unit tests for query operations

    - Test product search functionality
    - Test category filter
    - Test stock filter
    - Test price sorting
    - Test order status filter
    - Test order date range filter
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_

  - [x] 19.2 Write property test for Property 81: Search Functionality

    - **Property 81: Search Functionality**
    - **Validates: Requirements 14.1**

  - [x] 19.3 Write property test for Property 82: Category Filter

    - **Property 82: Category Filter**
    - **Validates: Requirements 14.2**

  - [x] 19.4 Write property test for Property 83: Stock Filter

    - **Property 83: Stock Filter**
    - **Validates: Requirements 14.3**

  - [x] 19.5 Write property test for Property 84: Price Sorting

    - **Property 84: Price Sorting**
    - **Validates: Requirements 14.4**

  - [x] 19.6 Write property test for Property 85: Order Status Filter

    - **Property 85: Order Status Filter**
    - **Validates: Requirements 14.5**

  - [x] 19.7 Write property test for Property 86: Order Date Range Filter

    - **Property 86: Order Date Range Filter**
    - **Validates: Requirements 14.6**

- [x] 20. Implement Edge Case tests

  - [x] 20.1 Write unit tests for edge cases

    - Test maximum length strings
    - Test empty strings
    - Test special characters
    - Test zero values
    - Test very large numbers
    - Test nullable foreign keys
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

  - [x] 20.2 Write property test for Property 87: Nullable Foreign Key Handling

    - **Property 87: Nullable Foreign Key Handling**
    - **Validates: Requirements 15.6**

- [x] 21. Final Checkpoint - Ensure all tests pass

  - Ensure all tests pass, ask the user if questions arise.

- [x] 22. Create test documentation and CI integration


  - Write README for running tests
  - Document test data factories usage
  - Document Hypothesis strategies
  - Create CI/CD configuration for automated testing
  - Generate coverage reports
  - _Requirements: All requirements_

