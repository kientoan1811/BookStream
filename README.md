# BookStream Platform

End-to-end MySQL-powered bookstore with a FastAPI backend and Vite/React frontend.

## Requirements

- Python 3.11+
- Node.js 18+
- MySQL running at `localhost:3306`

## 1. Database & Environment

1. Verify your credentials with whichever SQL client you prefer, using the following workflows (all target `localhost:3306`):
   - **DataSpell / JetBrains IDEs** → `View` ▸ `Tool Windows` ▸ `Database` → add a MySQL data source → test connection → note the host/user/password that succeed.
   - **MySQL Workbench** → `Database` ▸ `Manage Connections` ▸ `New` → enter hostname/port/user → `Test Connection` → save the working profile for reuse.
   - **DBeaver** → `Database` ▸ `New Database Connection` → pick MySQL → fill host/credentials → `Test Connection` → finish the wizard.
2. Once you know the correct values, open the root-level `.env` and update the `MYSQL_*` keys to match the verified connection.
3. Seed the database:
   ```bash
   cd backend
   python scripts/bootstrap_db.py
   ```
   This executes `schema.sql` then `data.sql` against the configured database.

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
3. Visit `http://localhost:5173` and log in with any seeded credentials from `data.sql` (customer usernames share their password; staff accounts unlock the admin panel).

## 5. VNPay Sandbox Checkout

Online checkout now uses VNPay's sandbox gateway. The backend signs each payment request and the frontend opens the VNPay form in a new tab while also embedding it underneath the payment section for convenience.

### Sandbox Credentials

For test transactions, grab the sample bank/VISA accounts listed at https://sandbox.vnpayment.vn/apis/vnpay-demo/ and use them while completing the VNPay form

## 6. SQL Functions Integration

The following SQL functions from `database/functions.sql` are integrated into the backend services:

| SQL Function | Integrated Location | Purpose |
|-------------|---------------------|---------|
| `func_calculate_age(customer_id)` | `admin_service.py` - `list_customers()` | Calculate customer age from birthdate |
| `get_customer_spending(customer_id)` | `admin_service.py` - `list_customers()` | Get total spending from completed orders |
| `get_sold_a_product_type(product_id)` | `admin_service.py` - `_ADMIN_PRODUCT_SELECT` | Get sold quantity for products |
| `get_avg_rating(product_id)` | `catalog_service.py` - `_BOOK_BASE_SELECT`, `get_book_detail()`, `get_non_book_detail()` | Get average product rating |
| `get_monthly_revenue(year, month)` | `admin_service.py` - `get_dashboard_overview()` | Monthly revenue calculation |
| `func_calculate_order_total(order_id)` | `admin_service.py` - `list_orders()` | Calculate order total with voucher discount |
