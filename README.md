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
2. `data.sql` - Seeds sample data  
3. `functions.sql` - Creates SQL functions
4. `stored_procedures.sql` - Creates stored procedures
5. `triggers.sql` - Creates triggers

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

