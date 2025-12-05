USE bookstream;

/* ============================================================
   1) sp_get_young_customers
      - Filter customers younger than min_age
      - Uses func_calculate_age(birthdate)
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_get_young_customers $$
CREATE PROCEDURE sp_get_young_customers(IN min_age INT)
BEGIN
    -- Validate input
    IF min_age IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'min_age cannot be NULL';
    ELSEIF min_age < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'min_age cannot be negative';
    END IF;

    SELECT
        c.customer_id,
        c.full_name,
        c.email,
        func_calculate_age(c.customer_id) AS current_age
    FROM customer c
    HAVING current_age < min_age
    ORDER BY current_age ASC;
END$$
DELIMITER ;


/* ============================================================
   2) sp_complete_order
      - Safely complete an order (deduct stock + update status)
      - Validates order_id and existence
      - EXIT HANDLER to ROLLBACK on SQL errors
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_complete_order $$
CREATE PROCEDURE sp_complete_order(IN p_order_id BIGINT)
BEGIN
    DECLARE v_current_status VARCHAR(20);
    DECLARE v_order_exists   INT DEFAULT 0;

    -- Rollback if any SQL error occurs after START TRANSACTION
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
    END;

    -- 0. Validate input
    IF p_order_id IS NULL OR p_order_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid order_id.';
    END IF;

    -- 1. Check order existence
    SELECT COUNT(*)
    INTO v_order_exists
    FROM customer_order
    WHERE order_id = p_order_id;

    IF v_order_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Order not found.';
    END IF;

    -- 2. Check current status
    SELECT order_status
    INTO v_current_status
    FROM customer_order
    WHERE order_id = p_order_id;

    -- Only allow complete if currently Pending / Processing
    IF v_current_status = 'Completed' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Order is already completed.';
    ELSEIF v_current_status = 'Cancelled' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Cannot complete a cancelled order.';
    END IF;

    -- 3. START TRANSACTION (all-or-nothing)
    START TRANSACTION;

    -- A. Deduct Stock (will fail if stock < 0 due to constraint)
    UPDATE product p
    JOIN order_product op ON p.product_id = op.product_id
    SET p.stock_quantity = p.stock_quantity - op.quantity
    WHERE op.order_id = p_order_id;

    -- B. Update Order Status
    UPDATE customer_order
    SET order_status = 'Completed'
    WHERE order_id = p_order_id;

    -- 4. Commit the changes
    COMMIT;
END$$
DELIMITER ;


/* ============================================================
   3) sp_manager_sales_summary
      - Sales report by product within a date range
      - gross_revenue: total quantity * price (before discount)
      - associated_net_revenue: payment.total_amount for Completed orders containing the product
        (after voucher, at order level)
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_manager_sales_summary $$
CREATE PROCEDURE sp_manager_sales_summary(
    IN p_start_date  DATE,
    IN p_end_date    DATE,
    IN p_min_revenue DECIMAL(12,2)
)
BEGIN
    -- Validate input
    IF p_start_date IS NULL OR p_end_date IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Start date and end date cannot be NULL';
    END IF;

    IF p_start_date > p_end_date THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Start date cannot be later than end date';
    END IF;

    IF p_min_revenue IS NULL OR p_min_revenue < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Minimum revenue must be non-negative';
    END IF;

    /*
      Ý nghĩa các cột:
      - gross_revenue: tổng quantity * price (trước giảm giá)
      - associated_net_revenue: doanh thu sau voucher đã
        phân bổ xuống từng product theo tỷ lệ gross của product
        trong từng order.
    */
    SELECT
        p.product_id,
        p.name AS product_name,
        COUNT(DISTINCT co.order_id)          AS total_orders,
        SUM(op.quantity)                     AS total_quantity,
        SUM(op.quantity * p.price)           AS gross_revenue,
        -- Doanh thu ròng (sau voucher) phân bổ theo product
        SUM(
            CASE
                WHEN ot.order_subtotal > 0 THEN
                    (op.quantity * p.price) * (pay.total_amount / ot.order_subtotal)
                ELSE 0
            END
        ) AS associated_net_revenue
    FROM customer_order AS co
    JOIN order_product  AS op   ON co.order_id  = op.order_id
    JOIN product        AS p    ON p.product_id = op.product_id
    JOIN payment        AS pay  ON pay.order_id = co.order_id
    -- Tính subtotal cho từng order để phân bổ discount
    JOIN (
        SELECT
            op2.order_id,
            SUM(op2.quantity * p2.price) AS order_subtotal
        FROM order_product op2
        JOIN product p2 ON p2.product_id = op2.product_id
        GROUP BY op2.order_id
    ) AS ot ON ot.order_id = co.order_id
    WHERE pay.status = 'Completed'
      AND co.order_status = 'Completed'
      AND DATE(co.order_date) BETWEEN p_start_date AND p_end_date
    GROUP BY p.product_id, p.name
    HAVING gross_revenue >= p_min_revenue
    ORDER BY gross_revenue DESC;
END$$
DELIMITER ;



/* ============================================================
   4) sp_manager_customer_segmentation
      - Segment customers by total spending & order count
      - Uses payment.total_amount (after voucher)
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_manager_customer_segmentation $$
CREATE PROCEDURE sp_manager_customer_segmentation(
    IN p_start_date DATE,
    IN p_end_date   DATE,
    IN p_min_total  DECIMAL(12,2),
    IN p_min_orders INT
)
BEGIN
    -- Validate input
    IF p_start_date IS NULL OR p_end_date IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Start date and end date cannot be NULL';
    END IF;

    IF p_start_date > p_end_date THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Start date cannot be later than end date';
    END IF;

    IF p_min_total IS NULL OR p_min_total < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Minimum total spending must be non-negative';
    END IF;

    IF p_min_orders IS NULL OR p_min_orders < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Minimum number of orders must be non-negative';
    END IF;

    SELECT
        c.customer_id,
        c.full_name,
        c.email,
        COUNT(DISTINCT co.order_id) AS order_count,
        SUM(pay.total_amount)       AS total_spent,
        CASE
            WHEN SUM(pay.total_amount) >= 1000000 THEN 'Gold'
            WHEN SUM(pay.total_amount) >= 200000  THEN 'Silver'
            ELSE 'Bronze'
        END AS segment
    FROM customer       AS c
    JOIN customer_order AS co  ON co.customer_id = c.customer_id
    JOIN payment        AS pay ON pay.order_id   = co.order_id
    WHERE pay.status = 'Completed'
      AND co.order_status = 'Completed'
      AND DATE(co.order_date) BETWEEN p_start_date AND p_end_date
    GROUP BY c.customer_id, c.full_name, c.email
    HAVING order_count >= p_min_orders
       AND total_spent  >= p_min_total
    ORDER BY total_spent DESC;
END$$
DELIMITER ;

DELIMITER $$
DROP PROCEDURE IF EXISTS sp_get_top_n_best_selling_products $$

CREATE PROCEDURE sp_get_top_n_best_selling_products(IN in_limit INT)
BEGIN
    SELECT 
        p.product_id, 
        p.name, 
        COALESCE(SUM(op.quantity), 0) AS quantity
    FROM order_product op
    JOIN product p ON p.product_id = op.product_id
    JOIN customer_order co ON co.order_id = op.order_id
    JOIN payment pay ON pay.order_id = co.order_id
    WHERE pay.status = 'Completed'
    GROUP BY p.product_id
    ORDER BY quantity DESC
    -- Use the input parameter here
    LIMIT in_limit;
END$$
DELIMITER ;


/* ============================================================
   6) sp_get_admin_product_details
      - Get product details for admin
      - Replacement for: list_products, list_books, list_non_books, _fetch_admin_product
      - Logic:
        + If p_product_id provided -> return that product only
        + If p_filter_type = 'book' -> return books only
        + If p_filter_type = 'non_book' -> return non-books only
        + If both NULL -> return all
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_get_admin_product_details $$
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
        -- If p_product_id provided, filter by product_id
        (p_product_id IS NULL OR p.product_id = p_product_id)
        -- If p_filter_type = 'book', only include books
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
END$$
DELIMITER ;


/* ============================================================
   7) sp_search_books
      - Search and filter books for admin
      - Replaces: query_books in Python
      - Supports: Search, Category Filter, Stock Filter, Sorting
      - Parameters:
        + p_search: filter by product name (LIKE)
        + p_category: filter by category (LIKE)
        + p_stock_filter: 'in' (in stock), 'low' (low stock), 'out' (out of stock), NULL (all)
        + p_sort_by: 'name', 'price', 'stock', 'sold'
        + p_sort_dir: 'asc' or 'desc'
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_search_books $$
CREATE PROCEDURE sp_search_books(
    IN p_search VARCHAR(255),
    IN p_category VARCHAR(100),
    IN p_stock_filter VARCHAR(10),
    IN p_sort_by VARCHAR(20),
    IN p_sort_dir VARCHAR(4)
)
BEGIN
    -- Create temp table to hold results before applying stock filter
    DROP TEMPORARY TABLE IF EXISTS temp_books;
    
    CREATE TEMPORARY TABLE temp_books AS
    SELECT
        p.product_id,
        p.name,
        p.description,
        p.price,
        p.stock_quantity,
        p.tax_id_number,
        'book' AS product_type,
        b.isbn,
        b.publication_date,
        b.publisher_id,
        b.edition,
        pub.name AS publisher,
        m.company_name AS manufacturer,
        GROUP_CONCAT(DISTINCT pc.category) AS category_names,
        GROUP_CONCAT(DISTINCT a.full_name) AS author_names,
        GROUP_CONCAT(DISTINCT a.author_id) AS author_ids,
        COALESCE(get_sold_a_product_type(p.product_id), 0) AS sold_quantity,
        CASE
            WHEN p.stock_quantity = 0 THEN 'out_of_stock'
            WHEN p.stock_quantity < 10 THEN 'low_stock'
            ELSE 'ok'
        END AS stock_status,
        CONCAT(FORMAT(p.price, 0), ' ₫') AS price_formatted,
        -- Hardcopy info
        CASE WHEN hc.product_id IS NOT NULL THEN 1 ELSE 0 END AS has_hardcopy,
        hc.print_edition AS hardcopy_print_edition,
        hc.size AS hardcopy_size,
        hc.binding_type AS hardcopy_binding,
        -- Softcopy info
        CASE WHEN sc.product_id IS NOT NULL THEN 1 ELSE 0 END AS has_softcopy,
        sc.file_format AS softcopy_file_format,
        sc.license_key AS softcopy_license_key
    FROM product p
    JOIN book b ON b.product_id = p.product_id
    LEFT JOIN publisher pub ON pub.publisher_id = b.publisher_id
    LEFT JOIN manufacturer m ON m.tax_id_number = p.tax_id_number
    LEFT JOIN product_category pc ON pc.product_id = p.product_id
    LEFT JOIN book_author ba ON ba.product_id = p.product_id
    LEFT JOIN authors a ON a.author_id = ba.author_id
    LEFT JOIN hardcopy hc ON hc.product_id = p.product_id
    LEFT JOIN softcopy sc ON sc.product_id = p.product_id
    WHERE
        -- Search filter (use COLLATE to avoid collation mismatch)
        (p_search IS NULL OR p_search = '' OR LOWER(p.name) LIKE LOWER(CONCAT('%', p_search, '%')) COLLATE utf8mb4_unicode_ci)
        -- Category filter
        AND (p_category IS NULL OR p_category = '' OR EXISTS (
            SELECT 1 FROM product_category pc2 
            WHERE pc2.product_id = p.product_id 
            AND LOWER(pc2.category) LIKE LOWER(CONCAT('%', p_category, '%')) COLLATE utf8mb4_unicode_ci
        ))
    GROUP BY 
        p.product_id, p.name, p.description, p.price, p.stock_quantity, p.tax_id_number,
        b.isbn, b.publication_date, b.publisher_id, b.edition,
        pub.name, m.company_name, 
        hc.product_id, hc.print_edition, hc.size, hc.binding_type,
        sc.product_id, sc.file_format, sc.license_key;

    -- Return results with stock filter and sorting
    -- Use prepared statement to handle dynamic ORDER BY
    SET @sql = 'SELECT * FROM temp_books WHERE 1=1';
    
    -- Apply stock filter
    IF p_stock_filter = 'in' THEN
        SET @sql = CONCAT(@sql, ' AND stock_status NOT IN (''out_of_stock'', ''low_stock'')');
    ELSEIF p_stock_filter = 'low' THEN
        SET @sql = CONCAT(@sql, ' AND stock_status = ''low_stock''');
    ELSEIF p_stock_filter = 'out' THEN
        SET @sql = CONCAT(@sql, ' AND stock_status = ''out_of_stock''');
    END IF;
    
    -- Apply sorting
    SET @sort_col = CASE 
        WHEN p_sort_by = 'price' THEN 'price'
        WHEN p_sort_by = 'stock' THEN 'stock_quantity'
        WHEN p_sort_by = 'sold' THEN 'sold_quantity'
        ELSE 'name'
    END;
    
    SET @sort_direction = CASE 
        WHEN LOWER(p_sort_dir) = 'desc' THEN 'DESC'
        ELSE 'ASC'
    END;
    
    SET @sql = CONCAT(@sql, ' ORDER BY ', @sort_col, ' ', @sort_direction);
    
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
    
    -- Cleanup
    DROP TEMPORARY TABLE IF EXISTS temp_books;
END$$
DELIMITER ;


/* ============================================================
   8) sp_list_orders
      - List orders with filter, search, sort
      - Replaces: list_orders, query_orders in Python
      - Parameters:
        + p_search: by customer name, order_id, email
        + p_status_filter: 'Pending', 'Processing', 'Completed', 'Cancelled', NULL (all)
        + p_sort_by: 'orderId', 'orderDate', 'total', 'customerName'
        + p_sort_dir: 'asc' or 'desc'
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_list_orders $$
CREATE PROCEDURE sp_list_orders(
    IN p_search VARCHAR(255),
    IN p_status_filter VARCHAR(20),
    IN p_sort_by VARCHAR(20),
    IN p_sort_dir VARCHAR(4)
)
BEGIN
    -- Create temp table to store results
    DROP TEMPORARY TABLE IF EXISTS temp_orders;
    
    CREATE TEMPORARY TABLE temp_orders AS
    SELECT 
        co.order_id,
        co.order_status,
        co.order_date,
        co.customer_id,
        c.full_name AS customer_name,
        c.email AS customer_email,
        c.default_address AS customer_address,
        COALESCE(func_calculate_order_total(co.order_id), 0) AS order_total,
        py.status AS payment_status,
        py.transaction_reference AS payment_reference,
        CASE 
            WHEN EXISTS (SELECT 1 FROM online_payment WHERE payment_id = py.payment_id) THEN 'Online Payment' 
            WHEN EXISTS (SELECT 1 FROM in_person_payment WHERE payment_id = py.payment_id) THEN 'In-person'
            ELSE NULL
        END AS payment_method,
        sr.address AS shipping_address,
        sr.method AS shipping_method,
        sr.status AS shipping_status,
        (SELECT SUM(op.quantity) FROM order_product op WHERE op.order_id = co.order_id) AS item_count,
        v.code AS voucher_code,
        v.discount_percentage AS voucher_discount
    FROM customer_order co
    LEFT JOIN customer c ON c.customer_id = co.customer_id
    LEFT JOIN payment py ON py.order_id = co.order_id
    LEFT JOIN shipping_record sr ON sr.order_id = co.order_id
    LEFT JOIN voucher v ON v.voucher_id = co.voucher_id
    WHERE
        -- Search filter (use COLLATE to avoid collation mismatch)
        (p_search IS NULL OR p_search = '' 
         OR LOWER(c.full_name) LIKE LOWER(CONCAT('%', p_search, '%')) COLLATE utf8mb4_unicode_ci
         OR CAST(co.order_id AS CHAR) LIKE CONCAT('%', p_search, '%') COLLATE utf8mb4_unicode_ci
         OR LOWER(c.email) LIKE LOWER(CONCAT('%', p_search, '%')) COLLATE utf8mb4_unicode_ci)
        -- Status filter
        AND (p_status_filter IS NULL OR p_status_filter = '' OR p_status_filter = 'all'
             OR co.order_status = p_status_filter COLLATE utf8mb4_unicode_ci);

    -- Dynamic ORDER BY with prepared statement
    SET @sql = 'SELECT * FROM temp_orders';
    
    SET @sort_col = CASE 
        WHEN p_sort_by = 'orderDate' THEN 'order_date'
        WHEN p_sort_by = 'total' THEN 'order_total'
        WHEN p_sort_by = 'customerName' THEN 'customer_name'
        ELSE 'order_id'
    END;
    
    SET @sort_direction = CASE 
        WHEN LOWER(p_sort_dir) = 'asc' THEN 'ASC'
        ELSE 'DESC'
    END;
    
    SET @sql = CONCAT(@sql, ' ORDER BY ', @sort_col, ' ', @sort_direction);
    
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
    
    DROP TEMPORARY TABLE IF EXISTS temp_orders;
END$$
DELIMITER ;


/* ============================================================
   9) sp_get_order_details
      - Get order details by order_id
      - Replaces: get_order_by_id in Python
      - Returns order, customer, payment, shipping info
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_get_order_details $$
CREATE PROCEDURE sp_get_order_details(IN p_order_id BIGINT)
BEGIN
    -- Validate input
    IF p_order_id IS NULL OR p_order_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid order_id';
    END IF;

    -- Return main order info
    SELECT 
        co.order_id,
        co.order_status,
        co.order_date,
        co.customer_id,
        c.full_name AS customer_name,
        c.email AS customer_email,
        c.default_address AS customer_address,
        COALESCE(func_calculate_order_total(co.order_id), 0) AS order_total,
        py.payment_id,
        py.status AS payment_status,
        py.transaction_reference AS payment_reference,
        CASE 
            WHEN EXISTS (SELECT 1 FROM online_payment WHERE payment_id = py.payment_id) THEN 'Online Payment' 
            WHEN EXISTS (SELECT 1 FROM in_person_payment WHERE payment_id = py.payment_id) THEN 'In-person'
            ELSE NULL
        END AS payment_method,
        sr.address AS shipping_address,
        sr.method AS shipping_method,
        sr.status AS shipping_status,
        sr.company_name AS shipping_company,
        sr.start_delivery_date,
        sr.arrival_date,
        v.voucher_id,
        v.code AS voucher_code,
        v.discount_percentage
    FROM customer_order co
    LEFT JOIN customer c ON c.customer_id = co.customer_id
    LEFT JOIN payment py ON py.order_id = co.order_id
    LEFT JOIN shipping_record sr ON sr.order_id = co.order_id
    LEFT JOIN voucher v ON v.voucher_id = co.voucher_id
    WHERE co.order_id = p_order_id;
END$$
DELIMITER ;


/* ============================================================
   10) sp_get_order_items
       - Get line items for an order
       - Use together with sp_get_order_details
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_get_order_items $$
CREATE PROCEDURE sp_get_order_items(IN p_order_id BIGINT)
BEGIN
    SELECT 
        op.product_id,
        op.quantity,
        p.name,
        p.price,
        (op.quantity * p.price) AS line_total
    FROM order_product op
    LEFT JOIN product p ON p.product_id = op.product_id
    WHERE op.order_id = p_order_id;
END$$
DELIMITER ;


/* ============================================================
   11) sp_update_order_status
       - Update order status
       - Replaces: update_order_status in Python
       - Auto-updates payment status accordingly
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_update_order_status $$
CREATE PROCEDURE sp_update_order_status(
    IN p_order_id BIGINT,
    IN p_new_status VARCHAR(20)
)
BEGIN
    DECLARE v_order_exists INT DEFAULT 0;
    DECLARE v_normalized_status VARCHAR(20);
    
    -- Exit handler for errors - rollback transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- Validate input
    IF p_order_id IS NULL OR p_order_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid order_id';
    END IF;
    
    -- Normalize status (Title case)
    SET v_normalized_status = CONCAT(UPPER(LEFT(p_new_status, 1)), LOWER(SUBSTRING(p_new_status, 2)));
    
    -- Validate status value
    IF v_normalized_status NOT IN ('Pending', 'Processing', 'Completed', 'Cancelled') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid status. Must be: Pending, Processing, Completed, or Cancelled';
    END IF;
    
    -- Check order exists
    SELECT COUNT(*) INTO v_order_exists
    FROM customer_order
    WHERE order_id = p_order_id;
    
    IF v_order_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Order not found';
    END IF;
    
    -- Start transaction
    START TRANSACTION;
    
    -- Update order status
    UPDATE customer_order 
    SET order_status = v_normalized_status
    WHERE order_id = p_order_id;
    
    -- Update payment status accordingly
    UPDATE payment
    SET status = CASE
        WHEN v_normalized_status = 'Cancelled' THEN 'Failed'
        WHEN v_normalized_status = 'Completed' THEN 'Completed'
        ELSE status
    END
    WHERE order_id = p_order_id;
    
    COMMIT;
    
    -- Return updated order info
    SELECT 
        co.order_id,
        co.order_status,
        co.order_date,
        c.full_name AS customer_name,
        c.email AS customer_email,
        py.status AS payment_status
    FROM customer_order co
    LEFT JOIN customer c ON c.customer_id = co.customer_id
    LEFT JOIN payment py ON py.order_id = co.order_id
    WHERE co.order_id = p_order_id;
END$$
DELIMITER ;


/* ============================================================
   12) sp_calculate_order_totals
       - Calculate order totals with voucher
       - Replaces: calculate_order_totals in Python
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_calculate_order_totals $$
CREATE PROCEDURE sp_calculate_order_totals(
    IN p_voucher_id BIGINT,
    IN p_product_ids TEXT,
    IN p_quantities TEXT
)
BEGIN
    DECLARE v_subtotal DECIMAL(12,2) DEFAULT 0;
    DECLARE v_discount_percentage DECIMAL(5,2) DEFAULT 0;
    DECLARE v_discount_amount DECIMAL(12,2) DEFAULT 0;
    DECLARE v_total DECIMAL(12,2) DEFAULT 0;
    DECLARE v_voucher_code VARCHAR(50) DEFAULT NULL;
    DECLARE v_item_count INT DEFAULT 0;
    DECLARE v_unit_count INT DEFAULT 0;
    
    -- Create temp table from product list
    DROP TEMPORARY TABLE IF EXISTS temp_items;
    CREATE TEMPORARY TABLE temp_items (
        product_id BIGINT,
        quantity INT
    );
    
    -- Parse product_ids and quantities (comma-separated)
    SET @i = 1;
    SET @prod_list = p_product_ids;
    SET @qty_list = p_quantities;
    
    WHILE LENGTH(@prod_list) > 0 DO
        SET @prod_id = SUBSTRING_INDEX(@prod_list, ',', 1);
        SET @qty = SUBSTRING_INDEX(@qty_list, ',', 1);
        
        IF @prod_id != '' AND @qty != '' THEN
            INSERT INTO temp_items VALUES (CAST(@prod_id AS UNSIGNED), CAST(@qty AS UNSIGNED));
        END IF;
        
        IF LOCATE(',', @prod_list) > 0 THEN
            SET @prod_list = SUBSTRING(@prod_list, LOCATE(',', @prod_list) + 1);
            SET @qty_list = SUBSTRING(@qty_list, LOCATE(',', @qty_list) + 1);
        ELSE
            SET @prod_list = '';
            SET @qty_list = '';
        END IF;
    END WHILE;
    
    -- Calculate subtotal
    SELECT 
        COALESCE(SUM(p.price * ti.quantity), 0),
        COUNT(*),
        COALESCE(SUM(ti.quantity), 0)
    INTO v_subtotal, v_item_count, v_unit_count
    FROM temp_items ti
    JOIN product p ON p.product_id = ti.product_id;
    
    -- Get voucher discount if valid
    IF p_voucher_id IS NOT NULL THEN
        SELECT code, discount_percentage 
        INTO v_voucher_code, v_discount_percentage
        FROM voucher 
        WHERE voucher_id = p_voucher_id AND expiration_date >= CURDATE();
        
        IF v_discount_percentage IS NOT NULL THEN
            SET v_discount_amount = v_subtotal * (v_discount_percentage / 100);
        END IF;
    END IF;
    
    SET v_total = v_subtotal - v_discount_amount;
    
    -- Return results
    SELECT 
        v_subtotal AS subtotal,
        v_discount_amount AS discount_amount,
        v_discount_percentage AS discount_percentage,
        v_total AS total,
        v_item_count AS item_count,
        v_unit_count AS unit_count,
        v_voucher_code AS voucher_code;
    
    DROP TEMPORARY TABLE IF EXISTS temp_items;
END$$
DELIMITER ;


/* ============================================================
   13) sp_create_product_full
       - Create a new product (book or non-book) with full details
       - Replaces: create_product, _apply_categories, _apply_authors in Python
       - Parameters:
         + Common: name, description, price, stock_quantity, tax_id_number, product_type
         + Book: isbn, publication_date, edition, publisher_id
         + Hardcopy: is_hardcopy flag, binding_type, size, print_edition
         + Softcopy: has_softcopy flag, file_format, license_key
         + Non-book: item_type, material, brand
         + Lists: p_category_list, p_author_id_list (comma-separated)
       - Uses Transaction with EXIT HANDLER for ROLLBACK
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_create_product_full $$
CREATE PROCEDURE sp_create_product_full(
    -- Common product fields
    IN p_name VARCHAR(255),
    IN p_description TEXT,
    IN p_price DECIMAL(12,2),
    IN p_stock_quantity INT,
    IN p_tax_id_number VARCHAR(20),
    IN p_product_type VARCHAR(20),
    -- Book-specific fields
    IN p_isbn VARCHAR(20),
    IN p_publication_date DATE,
    IN p_edition VARCHAR(50),
    IN p_publisher_id INT,
    -- Hardcopy fields
    IN p_is_hardcopy BOOLEAN,
    IN p_hardcopy_binding VARCHAR(50),
    IN p_hardcopy_size VARCHAR(50),
    IN p_hardcopy_print_edition VARCHAR(100),
    -- Softcopy fields
    IN p_has_softcopy BOOLEAN,
    IN p_softcopy_file_format VARCHAR(50),
    IN p_softcopy_license_key VARCHAR(100),
    -- Non-book fields
    IN p_non_book_type VARCHAR(100),
    IN p_non_book_material VARCHAR(100),
    IN p_non_book_brand VARCHAR(100),
    -- Lists (comma-separated)
    IN p_category_list TEXT,
    IN p_author_id_list TEXT,
    -- Output
    OUT p_new_product_id BIGINT
)
BEGIN
    DECLARE v_manufacturer_exists INT DEFAULT 0;
    DECLARE v_publisher_exists INT DEFAULT 0;
    DECLARE v_author_id INT;
    DECLARE v_category VARCHAR(100);
    DECLARE v_pos INT;
    DECLARE v_remaining_authors TEXT;
    DECLARE v_remaining_categories TEXT;
    DECLARE v_author_exists INT;
    
    -- Exit handler for errors - rollback transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- ========== VALIDATIONS ==========
    
    -- Validate required fields
    IF p_name IS NULL OR TRIM(p_name) = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Product name is required';
    END IF;
    
    -- Validate price > 0
    IF p_price IS NULL OR p_price <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Price must be greater than 0';
    END IF;
    
    -- Validate stock >= 0
    IF p_stock_quantity IS NULL OR p_stock_quantity < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Stock quantity cannot be negative';
    END IF;
    
    -- Validate manufacturer exists
    IF p_tax_id_number IS NULL OR TRIM(p_tax_id_number) = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Manufacturer (tax_id_number) is required';
    END IF;
    
    SELECT COUNT(*) INTO v_manufacturer_exists
    FROM manufacturer WHERE tax_id_number = p_tax_id_number;
    
    IF v_manufacturer_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Manufacturer not found';
    END IF;
    
    -- Validate categories
    IF p_category_list IS NULL OR TRIM(p_category_list) = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'At least one category is required';
    END IF;
    
    -- Product type specific validations
    IF p_product_type = 'book' THEN
        -- Validate ISBN
        IF p_isbn IS NULL OR TRIM(p_isbn) = '' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'ISBN is required for books';
        END IF;
        
        -- Validate publisher
        IF p_publisher_id IS NULL THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Publisher is required for books';
        END IF;
        
        SELECT COUNT(*) INTO v_publisher_exists
        FROM publisher WHERE publisher_id = p_publisher_id;
        
        IF v_publisher_exists = 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Publisher not found';
        END IF;
        
        -- Validate at least one author
        IF p_author_id_list IS NULL OR TRIM(p_author_id_list) = '' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'At least one author is required for books';
        END IF;
        
        -- Validate at least one format
        IF (p_is_hardcopy IS NULL OR p_is_hardcopy = FALSE) 
           AND (p_has_softcopy IS NULL OR p_has_softcopy = FALSE) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'At least one format (Hardcopy or Softcopy) is required for books';
        END IF;
        
        -- Validate hardcopy fields if enabled
        IF p_is_hardcopy = TRUE THEN
            IF p_hardcopy_print_edition IS NULL OR TRIM(p_hardcopy_print_edition) = '' THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Print Edition is required for Hardcopy format';
            END IF;
            IF p_hardcopy_size IS NULL OR TRIM(p_hardcopy_size) = '' THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Size is required for Hardcopy format';
            END IF;
            IF p_hardcopy_binding IS NULL OR TRIM(p_hardcopy_binding) = '' THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Binding Type is required for Hardcopy format';
            END IF;
        END IF;
        
        -- Validate softcopy fields if enabled
        IF p_has_softcopy = TRUE THEN
            IF p_softcopy_file_format IS NULL OR TRIM(p_softcopy_file_format) = '' THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'File Format is required for Softcopy format';
            END IF;
            IF p_softcopy_license_key IS NULL OR TRIM(p_softcopy_license_key) = '' THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'License Key is required for Softcopy format';
            END IF;
        END IF;
        
        -- Validate publication date is required for books
        IF p_publication_date IS NULL THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Publication date is required for books';
        END IF;
        
        -- Validate publication date not in future
        IF p_publication_date > CURDATE() THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Publication date cannot be in the future';
        END IF;
        
    ELSEIF p_product_type = 'non_book' THEN
        -- Validate non-book required fields
        IF p_non_book_brand IS NULL OR TRIM(p_non_book_brand) = '' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Brand is required for non-books';
        END IF;
        IF p_non_book_material IS NULL OR TRIM(p_non_book_material) = '' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Material is required for non-books';
        END IF;
    ELSE
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid product type. Must be "book" or "non_book"';
    END IF;
    
    -- ========== START TRANSACTION ==========
    START TRANSACTION;
    
    -- 1. Insert into product table
    INSERT INTO product (name, description, price, stock_quantity, tax_id_number)
    VALUES (p_name, p_description, p_price, p_stock_quantity, p_tax_id_number);
    
    SET p_new_product_id = LAST_INSERT_ID();
    
    -- 2. Insert type-specific data
    IF p_product_type = 'book' THEN
        -- Insert into book table
        INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id)
        VALUES (
            p_new_product_id, 
            p_isbn, 
            COALESCE(p_publication_date, CURDATE()), 
            p_edition, 
            p_publisher_id
        );
        
        -- Insert hardcopy if enabled
        IF p_is_hardcopy = TRUE THEN
            INSERT INTO hardcopy (product_id, binding_type, size, print_edition)
            VALUES (p_new_product_id, p_hardcopy_binding, p_hardcopy_size, p_hardcopy_print_edition);
        END IF;
        
        -- Insert softcopy if enabled
        IF p_has_softcopy = TRUE THEN
            INSERT INTO softcopy (product_id, license_key, file_format)
            VALUES (p_new_product_id, p_softcopy_license_key, p_softcopy_file_format);
        END IF;
        
        -- Parse and insert authors (comma-separated list)
        SET v_remaining_authors = p_author_id_list;
        WHILE LENGTH(v_remaining_authors) > 0 DO
            SET v_pos = LOCATE(',', v_remaining_authors);
            IF v_pos > 0 THEN
                SET v_author_id = CAST(TRIM(SUBSTRING(v_remaining_authors, 1, v_pos - 1)) AS UNSIGNED);
                SET v_remaining_authors = SUBSTRING(v_remaining_authors, v_pos + 1);
            ELSE
                SET v_author_id = CAST(TRIM(v_remaining_authors) AS UNSIGNED);
                SET v_remaining_authors = '';
            END IF;
            
            -- Validate author exists
            SELECT COUNT(*) INTO v_author_exists FROM authors WHERE author_id = v_author_id;
            IF v_author_exists = 0 THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Author not found';
            END IF;
            
            INSERT INTO book_author (product_id, author_id) VALUES (p_new_product_id, v_author_id);
        END WHILE;
        
    ELSE
        -- Insert into non_book table
        INSERT INTO non_book (product_id, item_type, material, brand)
        VALUES (p_new_product_id, p_non_book_type, p_non_book_material, p_non_book_brand);
    END IF;
    
    -- 3. Parse and insert categories (comma-separated list)
    SET v_remaining_categories = p_category_list;
    WHILE LENGTH(v_remaining_categories) > 0 DO
        SET v_pos = LOCATE(',', v_remaining_categories);
        IF v_pos > 0 THEN
            SET v_category = TRIM(SUBSTRING(v_remaining_categories, 1, v_pos - 1));
            SET v_remaining_categories = SUBSTRING(v_remaining_categories, v_pos + 1);
        ELSE
            SET v_category = TRIM(v_remaining_categories);
            SET v_remaining_categories = '';
        END IF;
        
        IF v_category != '' THEN
            INSERT INTO product_category (product_id, category) VALUES (p_new_product_id, v_category);
        END IF;
    END WHILE;
    
    COMMIT;
END$$
DELIMITER ;


/* ============================================================
   14) sp_update_product_full
       - Update an existing product (book or non-book) with full details
       - Replaces: update_product in Python
       - Logic:
         + Validates product existence
         + Updates base product table
         + For books: updates book details, handles hardcopy/softcopy (insert/update/delete)
         + Clears and re-inserts book_author and product_category
       - Uses Transaction with EXIT HANDLER for ROLLBACK
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_update_product_full $$
CREATE PROCEDURE sp_update_product_full(
    -- Product ID to update
    IN p_product_id BIGINT,
    -- Common product fields
    IN p_name VARCHAR(255),
    IN p_description TEXT,
    IN p_price DECIMAL(12,2),
    IN p_stock_quantity INT,
    IN p_tax_id_number VARCHAR(20),
    IN p_product_type VARCHAR(20),
    -- Book-specific fields
    IN p_isbn VARCHAR(20),
    IN p_publication_date DATE,
    IN p_edition VARCHAR(50),
    IN p_publisher_id INT,
    -- Hardcopy fields
    IN p_is_hardcopy BOOLEAN,
    IN p_hardcopy_binding VARCHAR(50),
    IN p_hardcopy_size VARCHAR(50),
    IN p_hardcopy_print_edition VARCHAR(100),
    -- Softcopy fields
    IN p_has_softcopy BOOLEAN,
    IN p_softcopy_file_format VARCHAR(50),
    IN p_softcopy_license_key VARCHAR(100),
    -- Non-book fields
    IN p_non_book_type VARCHAR(100),
    IN p_non_book_material VARCHAR(100),
    IN p_non_book_brand VARCHAR(100),
    -- Lists (comma-separated)
    IN p_category_list TEXT,
    IN p_author_id_list TEXT
)
BEGIN
    DECLARE v_product_exists INT DEFAULT 0;
    DECLARE v_manufacturer_exists INT DEFAULT 0;
    DECLARE v_publisher_exists INT DEFAULT 0;
    DECLARE v_book_exists INT DEFAULT 0;
    DECLARE v_non_book_exists INT DEFAULT 0;
    DECLARE v_hardcopy_exists INT DEFAULT 0;
    DECLARE v_softcopy_exists INT DEFAULT 0;
    DECLARE v_author_id INT;
    DECLARE v_category VARCHAR(100);
    DECLARE v_pos INT;
    DECLARE v_remaining_authors TEXT;
    DECLARE v_remaining_categories TEXT;
    DECLARE v_author_exists INT;
    
    -- Exit handler for errors - rollback transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- ========== VALIDATIONS ==========
    
    -- Validate product exists
    SELECT COUNT(*) INTO v_product_exists FROM product WHERE product_id = p_product_id;
    IF v_product_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Product not found';
    END IF;
    
    -- Validate required fields
    IF p_name IS NULL OR TRIM(p_name) = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Product name is required';
    END IF;
    
    -- Validate price > 0
    IF p_price IS NULL OR p_price <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Price must be greater than 0';
    END IF;
    
    -- Validate stock >= 0
    IF p_stock_quantity IS NULL OR p_stock_quantity < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Stock quantity cannot be negative';
    END IF;
    
    -- Validate manufacturer exists
    IF p_tax_id_number IS NULL OR TRIM(p_tax_id_number) = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Manufacturer (tax_id_number) is required';
    END IF;
    
    SELECT COUNT(*) INTO v_manufacturer_exists
    FROM manufacturer WHERE tax_id_number = p_tax_id_number;
    
    IF v_manufacturer_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Manufacturer not found';
    END IF;
    
    -- Validate categories
    IF p_category_list IS NULL OR TRIM(p_category_list) = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'At least one category is required';
    END IF;
    
    -- Product type specific validations
    IF p_product_type = 'book' THEN
        IF p_isbn IS NULL OR TRIM(p_isbn) = '' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'ISBN is required for books';
        END IF;
        
        IF p_publisher_id IS NULL THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Publisher is required for books';
        END IF;
        
        SELECT COUNT(*) INTO v_publisher_exists
        FROM publisher WHERE publisher_id = p_publisher_id;
        
        IF v_publisher_exists = 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Publisher not found';
        END IF;
        
        IF p_author_id_list IS NULL OR TRIM(p_author_id_list) = '' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'At least one author is required for books';
        END IF;
        
        IF (p_is_hardcopy IS NULL OR p_is_hardcopy = FALSE) 
           AND (p_has_softcopy IS NULL OR p_has_softcopy = FALSE) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'At least one format (Hardcopy or Softcopy) is required for books';
        END IF;
        
        IF p_is_hardcopy = TRUE THEN
            IF p_hardcopy_print_edition IS NULL OR TRIM(p_hardcopy_print_edition) = '' THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Print Edition is required for Hardcopy format';
            END IF;
            IF p_hardcopy_size IS NULL OR TRIM(p_hardcopy_size) = '' THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Size is required for Hardcopy format';
            END IF;
            IF p_hardcopy_binding IS NULL OR TRIM(p_hardcopy_binding) = '' THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Binding Type is required for Hardcopy format';
            END IF;
        END IF;
        
        IF p_has_softcopy = TRUE THEN
            IF p_softcopy_file_format IS NULL OR TRIM(p_softcopy_file_format) = '' THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'File Format is required for Softcopy format';
            END IF;
            IF p_softcopy_license_key IS NULL OR TRIM(p_softcopy_license_key) = '' THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'License Key is required for Softcopy format';
            END IF;
        END IF;
        
        -- Validate publication date is required for books
        IF p_publication_date IS NULL THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Publication date is required for books';
        END IF;
        
        IF p_publication_date > CURDATE() THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Publication date cannot be in the future';
        END IF;
        
    ELSEIF p_product_type = 'non_book' THEN
        IF p_non_book_brand IS NULL OR TRIM(p_non_book_brand) = '' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Brand is required for non-books';
        END IF;
        IF p_non_book_material IS NULL OR TRIM(p_non_book_material) = '' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Material is required for non-books';
        END IF;
    ELSE
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid product type. Must be "book" or "non_book"';
    END IF;
    
    -- Check existing type records
    SELECT COUNT(*) INTO v_book_exists FROM book WHERE product_id = p_product_id;
    SELECT COUNT(*) INTO v_non_book_exists FROM non_book WHERE product_id = p_product_id;
    SELECT COUNT(*) INTO v_hardcopy_exists FROM hardcopy WHERE product_id = p_product_id;
    SELECT COUNT(*) INTO v_softcopy_exists FROM softcopy WHERE product_id = p_product_id;
    
    -- ========== START TRANSACTION ==========
    START TRANSACTION;
    
    -- 1. Update base product table
    UPDATE product 
    SET name = p_name,
        description = p_description,
        price = p_price,
        stock_quantity = p_stock_quantity,
        tax_id_number = p_tax_id_number
    WHERE product_id = p_product_id;
    
    -- 2. Handle type-specific data
    IF p_product_type = 'book' THEN
        -- Update or insert book record
        IF v_book_exists > 0 THEN
            UPDATE book 
            SET isbn = p_isbn,
                publication_date = COALESCE(p_publication_date, CURDATE()),
                edition = p_edition,
                publisher_id = p_publisher_id
            WHERE product_id = p_product_id;
        ELSE
            INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id)
            VALUES (p_product_id, p_isbn, COALESCE(p_publication_date, CURDATE()), p_edition, p_publisher_id);
        END IF;
        
        -- Handle hardcopy
        IF p_is_hardcopy = TRUE THEN
            IF v_hardcopy_exists > 0 THEN
                UPDATE hardcopy 
                SET binding_type = p_hardcopy_binding,
                    size = p_hardcopy_size,
                    print_edition = p_hardcopy_print_edition
                WHERE product_id = p_product_id;
            ELSE
                INSERT INTO hardcopy (product_id, binding_type, size, print_edition)
                VALUES (p_product_id, p_hardcopy_binding, p_hardcopy_size, p_hardcopy_print_edition);
            END IF;
        ELSE
            -- Remove hardcopy if no longer needed
            IF v_hardcopy_exists > 0 THEN
                DELETE FROM hardcopy WHERE product_id = p_product_id;
            END IF;
        END IF;
        
        -- Handle softcopy
        IF p_has_softcopy = TRUE THEN
            IF v_softcopy_exists > 0 THEN
                UPDATE softcopy 
                SET license_key = p_softcopy_license_key,
                    file_format = p_softcopy_file_format
                WHERE product_id = p_product_id;
            ELSE
                INSERT INTO softcopy (product_id, license_key, file_format)
                VALUES (p_product_id, p_softcopy_license_key, p_softcopy_file_format);
            END IF;
        ELSE
            -- Remove softcopy if no longer needed
            IF v_softcopy_exists > 0 THEN
                DELETE FROM softcopy WHERE product_id = p_product_id;
            END IF;
        END IF;
        
        -- Clear and re-insert authors
        DELETE FROM book_author WHERE product_id = p_product_id;
        
        SET v_remaining_authors = p_author_id_list;
        WHILE LENGTH(v_remaining_authors) > 0 DO
            SET v_pos = LOCATE(',', v_remaining_authors);
            IF v_pos > 0 THEN
                SET v_author_id = CAST(TRIM(SUBSTRING(v_remaining_authors, 1, v_pos - 1)) AS UNSIGNED);
                SET v_remaining_authors = SUBSTRING(v_remaining_authors, v_pos + 1);
            ELSE
                SET v_author_id = CAST(TRIM(v_remaining_authors) AS UNSIGNED);
                SET v_remaining_authors = '';
            END IF;
            
            SELECT COUNT(*) INTO v_author_exists FROM authors WHERE author_id = v_author_id;
            IF v_author_exists = 0 THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Author not found';
            END IF;
            
            INSERT INTO book_author (product_id, author_id) VALUES (p_product_id, v_author_id);
        END WHILE;
        
    ELSE
        -- Update or insert non_book record
        IF v_non_book_exists > 0 THEN
            UPDATE non_book 
            SET item_type = p_non_book_type,
                material = p_non_book_material,
                brand = p_non_book_brand
            WHERE product_id = p_product_id;
        ELSE
            INSERT INTO non_book (product_id, item_type, material, brand)
            VALUES (p_product_id, p_non_book_type, p_non_book_material, p_non_book_brand);
        END IF;
    END IF;
    
    -- 3. Clear and re-insert categories
    DELETE FROM product_category WHERE product_id = p_product_id;
    
    SET v_remaining_categories = p_category_list;
    WHILE LENGTH(v_remaining_categories) > 0 DO
        SET v_pos = LOCATE(',', v_remaining_categories);
        IF v_pos > 0 THEN
            SET v_category = TRIM(SUBSTRING(v_remaining_categories, 1, v_pos - 1));
            SET v_remaining_categories = SUBSTRING(v_remaining_categories, v_pos + 1);
        ELSE
            SET v_category = TRIM(v_remaining_categories);
            SET v_remaining_categories = '';
        END IF;
        
        IF v_category != '' THEN
            INSERT INTO product_category (product_id, category) VALUES (p_product_id, v_category);
        END IF;
    END WHILE;
    
    COMMIT;
END$$
DELIMITER ;


/* ============================================================
   15) sp_delete_product
       - Delete a product by ID
       - Replaces: delete_product in Python
       - Relies on ON DELETE CASCADE in schema to clean up child tables
         (book, non_book, hardcopy, softcopy, book_author, product_category)
       - Uses Transaction with EXIT HANDLER for ROLLBACK
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_delete_product $$
CREATE PROCEDURE sp_delete_product(IN p_product_id BIGINT)
BEGIN
    DECLARE v_product_exists INT DEFAULT 0;
    
    -- Exit handler for errors - rollback transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- Validate input
    IF p_product_id IS NULL OR p_product_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid product_id';
    END IF;
    
    -- Check product exists
    SELECT COUNT(*) INTO v_product_exists
    FROM product WHERE product_id = p_product_id;
    
    IF v_product_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Product not found';
    END IF;
    
    -- Start transaction
    START TRANSACTION;
    
    -- Delete product (CASCADE will handle child tables)
    DELETE FROM product WHERE product_id = p_product_id;
    
    COMMIT;
END$$
DELIMITER ;


/* ============================================================
   16) sp_create_order_full
       - Create a complete order with items in a single atomic operation
       - Replaces: create_order_for_customer, _call_sp_create_order, 
                   _call_sp_add_order_item in Python
       - Parameters:
         + p_customer_id, p_staff_id, p_voucher_id: order principals
         + p_payment_method: 'online' or 'in_person'
         + p_payment_provider: e.g. 'Momo', 'VNPay', 'ZaloPay'
         + p_shipping_address, p_shipping_method: shipping details
         + p_mark_completed: if TRUE, mark order/payment as Completed
         + p_item_list: string format "product_id:quantity,product_id:quantity"
       - Logic:
         1. Validates customer, staff, voucher
         2. Starts Transaction
         3. Creates customer_order, payment, shipping_record
         4. Parses item list, validates stock, inserts order_product, deducts stock
         5. Updates payment total and voucher usage
         6. Rolls back on any error (EXIT HANDLER)
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_create_order_full $$
CREATE PROCEDURE sp_create_order_full(
    IN p_customer_id BIGINT,
    IN p_staff_id VARCHAR(20),
    IN p_voucher_id BIGINT,
    IN p_payment_method VARCHAR(20),
    IN p_payment_provider VARCHAR(50),
    IN p_shipping_address VARCHAR(255),
    IN p_shipping_method VARCHAR(50),
    IN p_mark_completed BOOLEAN,
    IN p_item_list TEXT,
    OUT p_new_order_id BIGINT
)
BEGIN
    DECLARE v_customer_exists INT DEFAULT 0;
    DECLARE v_staff_exists INT DEFAULT 0;
    DECLARE v_voucher_valid INT DEFAULT 0;
    DECLARE v_customer_address VARCHAR(255);
    DECLARE v_initial_status VARCHAR(20);
    DECLARE v_payment_status VARCHAR(20);
    DECLARE v_shipping_status VARCHAR(20);
    DECLARE v_payment_id BIGINT;
    DECLARE v_transaction_ref VARCHAR(50);
    DECLARE v_invoice_id VARCHAR(50);
    
    -- Item parsing variables
    DECLARE v_remaining_items TEXT;
    DECLARE v_item_pair TEXT;
    DECLARE v_pos INT;
    DECLARE v_colon_pos INT;
    DECLARE v_product_id BIGINT;
    DECLARE v_quantity INT;
    DECLARE v_stock INT;
    DECLARE v_product_name VARCHAR(255);
    DECLARE v_order_total DECIMAL(12,2) DEFAULT 0;
    DECLARE v_discount_percentage DECIMAL(5,2) DEFAULT 0;
    DECLARE v_discount_amount DECIMAL(12,2) DEFAULT 0;
    
    -- Exit handler for errors - rollback transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- ========== VALIDATIONS ==========
    
    -- Validate item list not empty
    IF p_item_list IS NULL OR TRIM(p_item_list) = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Item list cannot be empty';
    END IF;
    
    -- Validate customer
    SELECT COUNT(*), MAX(default_address) INTO v_customer_exists, v_customer_address
    FROM customer WHERE customer_id = p_customer_id;
    
    IF v_customer_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Customer not found';
    END IF;
    
    -- Validate staff
    SELECT COUNT(*) INTO v_staff_exists
    FROM staff WHERE staff_id = p_staff_id;
    
    IF v_staff_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Staff not found';
    END IF;
    
    -- Validate voucher if provided
    IF p_voucher_id IS NOT NULL THEN
        SELECT COUNT(*), MAX(v.discount_percentage) 
        INTO v_voucher_valid, v_discount_percentage
        FROM customer_voucher cv
        JOIN voucher v ON v.voucher_id = cv.voucher_id
        WHERE cv.voucher_id = p_voucher_id 
          AND cv.customer_id = p_customer_id 
          AND cv.quantity > 0
          AND v.expiration_date >= CURDATE();
        
        IF v_voucher_valid = 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Voucher not available for this customer';
        END IF;
    END IF;
    
    -- Determine statuses
    -- Mark Completed: status=Processing (ready for delivery)
    -- Not Mark Completed: status=Pending
    SET v_initial_status = IF(p_mark_completed, 'Processing', 'Pending');
    -- Online payment: always Completed upfront
    -- In-person payment: Pending until order is completed (trigger handles this)
    SET v_payment_status = IF(p_payment_method = 'online', 'Completed', 'Pending');
    -- Shipping: Shipped if mark completed, otherwise Preparing
    SET v_shipping_status = IF(p_mark_completed, 'Shipped', 'Preparing');
    
    -- ========== START TRANSACTION ==========
    START TRANSACTION;
    
    -- 1. Create order
    INSERT INTO customer_order (customer_id, staff_id, voucher_id, order_status, order_date)
    VALUES (p_customer_id, p_staff_id, p_voucher_id, v_initial_status, NOW());
    
    SET p_new_order_id = LAST_INSERT_ID();
    
    -- 2. Parse and process items (format: "product_id:quantity,product_id:quantity")
    SET v_remaining_items = p_item_list;
    
    WHILE LENGTH(v_remaining_items) > 0 DO
        -- Extract next item pair
        SET v_pos = LOCATE(',', v_remaining_items);
        IF v_pos > 0 THEN
            SET v_item_pair = TRIM(SUBSTRING(v_remaining_items, 1, v_pos - 1));
            SET v_remaining_items = SUBSTRING(v_remaining_items, v_pos + 1);
        ELSE
            SET v_item_pair = TRIM(v_remaining_items);
            SET v_remaining_items = '';
        END IF;
        
        -- Parse product_id:quantity
        SET v_colon_pos = LOCATE(':', v_item_pair);
        IF v_colon_pos = 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Invalid item format. Expected product_id:quantity';
        END IF;
        
        SET v_product_id = CAST(TRIM(SUBSTRING(v_item_pair, 1, v_colon_pos - 1)) AS UNSIGNED);
        SET v_quantity = CAST(TRIM(SUBSTRING(v_item_pair, v_colon_pos + 1)) AS UNSIGNED);
        
        IF v_quantity <= 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Quantity must be greater than 0';
        END IF;
        
        -- Check product exists and has enough stock
        SELECT stock_quantity, name, price INTO v_stock, v_product_name, @v_price
        FROM product WHERE product_id = v_product_id;
        
        IF v_stock IS NULL THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Product not found';
        END IF;
        
        IF v_stock < v_quantity THEN
            SET @err_msg = CONCAT('Insufficient stock for product: ', v_product_name, 
                                  ' (available: ', v_stock, ', requested: ', v_quantity, ')');
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = @err_msg;
        END IF;
        
        -- Insert order item
        INSERT INTO order_product (order_id, product_id, quantity)
        VALUES (p_new_order_id, v_product_id, v_quantity);
        
        -- Deduct stock
        UPDATE product 
        SET stock_quantity = stock_quantity - v_quantity 
        WHERE product_id = v_product_id;
        
        -- Accumulate order total
        SET v_order_total = v_order_total + (@v_price * v_quantity);
    END WHILE;
    
    -- 3. Calculate discount and final total
    IF v_discount_percentage > 0 THEN
        SET v_discount_amount = v_order_total * (v_discount_percentage / 100);
    END IF;
    SET v_order_total = v_order_total - v_discount_amount;
    
    -- 4. Decrement voucher quantity if used
    IF p_voucher_id IS NOT NULL THEN
        DELETE FROM customer_voucher 
        WHERE voucher_id = p_voucher_id AND customer_id = p_customer_id AND quantity = 1;
        
        UPDATE customer_voucher 
        SET quantity = quantity - 1 
        WHERE voucher_id = p_voucher_id AND customer_id = p_customer_id;
    END IF;
    
    -- 5. Create payment record with calculated total
    SET v_transaction_ref = CONCAT('PAY', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), p_new_order_id);
    
    INSERT INTO payment (order_id, status, transaction_reference, total_amount)
    VALUES (p_new_order_id, v_payment_status, v_transaction_ref, v_order_total);
    
    SET v_payment_id = LAST_INSERT_ID();
    
    -- 6. Create payment type record
    IF p_payment_method = 'online' THEN
        INSERT INTO online_payment (payment_id, provider, timestamp)
        VALUES (v_payment_id, COALESCE(p_payment_provider, 'Admin'), NOW());
    ELSE
        SET v_invoice_id = CONCAT('INV', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), p_new_order_id);
        INSERT INTO in_person_payment (payment_id, invoice_id, physical_address)
        VALUES (v_payment_id, v_invoice_id, COALESCE(p_shipping_address, v_customer_address));
    END IF;
    
    -- 7. Create shipping record
    INSERT INTO shipping_record (order_id, company_name, address, method, status, start_delivery_date, arrival_date)
    VALUES (
        p_new_order_id,
        'Giao Hang Nhanh',
        COALESCE(p_shipping_address, v_customer_address, 'N/A'),
        COALESCE(p_shipping_method, 'Standard'),
        v_shipping_status,
        CURDATE(),
        IF(p_mark_completed, CURDATE(), NULL)
    );
    
    COMMIT;
END$$
DELIMITER ;


/* ============================================================
   17) sp_update_order_full
       - Update an existing order with full edit capability
       - Replaces: update_order_status in Python (and adds more)
       - Parameters:
         + p_order_id: order to update
         + p_new_status: new order status (optional, NULL = no change)
         + p_shipping_address: new shipping address (optional)
         + p_shipping_method: new shipping method (optional)
         + p_item_list: new item list (optional, format: "product_id:quantity,...")
                       If provided, clears existing items, restores stock, 
                       inserts new items, deducts new stock
       - Note: Can only edit orders that are not yet shipped/completed
       - Uses Transaction with EXIT HANDLER for ROLLBACK
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_update_order_full $$
CREATE PROCEDURE sp_update_order_full(
    IN p_order_id BIGINT,
    IN p_new_status VARCHAR(20),
    IN p_shipping_address VARCHAR(255),
    IN p_shipping_method VARCHAR(50),
    IN p_item_list TEXT
)
BEGIN
    DECLARE v_order_exists INT DEFAULT 0;
    DECLARE v_current_status VARCHAR(20);
    DECLARE v_normalized_status VARCHAR(20);
    DECLARE v_voucher_id BIGINT;
    DECLARE v_discount_percentage DECIMAL(5,2) DEFAULT 0;
    
    -- Item parsing variables
    DECLARE v_remaining_items TEXT;
    DECLARE v_item_pair TEXT;
    DECLARE v_pos INT;
    DECLARE v_colon_pos INT;
    DECLARE v_product_id BIGINT;
    DECLARE v_quantity INT;
    DECLARE v_stock INT;
    DECLARE v_product_name VARCHAR(255);
    DECLARE v_order_total DECIMAL(12,2) DEFAULT 0;
    DECLARE v_discount_amount DECIMAL(12,2) DEFAULT 0;
    
    -- Exit handler for errors - rollback transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- ========== VALIDATIONS ==========
    
    -- Validate order_id
    IF p_order_id IS NULL OR p_order_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid order_id';
    END IF;
    
    -- Check order exists and get current status
    SELECT COUNT(*), MAX(order_status), MAX(voucher_id) 
    INTO v_order_exists, v_current_status, v_voucher_id
    FROM customer_order WHERE order_id = p_order_id;
    
    IF v_order_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Order not found';
    END IF;
    
    -- Check if order can be edited (not Completed or Cancelled)
    IF p_item_list IS NOT NULL AND TRIM(p_item_list) != '' THEN
        IF v_current_status = 'Completed' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Cannot edit items of a completed order';
        END IF;
        IF v_current_status = 'Cancelled' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Cannot edit items of a cancelled order';
        END IF;
    END IF;
    
    -- Normalize status if provided
    IF p_new_status IS NOT NULL AND TRIM(p_new_status) != '' THEN
        SET v_normalized_status = CONCAT(UPPER(LEFT(p_new_status, 1)), LOWER(SUBSTRING(p_new_status, 2)));
        
        IF v_normalized_status NOT IN ('Pending', 'Processing', 'Completed', 'Cancelled') THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Invalid status. Must be: Pending, Processing, Completed, or Cancelled';
        END IF;
    END IF;
    
    -- Get voucher discount if applicable
    IF v_voucher_id IS NOT NULL THEN
        SELECT discount_percentage INTO v_discount_percentage
        FROM voucher WHERE voucher_id = v_voucher_id;
    END IF;
    
    -- ========== START TRANSACTION ==========
    START TRANSACTION;
    
    -- 1. Update order status if provided
    IF v_normalized_status IS NOT NULL THEN
        UPDATE customer_order 
        SET order_status = v_normalized_status
        WHERE order_id = p_order_id;
        
        -- Update payment status accordingly
        UPDATE payment
        SET status = CASE
            WHEN v_normalized_status = 'Cancelled' THEN 'Failed'
            WHEN v_normalized_status = 'Completed' THEN 'Completed'
            ELSE status
        END
        WHERE order_id = p_order_id;
        
        -- Update shipping status accordingly
        UPDATE shipping_record
        SET status = CASE
            WHEN v_normalized_status = 'Cancelled' THEN 'Failed'
            WHEN v_normalized_status = 'Completed' THEN 'Delivered'
            ELSE status
        END,
        arrival_date = CASE
            WHEN v_normalized_status = 'Completed' THEN CURDATE()
            ELSE arrival_date
        END
        WHERE order_id = p_order_id;
    END IF;
    
    -- 2. Update shipping address if provided
    IF p_shipping_address IS NOT NULL AND TRIM(p_shipping_address) != '' THEN
        UPDATE shipping_record 
        SET address = p_shipping_address
        WHERE order_id = p_order_id;
    END IF;
    
    -- 3. Update shipping method if provided
    IF p_shipping_method IS NOT NULL AND TRIM(p_shipping_method) != '' THEN
        UPDATE shipping_record 
        SET method = p_shipping_method
        WHERE order_id = p_order_id;
    END IF;
    
    -- 4. Update items if provided
    IF p_item_list IS NOT NULL AND TRIM(p_item_list) != '' THEN
        -- 4a. Restore stock for existing items
        UPDATE product p
        JOIN order_product op ON p.product_id = op.product_id
        SET p.stock_quantity = p.stock_quantity + op.quantity
        WHERE op.order_id = p_order_id;
        
        -- 4b. Delete existing items
        DELETE FROM order_product WHERE order_id = p_order_id;
        
        -- 4c. Parse and insert new items
        SET v_remaining_items = p_item_list;
        
        WHILE LENGTH(v_remaining_items) > 0 DO
            -- Extract next item pair
            SET v_pos = LOCATE(',', v_remaining_items);
            IF v_pos > 0 THEN
                SET v_item_pair = TRIM(SUBSTRING(v_remaining_items, 1, v_pos - 1));
                SET v_remaining_items = SUBSTRING(v_remaining_items, v_pos + 1);
            ELSE
                SET v_item_pair = TRIM(v_remaining_items);
                SET v_remaining_items = '';
            END IF;
            
            -- Parse product_id:quantity
            SET v_colon_pos = LOCATE(':', v_item_pair);
            IF v_colon_pos = 0 THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Invalid item format. Expected product_id:quantity';
            END IF;
            
            SET v_product_id = CAST(TRIM(SUBSTRING(v_item_pair, 1, v_colon_pos - 1)) AS UNSIGNED);
            SET v_quantity = CAST(TRIM(SUBSTRING(v_item_pair, v_colon_pos + 1)) AS UNSIGNED);
            
            IF v_quantity <= 0 THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Quantity must be greater than 0';
            END IF;
            
            -- Check product exists and has enough stock
            SELECT stock_quantity, name, price INTO v_stock, v_product_name, @v_price
            FROM product WHERE product_id = v_product_id;
            
            IF v_stock IS NULL THEN
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = 'Product not found';
            END IF;
            
            IF v_stock < v_quantity THEN
                SET @err_msg = CONCAT('Insufficient stock for product: ', v_product_name, 
                                      ' (available: ', v_stock, ', requested: ', v_quantity, ')');
                SIGNAL SQLSTATE '45000'
                    SET MESSAGE_TEXT = @err_msg;
            END IF;
            
            -- Insert order item
            INSERT INTO order_product (order_id, product_id, quantity)
            VALUES (p_order_id, v_product_id, v_quantity);
            
            -- Deduct stock
            UPDATE product 
            SET stock_quantity = stock_quantity - v_quantity 
            WHERE product_id = v_product_id;
            
            -- Accumulate order total
            SET v_order_total = v_order_total + (@v_price * v_quantity);
        END WHILE;
        
        -- 4d. Calculate discount and update payment total
        IF v_discount_percentage > 0 THEN
            SET v_discount_amount = v_order_total * (v_discount_percentage / 100);
        END IF;
        SET v_order_total = v_order_total - v_discount_amount;
        
        UPDATE payment 
        SET total_amount = v_order_total
        WHERE order_id = p_order_id;
    END IF;
    
    COMMIT;
    
    -- Return updated order info
    SELECT 
        co.order_id,
        co.order_status,
        co.order_date,
        c.full_name AS customer_name,
        c.email AS customer_email,
        py.status AS payment_status,
        py.total_amount AS order_total,
        sr.address AS shipping_address,
        sr.method AS shipping_method,
        sr.status AS shipping_status
    FROM customer_order co
    LEFT JOIN customer c ON c.customer_id = co.customer_id
    LEFT JOIN payment py ON py.order_id = co.order_id
    LEFT JOIN shipping_record sr ON sr.order_id = co.order_id
    WHERE co.order_id = p_order_id;
END$$
DELIMITER ;


/* ============================================================
   18) sp_delete_order
       - Delete an order and restore stock for all items
       - Replaces: delete_order (new Python function)
       - Logic:
         1. Check order exists
         2. Restore stock for all items in the order
         3. Delete the order (CASCADE handles payment, shipping, order_product)
       - Uses Transaction with EXIT HANDLER for ROLLBACK
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_delete_order $$
CREATE PROCEDURE sp_delete_order(IN p_order_id BIGINT)
BEGIN
    DECLARE v_order_exists INT DEFAULT 0;
    DECLARE v_current_status VARCHAR(20);
    
    -- Exit handler for errors - rollback transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- ========== VALIDATIONS ==========
    
    -- Validate order_id
    IF p_order_id IS NULL OR p_order_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid order_id';
    END IF;
    
    -- Check order exists
    SELECT COUNT(*), MAX(order_status) INTO v_order_exists, v_current_status
    FROM customer_order WHERE order_id = p_order_id;
    
    IF v_order_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Order not found';
    END IF;
    
    -- Optionally prevent deletion of completed orders
    -- (Uncomment the following if you want to restrict this)
    -- IF v_current_status = 'Completed' THEN
    --     SIGNAL SQLSTATE '45000'
    --         SET MESSAGE_TEXT = 'Cannot delete a completed order';
    -- END IF;
    
    -- ========== START TRANSACTION ==========
    START TRANSACTION;
    
    -- 1. Restore stock for all items in the order
    UPDATE product p
    JOIN order_product op ON p.product_id = op.product_id
    SET p.stock_quantity = p.stock_quantity + op.quantity
    WHERE op.order_id = p_order_id;
    
    -- 2. Delete order items (explicit, though CASCADE would handle)
    DELETE FROM order_product WHERE order_id = p_order_id;
    
    -- 3. Delete shipping record
    DELETE FROM shipping_record WHERE order_id = p_order_id;
    
    -- 4. Delete payment type records (online_payment or in_person_payment)
    DELETE op FROM online_payment op
    JOIN payment p ON p.payment_id = op.payment_id
    WHERE p.order_id = p_order_id;
    
    DELETE ipp FROM in_person_payment ipp
    JOIN payment p ON p.payment_id = ipp.payment_id
    WHERE p.order_id = p_order_id;
    
    -- 5. Delete payment record
    DELETE FROM payment WHERE order_id = p_order_id;
    
    -- 6. Delete the order itself
    DELETE FROM customer_order WHERE order_id = p_order_id;
    
    COMMIT;
END$$
DELIMITER ;


/* ============================================================
   19) sp_list_customers
       - List all customers with aggregated order data
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_list_customers $$
CREATE PROCEDURE sp_list_customers()
BEGIN
    SELECT
        c.customer_id,
        c.full_name,
        c.email,
        c.default_address,
        (
            SELECT GROUP_CONCAT(cp.phone_number SEPARATOR ', ')
            FROM customer_phone cp
            WHERE cp.customer_id = c.customer_id
        ) AS phone,
        (
            SELECT COUNT(*)
            FROM customer_order co
            WHERE co.customer_id = c.customer_id
        ) AS order_count,
        (
            SELECT COALESCE(SUM(func_calculate_order_total(co2.order_id)), 0)
            FROM customer_order co2
            JOIN payment p ON p.order_id = co2.order_id
            WHERE co2.customer_id = c.customer_id AND p.status = 'Completed'
        ) AS total_spent
    FROM customer c
    ORDER BY c.customer_id;
END$$
DELIMITER ;


/* ============================================================
   20) sp_delete_customer
       - Delete customer and all related records (cascade)
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_delete_customer $$
CREATE PROCEDURE sp_delete_customer(IN p_customer_id BIGINT)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- Validate input
    IF p_customer_id IS NULL OR p_customer_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid customer_id';
    END IF;
    
    -- Check customer exists
    SELECT COUNT(*) INTO v_exists FROM customer WHERE customer_id = p_customer_id;
    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Customer not found';
    END IF;
    
    START TRANSACTION;
    
    -- Delete related records (order of deletion matters for FK constraints)
    DELETE FROM review WHERE customer_id = p_customer_id;
    DELETE FROM customer_voucher WHERE customer_id = p_customer_id;
    DELETE FROM cart WHERE customer_id = p_customer_id;
    DELETE FROM customer_phone WHERE customer_id = p_customer_id;
    
    -- Delete order-related data for this customer's orders
    DELETE op FROM order_product op
    JOIN customer_order co ON co.order_id = op.order_id
    WHERE co.customer_id = p_customer_id;
    
    DELETE sr FROM shipping_record sr
    JOIN customer_order co ON co.order_id = sr.order_id
    WHERE co.customer_id = p_customer_id;
    
    DELETE onp FROM online_payment onp
    JOIN payment p ON p.payment_id = onp.payment_id
    JOIN customer_order co ON co.order_id = p.order_id
    WHERE co.customer_id = p_customer_id;
    
    DELETE ipp FROM in_person_payment ipp
    JOIN payment p ON p.payment_id = ipp.payment_id
    JOIN customer_order co ON co.order_id = p.order_id
    WHERE co.customer_id = p_customer_id;
    
    DELETE p FROM payment p
    JOIN customer_order co ON co.order_id = p.order_id
    WHERE co.customer_id = p_customer_id;
    
    DELETE FROM customer_order WHERE customer_id = p_customer_id;
    
    -- Finally delete the customer
    DELETE FROM customer WHERE customer_id = p_customer_id;
    
    COMMIT;
END$$
DELIMITER ;


/* ============================================================
   21) sp_list_reviews
       - List all reviews with customer and product info
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_list_reviews $$
CREATE PROCEDURE sp_list_reviews()
BEGIN
    SELECT
        r.review_id,
        r.rating,
        r.review_date,
        r.content,
        c.full_name AS customer_name,
        p.name AS book_name,
        r.product_id,
        r.order_id
    FROM review r
    JOIN customer c ON c.customer_id = r.customer_id
    JOIN product p ON p.product_id = r.product_id
    ORDER BY r.review_date DESC;
END$$
DELIMITER ;


/* ============================================================
   22) sp_delete_review
       - Delete a review by ID
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_delete_review $$
CREATE PROCEDURE sp_delete_review(IN p_review_id BIGINT)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    -- Validate input
    IF p_review_id IS NULL OR p_review_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid review_id';
    END IF;
    
    -- Check review exists
    SELECT COUNT(*) INTO v_exists FROM review WHERE review_id = p_review_id;
    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Review not found';
    END IF;
    
    DELETE FROM review WHERE review_id = p_review_id;
END$$
DELIMITER ;


/* ============================================================
   23) sp_list_staff
       - List all staff members
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_list_staff $$
CREATE PROCEDURE sp_list_staff()
BEGIN
    SELECT staff_id, username, email, full_name, role, salary
    FROM staff
    ORDER BY staff_id DESC;
END$$
DELIMITER ;


/* ============================================================
   24) sp_query_staff
       - Query staff with filtering and sorting
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_query_staff $$
CREATE PROCEDURE sp_query_staff(
    IN p_search VARCHAR(255),
    IN p_role_filter VARCHAR(50),
    IN p_sort_by VARCHAR(50),
    IN p_sort_dir VARCHAR(10)
)
BEGIN
    SET @sql = 'SELECT staff_id, username, email, full_name, role, salary FROM staff WHERE 1=1';
    
    -- Search filter
    IF p_search IS NOT NULL AND p_search != '' THEN
        SET @sql = CONCAT(@sql, ' AND (LOWER(full_name) LIKE LOWER(''%', p_search, '%'') OR LOWER(username) LIKE LOWER(''%', p_search, '%'') OR LOWER(email) LIKE LOWER(''%', p_search, '%'') OR LOWER(staff_id) LIKE LOWER(''%', p_search, '%''))');
    END IF;
    
    -- Role filter
    IF p_role_filter IS NOT NULL AND p_role_filter != '' AND p_role_filter != 'all' THEN
        SET @sql = CONCAT(@sql, ' AND LOWER(role) = LOWER(''', p_role_filter, ''')');
    END IF;
    
    -- Sorting
    SET @sort_col = 'staff_id';
    IF p_sort_by = 'staffId' THEN SET @sort_col = 'staff_id';
    ELSEIF p_sort_by = 'fullName' THEN SET @sort_col = 'full_name';
    ELSEIF p_sort_by = 'role' THEN SET @sort_col = 'role';
    ELSEIF p_sort_by = 'salary' THEN SET @sort_col = 'salary';
    END IF;
    
    SET @sort_direction = 'ASC';
    IF p_sort_dir = 'desc' THEN SET @sort_direction = 'DESC'; END IF;
    
    SET @sql = CONCAT(@sql, ' ORDER BY ', @sort_col, ' ', @sort_direction);
    
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
END$$
DELIMITER ;


/* ============================================================
   25) sp_create_staff
       - Create a new staff member
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_create_staff $$
CREATE PROCEDURE sp_create_staff(
    IN p_staff_id VARCHAR(20),
    IN p_full_name VARCHAR(100),
    IN p_username VARCHAR(50),
    IN p_email VARCHAR(100),
    IN p_password_hash VARCHAR(255),
    IN p_role VARCHAR(20),
    IN p_salary DECIMAL(15,2)
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    -- Validate required fields
    IF p_staff_id IS NULL OR p_staff_id = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Staff ID is required';
    END IF;
    IF p_username IS NULL OR p_username = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Username is required';
    END IF;
    IF p_email IS NULL OR p_email = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Email is required';
    END IF;
    
    -- Check for duplicates
    SELECT COUNT(*) INTO v_exists FROM staff 
    WHERE staff_id = p_staff_id OR username = p_username OR email = p_email;
    IF v_exists > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Staff already exists (duplicate ID, username, or email)';
    END IF;
    
    INSERT INTO staff (staff_id, full_name, username, email, password_hash, role, salary)
    VALUES (p_staff_id, p_full_name, p_username, p_email, p_password_hash, p_role, p_salary);
    
    SELECT staff_id, username, email, full_name, role, salary
    FROM staff WHERE staff_id = p_staff_id;
END$$
DELIMITER ;


/* ============================================================
   26) sp_update_staff
       - Update an existing staff member
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_update_staff $$
CREATE PROCEDURE sp_update_staff(
    IN p_staff_id VARCHAR(20),
    IN p_email VARCHAR(100),
    IN p_full_name VARCHAR(100),
    IN p_role VARCHAR(20),
    IN p_salary DECIMAL(15,2),
    IN p_password_hash VARCHAR(255)
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    -- Check staff exists
    SELECT COUNT(*) INTO v_exists FROM staff WHERE staff_id = p_staff_id;
    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Staff not found';
    END IF;
    
    UPDATE staff
    SET email = COALESCE(p_email, email),
        full_name = COALESCE(p_full_name, full_name),
        role = COALESCE(p_role, role),
        salary = COALESCE(p_salary, salary),
        password_hash = COALESCE(p_password_hash, password_hash)
    WHERE staff_id = p_staff_id;
    
    SELECT staff_id, username, email, full_name, role, salary
    FROM staff WHERE staff_id = p_staff_id;
END$$
DELIMITER ;


/* ============================================================
   27) sp_delete_staff
       - Delete a staff member with dependency checks
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_delete_staff $$
CREATE PROCEDURE sp_delete_staff(
    IN p_staff_id VARCHAR(20),
    IN p_force BOOLEAN
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    DECLARE v_order_count INT DEFAULT 0;
    DECLARE v_supervision_count INT DEFAULT 0;
    
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- Check staff exists
    SELECT COUNT(*) INTO v_exists FROM staff WHERE staff_id = p_staff_id;
    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Staff not found';
    END IF;
    
    -- Check for related orders
    SELECT COUNT(*) INTO v_order_count FROM customer_order WHERE staff_id = p_staff_id;
    
    -- Check for supervision relationships
    SELECT COUNT(*) INTO v_supervision_count FROM staff_supervision 
    WHERE supervisor_id = p_staff_id OR supervisee_id = p_staff_id;
    
    IF (v_order_count > 0 OR v_supervision_count > 0) AND (p_force IS NULL OR p_force = FALSE) THEN
        SIGNAL SQLSTATE '45000' 
            SET MESSAGE_TEXT = 'Staff has related records. Use force=true to delete.';
    END IF;
    
    START TRANSACTION;
    
    -- Delete supervision relationships
    DELETE FROM staff_supervision WHERE supervisor_id = p_staff_id OR supervisee_id = p_staff_id;
    
    -- Set staff_id to NULL on orders (preserve order history)
    UPDATE customer_order SET staff_id = NULL WHERE staff_id = p_staff_id;
    
    -- Delete staff
    DELETE FROM staff WHERE staff_id = p_staff_id;
    
    COMMIT;
END$$
DELIMITER ;


/* ============================================================
   28) sp_list_vouchers
       - List all vouchers
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_list_vouchers $$
CREATE PROCEDURE sp_list_vouchers()
BEGIN
    SELECT voucher_id, code, expiration_date, discount_percentage, date_issued
    FROM voucher
    ORDER BY voucher_id DESC;
END$$
DELIMITER ;


/* ============================================================
   29) sp_query_vouchers
       - Query vouchers with filtering and sorting
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_query_vouchers $$
CREATE PROCEDURE sp_query_vouchers(
    IN p_search VARCHAR(255),
    IN p_status_filter VARCHAR(50),
    IN p_sort_by VARCHAR(50),
    IN p_sort_dir VARCHAR(10)
)
BEGIN
    SET @sql = 'SELECT voucher_id, code, expiration_date, discount_percentage, date_issued,
                CASE 
                    WHEN expiration_date IS NOT NULL AND expiration_date < CURDATE() THEN ''expired''
                    WHEN date_issued IS NOT NULL AND date_issued > CURDATE() THEN ''pending''
                    ELSE ''active''
                END AS status
                FROM voucher WHERE 1=1';
    
    -- Search filter
    IF p_search IS NOT NULL AND p_search != '' THEN
        SET @sql = CONCAT(@sql, ' AND LOWER(code) LIKE LOWER(''%', p_search, '%'')');
    END IF;
    
    -- Status filter
    IF p_status_filter = 'active' THEN
        SET @sql = CONCAT(@sql, ' AND (date_issued IS NULL OR date_issued <= CURDATE()) AND (expiration_date IS NULL OR expiration_date >= CURDATE())');
    ELSEIF p_status_filter = 'expired' THEN
        SET @sql = CONCAT(@sql, ' AND expiration_date < CURDATE()');
    ELSEIF p_status_filter = 'pending' THEN
        SET @sql = CONCAT(@sql, ' AND date_issued > CURDATE()');
    END IF;
    
    -- Sorting
    SET @sort_col = 'voucher_id';
    IF p_sort_by = 'voucherId' THEN SET @sort_col = 'voucher_id';
    ELSEIF p_sort_by = 'code' THEN SET @sort_col = 'code';
    ELSEIF p_sort_by = 'discountPercentage' THEN SET @sort_col = 'discount_percentage';
    ELSEIF p_sort_by = 'expirationDate' THEN SET @sort_col = 'expiration_date';
    END IF;
    
    SET @sort_direction = 'ASC';
    IF p_sort_dir = 'desc' THEN SET @sort_direction = 'DESC'; END IF;
    
    SET @sql = CONCAT(@sql, ' ORDER BY ', @sort_col, ' ', @sort_direction);
    
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
END$$
DELIMITER ;


/* ============================================================
   30) sp_create_voucher
       - Create a new voucher
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_create_voucher $$
CREATE PROCEDURE sp_create_voucher(
    IN p_code VARCHAR(50),
    IN p_expiration_date DATE,
    IN p_discount_percentage DECIMAL(5,2),
    IN p_date_issued DATE,
    OUT p_voucher_id BIGINT
)
BEGIN
    INSERT INTO voucher (code, expiration_date, discount_percentage, date_issued)
    VALUES (p_code, p_expiration_date, p_discount_percentage, p_date_issued);
    
    SET p_voucher_id = LAST_INSERT_ID();
    
    SELECT voucher_id, code, expiration_date, discount_percentage, date_issued
    FROM voucher WHERE voucher_id = p_voucher_id;
END$$
DELIMITER ;


/* ============================================================
   31) sp_update_voucher
       - Update an existing voucher
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_update_voucher $$
CREATE PROCEDURE sp_update_voucher(
    IN p_voucher_id BIGINT,
    IN p_code VARCHAR(50),
    IN p_expiration_date DATE,
    IN p_discount_percentage DECIMAL(5,2),
    IN p_date_issued DATE
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    -- Check voucher exists
    SELECT COUNT(*) INTO v_exists FROM voucher WHERE voucher_id = p_voucher_id;
    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Voucher not found';
    END IF;
    
    UPDATE voucher
    SET code = COALESCE(p_code, code),
        expiration_date = COALESCE(p_expiration_date, expiration_date),
        discount_percentage = COALESCE(p_discount_percentage, discount_percentage),
        date_issued = COALESCE(p_date_issued, date_issued)
    WHERE voucher_id = p_voucher_id;
    
    SELECT voucher_id, code, expiration_date, discount_percentage, date_issued
    FROM voucher WHERE voucher_id = p_voucher_id;
END$$
DELIMITER ;


/* ============================================================
   32) sp_delete_voucher
       - Delete a voucher with dependency handling
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_delete_voucher $$
CREATE PROCEDURE sp_delete_voucher(
    IN p_voucher_id BIGINT,
    IN p_force BOOLEAN
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    DECLARE v_order_count INT DEFAULT 0;
    
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    -- Check voucher exists
    SELECT COUNT(*) INTO v_exists FROM voucher WHERE voucher_id = p_voucher_id;
    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Voucher not found';
    END IF;
    
    -- Check for orders using this voucher
    SELECT COUNT(*) INTO v_order_count FROM customer_order WHERE voucher_id = p_voucher_id;
    
    IF v_order_count > 0 AND (p_force IS NULL OR p_force = FALSE) THEN
        SIGNAL SQLSTATE '45000' 
            SET MESSAGE_TEXT = 'Voucher is used in orders. Use force=true to delete.';
    END IF;
    
    START TRANSACTION;
    
    -- Set voucher_id to NULL on orders (discount already applied in payment)
    UPDATE customer_order SET voucher_id = NULL WHERE voucher_id = p_voucher_id;
    
    -- Delete customer_voucher assignments
    DELETE FROM customer_voucher WHERE voucher_id = p_voucher_id;
    
    -- Delete the voucher
    DELETE FROM voucher WHERE voucher_id = p_voucher_id;
    
    COMMIT;
END$$
DELIMITER ;


/* ============================================================
   33) sp_assign_voucher_to_customer
       - Assign or update voucher quantity for a customer
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_assign_voucher_to_customer $$
CREATE PROCEDURE sp_assign_voucher_to_customer(
    IN p_voucher_id BIGINT,
    IN p_customer_id BIGINT,
    IN p_quantity INT
)
BEGIN
    DECLARE v_voucher_exists INT DEFAULT 0;
    DECLARE v_customer_exists INT DEFAULT 0;
    DECLARE v_assignment_exists INT DEFAULT 0;
    
    -- Check voucher exists
    SELECT COUNT(*) INTO v_voucher_exists FROM voucher WHERE voucher_id = p_voucher_id;
    IF v_voucher_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Voucher not found';
    END IF;
    
    -- Check customer exists
    SELECT COUNT(*) INTO v_customer_exists FROM customer WHERE customer_id = p_customer_id;
    IF v_customer_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Customer not found';
    END IF;
    
    -- Check if already assigned
    SELECT COUNT(*) INTO v_assignment_exists FROM customer_voucher 
    WHERE voucher_id = p_voucher_id AND customer_id = p_customer_id;
    
    IF v_assignment_exists > 0 THEN
        UPDATE customer_voucher SET quantity = p_quantity 
        WHERE voucher_id = p_voucher_id AND customer_id = p_customer_id;
    ELSE
        INSERT INTO customer_voucher (voucher_id, customer_id, quantity) 
        VALUES (p_voucher_id, p_customer_id, p_quantity);
    END IF;
    
    SELECT c.customer_id, c.full_name, c.email, cv.quantity
    FROM customer c
    JOIN customer_voucher cv ON cv.customer_id = c.customer_id
    WHERE cv.voucher_id = p_voucher_id AND cv.customer_id = p_customer_id;
END$$
DELIMITER ;


/* ============================================================
   34) sp_unassign_voucher_from_customer
       - Remove a voucher assignment from a customer
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_unassign_voucher_from_customer $$
CREATE PROCEDURE sp_unassign_voucher_from_customer(
    IN p_voucher_id BIGINT,
    IN p_customer_id BIGINT
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    -- Check assignment exists
    SELECT COUNT(*) INTO v_exists FROM customer_voucher 
    WHERE voucher_id = p_voucher_id AND customer_id = p_customer_id;
    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Assignment not found';
    END IF;
    
    DELETE FROM customer_voucher 
    WHERE voucher_id = p_voucher_id AND customer_id = p_customer_id;
END$$
DELIMITER ;


/* ============================================================
   35) sp_authenticate_staff
       - Authenticate staff login (returns staff info if valid)
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_authenticate_staff $$
CREATE PROCEDURE sp_authenticate_staff(IN p_username VARCHAR(50))
BEGIN
    SELECT staff_id, username, email, full_name, role, salary, password_hash
    FROM staff
    WHERE username = p_username;
END$$
DELIMITER ;


/* ============================================================
   36) sp_change_staff_password
       - Change staff password (caller verifies old password)
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_change_staff_password $$
CREATE PROCEDURE sp_change_staff_password(
    IN p_staff_id VARCHAR(20),
    IN p_new_password_hash VARCHAR(255)
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    -- Check staff exists
    SELECT COUNT(*) INTO v_exists FROM staff WHERE staff_id = p_staff_id;
    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Staff not found';
    END IF;
    
    UPDATE staff SET password_hash = p_new_password_hash WHERE staff_id = p_staff_id;
END$$
DELIMITER ;


/* ============================================================
   37) sp_get_staff_profile
       - Get staff profile by ID
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_get_staff_profile $$
CREATE PROCEDURE sp_get_staff_profile(IN p_staff_id VARCHAR(20))
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    SELECT COUNT(*) INTO v_exists FROM staff WHERE staff_id = p_staff_id;
    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Staff not found';
    END IF;
    
    SELECT staff_id, username, email, full_name, role, salary
    FROM staff
    WHERE staff_id = p_staff_id;
END$$
DELIMITER ;


/* ============================================================
   38) sp_update_staff_profile
       - Update staff profile (limited fields)
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_update_staff_profile $$
CREATE PROCEDURE sp_update_staff_profile(
    IN p_staff_id VARCHAR(20),
    IN p_full_name VARCHAR(100),
    IN p_email VARCHAR(100),
    IN p_salary DECIMAL(15,2)
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    -- Check staff exists
    SELECT COUNT(*) INTO v_exists FROM staff WHERE staff_id = p_staff_id;
    IF v_exists = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Staff not found';
    END IF;
    
    UPDATE staff
    SET full_name = COALESCE(p_full_name, full_name),
        email = COALESCE(p_email, email),
        salary = COALESCE(p_salary, salary)
    WHERE staff_id = p_staff_id;
    
    SELECT staff_id, username, email, full_name, role, salary
    FROM staff WHERE staff_id = p_staff_id;
END$$
DELIMITER ;
