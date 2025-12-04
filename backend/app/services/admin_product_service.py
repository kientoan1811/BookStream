"""Product management service - handles books and non-books CRUD operations."""
from __future__ import annotations

from datetime import date
from typing import List, Mapping, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from ..db.sql_utils import execute, fetch_all, fetch_one
from ..utils.formatting import format_currency_vnd
from ..views.admin import AdminProduct, UpsertProductRequest, ProductQueryParams


# =============================================================================
# STORED PROCEDURE CALLS
# =============================================================================

def _call_sp_get_admin_product_details(
    db: Session, 
    product_id: Optional[int] = None, 
    filter_type: Optional[str] = None
) -> List[Mapping]:
    """
    Call sp_get_admin_product_details stored procedure.
    - If product_id is provided, returns one product.
    - If filter_type is 'book', returns only books.
    - If filter_type is 'non_book', returns only non-books.
    - If both NULL, returns everything.
    """
    return fetch_all(
        db,
        "CALL sp_get_admin_product_details(:product_id, :filter_type)",
        {"product_id": product_id, "filter_type": filter_type}
    )


def _call_sp_search_books(
    db: Session,
    search: Optional[str] = None,
    category: Optional[str] = None,
    stock_filter: Optional[str] = None,
    sort_by: Optional[str] = None,
    sort_dir: Optional[str] = None
) -> List[Mapping]:
    """
    Call sp_search_books stored procedure.
    Handles Search, Category Filter, Stock Filter, and Sorting for books.
    """
    return fetch_all(
        db,
        "CALL sp_search_books(:search, :category, :stock_filter, :sort_by, :sort_dir)",
        {
            "search": search or None,
            "category": category or None,
            "stock_filter": stock_filter or None,
            "sort_by": sort_by or "name",
            "sort_dir": sort_dir or "asc"
        }
    )


def _call_sp_create_product_full(
    db: Session,
    payload: "UpsertProductRequest"
) -> int:
    """
    Call sp_create_product_full stored procedure.
    Returns the new product_id.
    """
    # Convert lists to comma-separated strings
    category_list = ",".join(payload.categories) if payload.categories else ""
    author_id_list = ",".join(str(aid) for aid in payload.author_ids) if payload.author_ids else ""
    
    # Parse publication date
    pub_date = None
    if payload.publication_date:
        pub_date = date.fromisoformat(payload.publication_date)
    
    result = execute(
        db,
        """
        CALL sp_create_product_full(
            :name, :description, :price, :stock_quantity, :tax_id_number, :product_type,
            :isbn, :publication_date, :edition, :publisher_id,
            :is_hardcopy, :hardcopy_binding, :hardcopy_size, :hardcopy_print_edition,
            :has_softcopy, :softcopy_file_format, :softcopy_license_key,
            :non_book_type, :non_book_material, :non_book_brand,
            :category_list, :author_id_list,
            @new_product_id
        )
        """,
        {
            "name": payload.name,
            "description": payload.description,
            "price": payload.price,
            "stock_quantity": payload.stock_quantity,
            "tax_id_number": payload.tax_id_number,
            "product_type": payload.product_type,
            "isbn": payload.isbn,
            "publication_date": pub_date,
            "edition": payload.edition,
            "publisher_id": payload.publisher_id,
            "is_hardcopy": payload.is_hardcopy or False,
            "hardcopy_binding": payload.hardcopy_binding,
            "hardcopy_size": payload.hardcopy_size,
            "hardcopy_print_edition": payload.hardcopy_print_edition,
            "has_softcopy": payload.has_softcopy or False,
            "softcopy_file_format": payload.softcopy_file_format,
            "softcopy_license_key": payload.softcopy_license_key,
            "non_book_type": payload.non_book_type,
            "non_book_material": payload.non_book_material,
            "non_book_brand": payload.non_book_brand,
            "category_list": category_list,
            "author_id_list": author_id_list,
        }
    )
    
    # Get the output parameter
    row = fetch_one(db, "SELECT @new_product_id AS new_product_id", {})
    return int(row["new_product_id"])


def _call_sp_update_product_full(
    db: Session,
    product_id: int,
    payload: "UpsertProductRequest"
) -> None:
    """
    Call sp_update_product_full stored procedure.
    """
    # Convert lists to comma-separated strings
    category_list = ",".join(payload.categories) if payload.categories else ""
    author_id_list = ",".join(str(aid) for aid in payload.author_ids) if payload.author_ids else ""
    
    # Parse publication date
    pub_date = None
    if payload.publication_date:
        pub_date = date.fromisoformat(payload.publication_date)
    
    execute(
        db,
        """
        CALL sp_update_product_full(
            :product_id,
            :name, :description, :price, :stock_quantity, :tax_id_number, :product_type,
            :isbn, :publication_date, :edition, :publisher_id,
            :is_hardcopy, :hardcopy_binding, :hardcopy_size, :hardcopy_print_edition,
            :has_softcopy, :softcopy_file_format, :softcopy_license_key,
            :non_book_type, :non_book_material, :non_book_brand,
            :category_list, :author_id_list
        )
        """,
        {
            "product_id": product_id,
            "name": payload.name,
            "description": payload.description,
            "price": payload.price,
            "stock_quantity": payload.stock_quantity,
            "tax_id_number": payload.tax_id_number,
            "product_type": payload.product_type,
            "isbn": payload.isbn,
            "publication_date": pub_date,
            "edition": payload.edition,
            "publisher_id": payload.publisher_id,
            "is_hardcopy": payload.is_hardcopy or False,
            "hardcopy_binding": payload.hardcopy_binding,
            "hardcopy_size": payload.hardcopy_size,
            "hardcopy_print_edition": payload.hardcopy_print_edition,
            "has_softcopy": payload.has_softcopy or False,
            "softcopy_file_format": payload.softcopy_file_format,
            "softcopy_license_key": payload.softcopy_license_key,
            "non_book_type": payload.non_book_type,
            "non_book_material": payload.non_book_material,
            "non_book_brand": payload.non_book_brand,
            "category_list": category_list,
            "author_id_list": author_id_list,
        }
    )


def _call_sp_delete_product(db: Session, product_id: int) -> None:
    """
    Call sp_delete_product stored procedure.
    """
    execute(db, "CALL sp_delete_product(:product_id)", {"product_id": product_id})


def _build_admin_product(row: Mapping[str, object]) -> AdminProduct:
    """Build AdminProduct from stored procedure result row."""
    categories = str(row["category_names"]).split(",") if row["category_names"] else []
    authors = str(row["author_names"]).split(",") if row["author_names"] else []
    product_type = row.get("product_type")
    sold = row.get("sold_quantity") or 0
    # stock_status is now computed by the stored procedure
    status_label = row.get("stock_status", "ok")
    
    return AdminProduct(
        product_id=row["product_id"],
        name=row["name"],
        price=float(row["price"]),
        stock_quantity=row["stock_quantity"],
        product_type=product_type,
        publisher=row.get("publisher"),
        manufacturer=row.get("manufacturer"),
        tax_id_number=row.get("tax_id_number"),
        non_book_type=row.get("non_book_type"),
        non_book_brand=row.get("non_book_brand"),
        non_book_material=row.get("non_book_material"),
        categories=[c for c in categories if c and c != "None"],
        authors=[a for a in authors if a and a != "None"],
        stock_status=status_label,
        sold=int(sold),
    )


def _fetch_admin_product(db: Session, product_id: int) -> AdminProduct:
    """Fetch a single admin product by ID using stored procedure."""
    rows = _call_sp_get_admin_product_details(db, product_id=product_id)
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return _build_admin_product(rows[0])


def list_products(db: Session) -> List[AdminProduct]:
    """List all products using stored procedure."""
    rows = _call_sp_get_admin_product_details(db)
    return [_build_admin_product(row) for row in rows]


def list_books(db: Session) -> List[AdminProduct]:
    """List all books using stored procedure."""
    rows = _call_sp_get_admin_product_details(db, filter_type="book")
    return [_build_admin_product(row) for row in rows]


def list_non_books(db: Session) -> List[AdminProduct]:
    """List all non-books using stored procedure."""
    rows = _call_sp_get_admin_product_details(db, filter_type="non_book")
    return [_build_admin_product(row) for row in rows]


def create_product(db: Session, payload: UpsertProductRequest) -> AdminProduct:
    """
    Create a new product using sp_create_product_full stored procedure.
    All validation, business logic, and transaction management is handled in the stored procedure.
    """
    try:
        new_product_id = _call_sp_create_product_full(db, payload)
        return _fetch_admin_product(db, new_product_id)
    except Exception as e:
        error_msg = str(e)
        # Extract MySQL error message from the exception
        if "Product name is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Product name is required")
        elif "Price must be greater than 0" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Price must be greater than 0")
        elif "Stock quantity cannot be negative" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Stock quantity cannot be negative")
        elif "Manufacturer" in error_msg and "required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Manufacturer is required")
        elif "Manufacturer not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Manufacturer not found")
        elif "category is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one category is required")
        elif "ISBN is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ISBN is required for books")
        elif "Publisher is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publisher is required for books")
        elif "Publisher not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publisher not found")
        elif "author is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one author is required for books")
        elif "Author not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Author not found")
        elif "format" in error_msg.lower() and "required" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one format (Hardcopy or Softcopy) is required for books")
        elif "Print Edition is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Print Edition is required for Hardcopy format")
        elif "Size is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Size is required for Hardcopy format")
        elif "Binding Type is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Binding Type is required for Hardcopy format")
        elif "File Format is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File Format is required for Softcopy format")
        elif "License Key is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="License Key is required for Softcopy format")
        elif "Publication date cannot be in the future" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publication date cannot be in the future")
        elif "Brand is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Brand is required for non-books")
        elif "Material is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Material is required for non-books")
        elif "Invalid product type" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid product type")
        elif "Duplicate entry" in error_msg:
            if "name" in error_msg.lower():
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Product name already exists")
            elif "isbn" in error_msg.lower():
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ISBN already exists")
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Duplicate entry")
        else:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


def update_product(db: Session, product_id: int, payload: UpsertProductRequest) -> AdminProduct:
    """
    Update an existing product using sp_update_product_full stored procedure.
    All validation, business logic, and transaction management is handled in the stored procedure.
    """
    try:
        _call_sp_update_product_full(db, product_id, payload)
        return _fetch_admin_product(db, product_id)
    except Exception as e:
        error_msg = str(e)
        # Extract MySQL error message from the exception
        if "Product not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
        elif "Product name is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Product name is required")
        elif "Price must be greater than 0" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Price must be greater than 0")
        elif "Stock quantity cannot be negative" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Stock quantity cannot be negative")
        elif "Manufacturer" in error_msg and "required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Manufacturer is required")
        elif "Manufacturer not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Manufacturer not found")
        elif "category is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one category is required")
        elif "ISBN is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ISBN is required for books")
        elif "Publisher is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publisher is required for books")
        elif "Publisher not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publisher not found")
        elif "author is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one author is required for books")
        elif "Author not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Author not found")
        elif "format" in error_msg.lower() and "required" in error_msg.lower():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one format (Hardcopy or Softcopy) is required for books")
        elif "Print Edition is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Print Edition is required for Hardcopy format")
        elif "Size is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Size is required for Hardcopy format")
        elif "Binding Type is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Binding Type is required for Hardcopy format")
        elif "File Format is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File Format is required for Softcopy format")
        elif "License Key is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="License Key is required for Softcopy format")
        elif "Publication date cannot be in the future" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Publication date cannot be in the future")
        elif "Brand is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Brand is required for non-books")
        elif "Material is required" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Material is required for non-books")
        elif "Invalid product type" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid product type")
        elif "Duplicate entry" in error_msg:
            if "name" in error_msg.lower():
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Product name already exists")
            elif "isbn" in error_msg.lower():
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="ISBN already exists")
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Duplicate entry")
        else:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


def delete_product(db: Session, product_id: int, force: bool = False) -> None:
    """
    Delete a product using sp_delete_product stored procedure.
    CASCADE in schema handles child table cleanup.
    Transaction is managed by the stored procedure.
    
    If force=False and product is in orders, raise an error with order info.
    If force=True, delete anyway (CASCADE will remove order_product records).
    """
    # Check if product is in any orders
    order_check = fetch_all(
        db,
        """
        SELECT DISTINCT op.order_id 
        FROM order_product op 
        WHERE op.product_id = :product_id
        ORDER BY op.order_id
        LIMIT 10
        """,
        {"product_id": product_id}
    )
    
    if order_check and not force:
        order_ids = [str(row["order_id"]) for row in order_check]
        order_list = ", ".join(order_ids)
        if len(order_check) >= 10:
            order_list += "..."
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Product is in orders #{order_list}"
        )
    
    try:
        _call_sp_delete_product(db, product_id)
    except Exception as e:
        error_msg = str(e)
        if "Product not found" in error_msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
        elif "Invalid product_id" in error_msg:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid product_id")
        else:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# =============================================================================
# PRODUCT QUERY FUNCTIONS (filtering/sorting/searching)
# =============================================================================

def query_books(db: Session, params: ProductQueryParams) -> List[dict]:
    """
    Query books with filtering, searching, and sorting.
    Uses sp_search_books stored procedure - ALL logic handled in SQL.
    """
    rows = _call_sp_search_books(
        db,
        search=params.search,
        category=params.category,
        stock_filter=params.stock_filter,
        sort_by=params.sort_by,
        sort_dir=params.sort_dir
    )
    return [_build_query_product_dict(row) for row in rows]


def query_non_books(db: Session, params: ProductQueryParams) -> List[dict]:
    """
    Query non-books with filtering, searching, and sorting.
    ALL logic handled in SQL/backend.
    """
    where_clauses = ["nb.product_id IS NOT NULL"]
    query_params = {}
    
    if params.search:
        where_clauses.append("LOWER(p.name) LIKE LOWER(:search)")
        query_params["search"] = f"%{params.search}%"
    
    if params.category:
        where_clauses.append("""
            EXISTS (
                SELECT 1 FROM product_category pc2 
                WHERE pc2.product_id = p.product_id 
                AND LOWER(pc2.category) LIKE LOWER(:category)
            )
        """)
        query_params["category"] = f"%{params.category}%"
    
    stock_filter_sql = ""
    if params.stock_filter == 'in':
        stock_filter_sql = "HAVING stock_status NOT IN ('out_of_stock', 'low_stock')"
    elif params.stock_filter == 'low':
        stock_filter_sql = "HAVING stock_status = 'low_stock'"
    elif params.stock_filter == 'out':
        stock_filter_sql = "HAVING stock_status = 'out_of_stock'"
    
    sort_column = {
        'name': 'p.name',
        'price': 'p.price',
        'stock': 'p.stock_quantity',
        'sold': 'sold_quantity'
    }.get(params.sort_by, 'p.name')
    
    sort_direction = 'DESC' if params.sort_dir == 'desc' else 'ASC'
    
    sql = f"""
        SELECT
            p.product_id,
            p.name,
            p.price,
            p.stock_quantity,
            p.tax_id_number,
            'non_book' AS product_type,
            m.company_name AS manufacturer,
            nb.item_type AS non_book_type,
            nb.material AS non_book_material,
            nb.brand AS non_book_brand,
            GROUP_CONCAT(DISTINCT pc.category) AS category_names,
            COALESCE(get_sold_a_product_type(p.product_id), 0) AS sold_quantity,
            CASE
                WHEN p.stock_quantity = 0 THEN 'out_of_stock'
                WHEN p.stock_quantity < 10 THEN 'low_stock'
                ELSE 'ok'
            END AS stock_status,
            CONCAT(FORMAT(p.price, 0), ' ₫') AS price_formatted
        FROM product p
        JOIN non_book nb ON nb.product_id = p.product_id
        LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
        LEFT JOIN product_category pc ON pc.product_id = p.product_id
        WHERE {' AND '.join(where_clauses)}
        GROUP BY p.product_id, p.name, p.price, p.stock_quantity, p.tax_id_number,
                 m.company_name, nb.item_type, nb.material, nb.brand
        {stock_filter_sql}
        ORDER BY {sort_column} {sort_direction}
    """
    
    rows = fetch_all(db, sql, query_params)
    return [_build_query_product_dict(row) for row in rows]


def _build_query_product_dict(row: dict) -> dict:
    """Build a product dictionary with all necessary fields for query results"""
    categories = str(row.get("category_names") or "").split(",") if row.get("category_names") else []
    authors = str(row.get("author_names") or "").split(",") if row.get("author_names") else []
    author_ids_str = str(row.get("author_ids") or "").split(",") if row.get("author_ids") else []
    author_ids = [int(aid) for aid in author_ids_str if aid and aid.isdigit()]
    
    result = {
        "productId": row["product_id"],
        "name": row["name"],
        "description": row.get("description") or "",
        "price": float(row["price"]),
        "priceFormatted": format_currency_vnd(float(row["price"])),
        "stockQuantity": row["stock_quantity"],
        "productType": row.get("product_type"),
        "publisher": row.get("publisher"),
        "publisherId": row.get("publisher_id"),
        "manufacturer": row.get("manufacturer"),
        "taxIdNumber": row.get("tax_id_number"),
        "isbn": row.get("isbn") or "",
        "publicationDate": str(row.get("publication_date") or "") if row.get("publication_date") else "",
        "edition": row.get("edition") or "",
        "nonBookType": row.get("non_book_type"),
        "nonBookBrand": row.get("non_book_brand"),
        "nonBookMaterial": row.get("non_book_material"),
        "categories": [c for c in categories if c and c != "None"],
        "authors": [a for a in authors if a and a != "None"],
        "authorIds": author_ids,
        "stockStatus": row.get("stock_status", "ok"),
        "sold": int(row.get("sold_quantity") or 0),
    }
    
    # Add hardcopy info if available
    if row.get("has_hardcopy"):
        result["hasHardcopy"] = True
        result["hardcopyPrintEdition"] = row.get("hardcopy_print_edition")
        result["hardcopySize"] = row.get("hardcopy_size")
        result["hardcopyBinding"] = row.get("hardcopy_binding")
    else:
        result["hasHardcopy"] = False
    
    # Add softcopy info if available
    if row.get("has_softcopy"):
        result["hasSoftcopy"] = True
        result["softcopyFileFormat"] = row.get("softcopy_file_format")
        result["softcopyLicenseKey"] = row.get("softcopy_license_key")
    else:
        result["hasSoftcopy"] = False
    
    return result
