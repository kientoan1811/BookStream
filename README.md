# BookStream Platform

End-to-end MySQL-powered bookstore with a FastAPI backend and Vite/React frontend.

## Requirements

- Python 3.11+
- Node.js 18+
- MySQL running at `localhost:3306`

## 1. Database Setup

### Step 1: Configure Environment
1. Verify your MySQL credentials using your preferred SQL client:
   - **DataSpell / JetBrains IDEs** → `View` ▸ `Tool Windows` ▸ `Database` → add a MySQL data source → test connection
   - **MySQL Workbench** → `Database` ▸ `Manage Connections` ▸ `New` → enter hostname/port/user → `Test Connection`
   - **DBeaver** → `Database` ▸ `New Database Connection` → pick MySQL → fill host/credentials → `Test Connection`

2. Open the root-level `.env` and update the `MYSQL_*` keys to match your verified connection.

### Step 2: Run SQL Scripts (in order)
Execute the following SQL files in **this exact order** using your SQL client:

1. `schema.sql` - Creates database and tables
2. `functions.sql` - Creates SQL functions
3. `stored_procedures.sql` - Creates stored procedures
4. `triggers.sql` - Creates triggers
5. `data.sql` - Seeds sample data  

## 2. Backend (FastAPI)

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API listens on `http://127.0.0.1:8000`. Keep the virtualenv active whenever you install packages or run the server.

## 3. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

By default the frontend targets `http://127.0.0.1:8000`. If you change the backend host/port, create `frontend/.env` and set `VITE_API_BASE_URL`.

## 4. Running the App

1. Start the backend (ensure `.env` is configured and MySQL is running).
2. Start the frontend dev server.
3. Visit `http://localhost:5173` and log in with any seeded credentials from `data.sql` (staff accounts unlock the admin panel).

## 5. SQL Functions Integration

The following SQL functions from `database/functions.sql` are integrated into the backend services:

| SQL Function | Integrated Location | Purpose |
|-------------|---------------------|---------|
| `func_calculate_age(customer_id)` | `admin_customer_service.py` - `list_customers()` | Calculate customer age from birthdate |
| `get_customer_spending(customer_id)` | `admin_customer_service.py` - `list_customers()` | Get total spending from completed orders |
| `get_sold_a_product_type(product_id)` | `admin_product_service.py` - `_ADMIN_PRODUCT_SELECT`, `query_books()`, `query_non_books()` | Get sold quantity for products |
| `get_avg_rating(product_id)` | `catalog_service.py` - `_BOOK_BASE_SELECT`, `get_book_detail()`, `get_non_book_detail()` | Get average product rating |
| `get_monthly_revenue(year, month)` | `admin_dashboard_service.py` - `get_monthly_revenue()` | Monthly revenue calculation |
| `func_calculate_order_total(order_id)` | `admin_order_service.py` - `query_orders()`, `admin_dashboard_service.py` - `get_total_revenue()` | Calculate order total with voucher discount |

## 6. SQL Stored Procedures Integration

The following stored procedures from `database/stored_procedures.sql` are integrated into the backend services:

| Stored Procedure | Integrated Location | Purpose |
|-----------------|---------------------|---------|
| `sp_get_young_customers(min_age)` | `admin_customer_service.py` - `get_young_customers()` | Find customers younger than specified age |
| `sp_complete_order(order_id)` | `admin_order_service.py` - `complete_order()` | Complete order with stock deduction (transactional) |
| `sp_manager_sales_summary(start, end, min_rev)` | `admin_dashboard_service.py` - `get_sales_summary()` | Sales summary by product in date range |
| `sp_manager_customer_segmentation(start, end, min_total, min_orders)` | `admin_customer_service.py` - `get_customer_segmentation()` | Customer segmentation (Gold/Silver/Bronze) |
| `sp_get_top_n_best_selling_products(limit)` | `admin_dashboard_service.py` - `get_top_sellers()` | Get top N best selling products |
| `sp_get_admin_product_details(product_id, filter_type)` | `admin_product_service.py` - `list_products()`, `list_books()`, `list_non_books()` | Get product details for admin with optional filtering |
| `sp_search_books(search, category, stock_filter, sort_by, sort_dir)` | `admin_product_service.py` - `query_books()` | Search and filter books with sorting |
| `sp_list_orders(search, status_filter, sort_by, sort_dir)` | `admin_order_service.py` - `list_orders()`, `query_orders()` | List orders with search, filter, and sort |
| `sp_get_order_details(order_id)` | `admin_order_service.py` - `get_order_by_id()` | Get detailed order information |
| `sp_get_order_items(order_id)` | `admin_order_service.py` - `get_order_by_id()` | Get order line items |
| `sp_update_order_status(order_id, new_status)` | `admin_order_service.py` - `update_order_status()` | Update order and payment status (transactional) |
| `sp_calculate_order_totals(voucher_id, product_ids, quantities)` | `admin_order_service.py` - `calculate_order_totals()` | Calculate order subtotal, discount, and total |
| `sp_create_product_full(name, desc, price, stock, ...)` | `admin_product_service.py` - `create_product()` | Create product (book/non-book) with categories, authors, formats (transactional) |
| `sp_update_product_full(product_id, name, desc, price, ...)` | `admin_product_service.py` - `update_product()` | Update product with all related data (transactional) |
| `sp_delete_product(product_id)` | `admin_product_service.py` - `delete_product()` | Delete product (CASCADE handles child tables, transactional) |
| `sp_create_order_full(customer_id, staff_id, voucher_id, ..., item_list)` | `admin_order_service.py` - `create_order_for_customer()` | **Atomic** order creation: order + items + payment + shipping in single transaction. Item list format: `"product_id:quantity,..."` |
| `sp_update_order_full(order_id, new_status, shipping_address, shipping_method, item_list)` | `admin_order_service.py` - `update_order_status()`, `update_order_full()` | **Atomic** order update: status, shipping, and item replacement (restores old stock, deducts new) |
| `sp_delete_order(order_id)` | `admin_order_service.py` - `delete_order()` | **Atomic** order deletion: restores stock for all items, deletes order and related records |
| `sp_list_customers()` | `admin_customer_service.py` - `list_customers()` | List all customers with order count and total spent |
| `sp_delete_customer(customer_id)` | `admin_customer_service.py` - `delete_customer()` | **Atomic** customer deletion: removes customer and all related records |
| `sp_list_reviews()` | `admin_review_service.py` - `list_reviews()` | List all reviews with customer and product info |
| `sp_delete_review(review_id)` | `admin_review_service.py` - `delete_review()` | Delete a review |
| `sp_list_staff()` | `admin_staff_service.py` - `list_staff()` | List all staff members |
| `sp_query_staff(search, role_filter, sort_by, sort_dir)` | `admin_staff_service.py` - `query_staff()` | Query staff with filtering and sorting |
| `sp_create_staff(staff_id, full_name, username, ...)` | `admin_staff_service.py` - `create_staff()` | Create a new staff member |
| `sp_update_staff(staff_id, email, full_name, ...)` | `admin_staff_service.py` - `update_staff()` | Update staff details |
| `sp_delete_staff(staff_id, force)` | `admin_staff_service.py` - `delete_staff()` | **Atomic** staff deletion with dependency handling |
| `sp_list_vouchers()` | `admin_voucher_service.py` - `list_vouchers()` | List all vouchers |
| `sp_query_vouchers(search, status_filter, sort_by, sort_dir)` | `admin_voucher_service.py` - `query_vouchers()` | Query vouchers with filtering and sorting |
| `sp_create_voucher(code, expiration_date, discount, date_issued)` | `admin_voucher_service.py` - `create_voucher()` | Create a new voucher |
| `sp_update_voucher(voucher_id, code, expiration_date, ...)` | `admin_voucher_service.py` - `update_voucher()` | Update voucher details |
| `sp_delete_voucher(voucher_id, force)` | `admin_voucher_service.py` - `delete_voucher()` | **Atomic** voucher deletion with dependency handling |
| `sp_assign_voucher_to_customer(voucher_id, customer_id, quantity)` | `admin_voucher_service.py` - `assign_voucher_to_customer()` | Assign/update voucher for customer |
| `sp_unassign_voucher_from_customer(voucher_id, customer_id)` | `admin_voucher_service.py` - `unassign_voucher_from_customer()` | Remove voucher assignment |
| `sp_authenticate_staff(username)` | `auth_service.py` - `authenticate_staff()` | Get staff credentials for authentication |
| `sp_change_staff_password(staff_id, new_password_hash)` | `auth_service.py` - `change_staff_password()` | Change staff password |
| `sp_get_staff_profile(staff_id)` | `auth_service.py` - `get_staff_profile()` | Get staff profile by ID |
| `sp_update_staff_profile(staff_id, full_name, email, salary)` | `auth_service.py` - `update_staff_profile()` | Update staff profile (limited fields) |

## 7. Database Indexes

The following indexes are defined in `database/schema.sql` to optimize query performance:

| Index | Table.Column(s) | UI Trigger | Query Optimized |
|-------|-----------------|------------|-----------------|
| `idx_product_name` | `product.name` | Admin → Books/Non-Books → 🔍 Search box, Sort by "Name" | `WHERE name LIKE '%...%'`, `ORDER BY name` |
| `idx_product_price` | `product.price` | Admin → Books/Non-Books → Sort by "Price" | `ORDER BY price ASC/DESC` |
| `idx_order_customer` | `customer_order(customer_id, order_status)` | Admin → Orders → 🔍 Search, Status filter dropdown | `WHERE customer_id = ? AND order_status = ?` |
| `idx_order_staff` | `customer_order.staff_id` | Admin → Orders → (staff who created order) | `WHERE staff_id = ?` |


## 8. Running Tests

### Setup Test Environment

1. **Install test dependencies:**
   ```bash
   cd backend
   pip install -r requirements-test.txt
   ```

2. **Create test database:**
   ```sql
   CREATE DATABASE bookstream_test;
   GRANT ALL PRIVILEGES ON bookstream_test.* TO 'root'@'localhost';
   ```

3. **Configure test credentials:**
   - Update `backend/.env.test` with your MySQL password
   - Replace `your_password_here` with your actual password

4. **Initialize test database schema:**
   ```bash
   mysql -u root -p bookstream_test < database/schema.sql
   ```

### Run Tests

**Windows CMD:**
```cmd
cd backend
set TEST_MYSQL_PASSWORD=your_password_here
pytest tests/unit/test_product_crud.py -v
```

**PowerShell:**
```powershell
cd backend
$env:TEST_MYSQL_PASSWORD='your_password_here'
pytest tests/unit/test_product_crud.py -v
```

**Linux/Mac:**
```bash
cd backend
export TEST_MYSQL_PASSWORD='your_password_here'
pytest tests/unit/test_product_crud.py -v
```

### Test Options

- Run all tests: `pytest`
- Run with coverage: `pytest --cov=app --cov-report=html`
- Run specific test: `pytest tests/unit/test_product_crud.py::TestProductCreate::test_create_product_with_valid_data -v`
- Run by marker: `pytest -m unit` (unit tests only)

For detailed testing documentation, see `backend/tests/README.md`.

