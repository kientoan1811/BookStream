USE bookstream;

/* ============================================================
   1) sp_get_young_customers
      - Lọc khách hàng trẻ hơn min_age
      - Dùng func_calculate_age(birthdate)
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
      - Hoàn tất 1 đơn hàng an toàn (trừ stock + đổi trạng thái)
      - Có kiểm tra order_id hợp lệ + order tồn tại
      - Có EXIT HANDLER để ROLLBACK nếu lỗi SQL
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_complete_order $$
CREATE PROCEDURE sp_complete_order(IN p_order_id BIGINT)
BEGIN
    DECLARE v_current_status VARCHAR(20);
    DECLARE v_order_exists   INT DEFAULT 0;

    -- Nếu có bất kỳ lỗi SQL nào sau khi START TRANSACTION, sẽ ROLLBACK
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
    END;

    -- 0. Validate input
    IF p_order_id IS NULL OR p_order_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid order_id.';
    END IF;

    -- 1. Kiểm tra order có tồn tại không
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

    -- Chỉ được complete nếu đang Pending / Processing
    IF v_current_status = 'Completed' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Order is already completed.';
    ELSEIF v_current_status = 'Cancelled' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Cannot complete a cancelled order.';
    END IF;

    -- 3. START TRANSACTION (all-or-nothing)
    START TRANSACTION;

    -- A. Deduct Stock (sẽ fail nếu stock < 0 do CHECK constraint)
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
      - Báo cáo doanh thu theo product trong khoảng ngày
      - gross_revenue: tổng quantity * price (trước giảm giá)
      - associated_net_revenue: tổng payment.total_amount của
        các order Completed có bán product đó (sau voucher,
        nhưng tính theo cấp độ order, không phân bổ theo quantity)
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
      - Phân nhóm khách hàng theo tổng chi tiêu & số đơn
      - Dùng payment.total_amount (sau voucher)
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
    WHERE co.order_status = 'Completed'
    GROUP BY p.product_id
    ORDER BY quantity DESC
    -- Use the input parameter here
    LIMIT in_limit;
END$$
DELIMITER ;


/* ============================================================
   6) sp_get_admin_product_details
      - Lấy thông tin chi tiết sản phẩm cho admin
      - Thay thế: list_products, list_books, list_non_books, _fetch_admin_product
      - Logic:
        + Nếu p_product_id được cung cấp -> trả về 1 sản phẩm
        + Nếu p_filter_type = 'book' -> chỉ trả về sách
        + Nếu p_filter_type = 'non_book' -> chỉ trả về non-book
        + Nếu cả hai NULL -> trả về tất cả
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
        -- Nếu p_product_id được cung cấp, lọc theo product_id
        (p_product_id IS NULL OR p.product_id = p_product_id)
        -- Nếu p_filter_type = 'book', chỉ lấy sách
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
      - Tìm kiếm và lọc sách cho admin
      - Thay thế: query_books trong Python
      - Hỗ trợ: Search, Category Filter, Stock Filter, Sorting
      - Parameters:
        + p_search: tìm theo tên sản phẩm (LIKE)
        + p_category: lọc theo category (LIKE)
        + p_stock_filter: 'in' (còn hàng), 'low' (sắp hết), 'out' (hết hàng), NULL (tất cả)
        + p_sort_by: 'name', 'price', 'stock', 'sold'
        + p_sort_dir: 'asc' hoặc 'desc'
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
    -- Tạo bảng tạm để lưu kết quả trước khi lọc stock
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

    -- Trả về kết quả với stock filter và sorting
    -- Sử dụng prepared statement để xử lý dynamic ORDER BY
    SET @sql = 'SELECT * FROM temp_books WHERE 1=1';
    
    -- Áp dụng stock filter
    IF p_stock_filter = 'in' THEN
        SET @sql = CONCAT(@sql, ' AND stock_status NOT IN (''out_of_stock'', ''low_stock'')');
    ELSEIF p_stock_filter = 'low' THEN
        SET @sql = CONCAT(@sql, ' AND stock_status = ''low_stock''');
    ELSEIF p_stock_filter = 'out' THEN
        SET @sql = CONCAT(@sql, ' AND stock_status = ''out_of_stock''');
    END IF;
    
    -- Áp dụng sorting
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
    
    -- Dọn dẹp
    DROP TEMPORARY TABLE IF EXISTS temp_books;
END$$
DELIMITER ;


/* ============================================================
   8) sp_list_orders
      - Liệt kê đơn hàng với filter, search, sort
      - Thay thế: list_orders, query_orders trong Python
      - Parameters:
        + p_search: tìm theo tên khách hàng, order_id, email
        + p_status_filter: 'Pending', 'Processing', 'Completed', 'Cancelled', NULL (tất cả)
        + p_sort_by: 'orderId', 'orderDate', 'total', 'customerName'
        + p_sort_dir: 'asc' hoặc 'desc'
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
    -- Tạo bảng tạm để lưu kết quả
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
        op_pay.provider AS payment_provider,
        ip_pay.invoice_id AS invoice_id,
        ip_pay.physical_address AS payment_address,
        sr.address AS shipping_address,
        sr.method AS shipping_method,
        sr.status AS shipping_status,
        (SELECT SUM(op.quantity) FROM order_product op WHERE op.order_id = co.order_id) AS item_count
    FROM customer_order co
    LEFT JOIN customer c ON c.customer_id = co.customer_id
    LEFT JOIN payment py ON py.order_id = co.order_id
    LEFT JOIN online_payment op_pay ON op_pay.payment_id = py.payment_id
    LEFT JOIN in_person_payment ip_pay ON ip_pay.payment_id = py.payment_id
    LEFT JOIN shipping_record sr ON sr.order_id = co.order_id
    WHERE
        -- Search filter (use COLLATE to avoid collation mismatch)
        (p_search IS NULL OR p_search = '' 
         OR LOWER(c.full_name) LIKE LOWER(CONCAT('%', p_search, '%')) COLLATE utf8mb4_unicode_ci
         OR CAST(co.order_id AS CHAR) LIKE CONCAT('%', p_search, '%') COLLATE utf8mb4_unicode_ci
         OR LOWER(c.email) LIKE LOWER(CONCAT('%', p_search, '%')) COLLATE utf8mb4_unicode_ci)
        -- Status filter
        AND (p_status_filter IS NULL OR p_status_filter = '' OR p_status_filter = 'all'
             OR co.order_status = p_status_filter COLLATE utf8mb4_unicode_ci);

    -- Dynamic ORDER BY với prepared statement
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
      - Lấy chi tiết đơn hàng theo order_id
      - Thay thế: get_order_by_id trong Python
      - Trả về thông tin order, customer, payment, shipping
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

    -- Trả về thông tin order chính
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
        op_pay.provider AS online_provider,
        ip_pay.invoice_id,
        ip_pay.physical_address AS payment_address,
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
    LEFT JOIN online_payment op_pay ON op_pay.payment_id = py.payment_id
    LEFT JOIN in_person_payment ip_pay ON ip_pay.payment_id = py.payment_id
    LEFT JOIN shipping_record sr ON sr.order_id = co.order_id
    LEFT JOIN voucher v ON v.voucher_id = co.voucher_id
    WHERE co.order_id = p_order_id;
END$$
DELIMITER ;


/* ============================================================
   10) sp_get_order_items
       - Lấy danh sách sản phẩm trong đơn hàng
       - Dùng kèm với sp_get_order_details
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
       - Cập nhật trạng thái đơn hàng
       - Thay thế: update_order_status trong Python
       - Tự động cập nhật payment status tương ứng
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
   12) sp_create_order
       - Tạo đơn hàng mới (admin tạo cho customer)
       - Thay thế: create_order_for_customer trong Python
       - Transaction: tạo order, order_product, payment, shipping
       - Có EXIT HANDLER để ROLLBACK nếu lỗi
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_create_order $$
CREATE PROCEDURE sp_create_order(
    IN p_customer_id BIGINT,
    IN p_staff_id VARCHAR(20),
    IN p_voucher_id BIGINT,
    IN p_payment_method VARCHAR(20),
    IN p_payment_provider VARCHAR(50),
    IN p_shipping_address VARCHAR(255),
    IN p_shipping_method VARCHAR(50),
    IN p_mark_completed BOOLEAN,
    OUT p_new_order_id BIGINT
)
BEGIN
    DECLARE v_customer_exists INT DEFAULT 0;
    DECLARE v_staff_exists INT DEFAULT 0;
    DECLARE v_voucher_valid INT DEFAULT 0;
    DECLARE v_initial_status VARCHAR(20);
    DECLARE v_payment_status VARCHAR(20);
    DECLARE v_shipping_status VARCHAR(20);
    DECLARE v_payment_id BIGINT;
    DECLARE v_customer_address VARCHAR(255);
    DECLARE v_transaction_ref VARCHAR(50);
    DECLARE v_invoice_id VARCHAR(50);
    
    -- Exit handler for errors
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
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
        SELECT COUNT(*) INTO v_voucher_valid
        FROM customer_voucher cv
        JOIN voucher v ON v.voucher_id = cv.voucher_id
        WHERE cv.voucher_id = p_voucher_id 
          AND cv.customer_id = p_customer_id 
          AND cv.quantity > 0;
        
        IF v_voucher_valid = 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Voucher not available for this customer';
        END IF;
    END IF;
    
    -- Determine statuses
    SET v_initial_status = IF(p_mark_completed, 'Completed', 'Pending');
    SET v_payment_status = IF(p_mark_completed, 'Completed', 'Pending');
    SET v_shipping_status = IF(p_mark_completed, 'Delivered', 'Preparing');
    
    -- Start transaction
    START TRANSACTION;
    
    -- 1. Create order
    INSERT INTO customer_order (customer_id, staff_id, voucher_id, order_status, order_date)
    VALUES (p_customer_id, p_staff_id, p_voucher_id, v_initial_status, NOW());
    
    SET p_new_order_id = LAST_INSERT_ID();
    
    -- 2. Decrement voucher quantity if used
    IF p_voucher_id IS NOT NULL THEN
        DELETE FROM customer_voucher 
        WHERE voucher_id = p_voucher_id AND customer_id = p_customer_id AND quantity = 1;
        
        UPDATE customer_voucher 
        SET quantity = quantity - 1 
        WHERE voucher_id = p_voucher_id AND customer_id = p_customer_id;
    END IF;
    
    -- 3. Create payment record
    SET v_transaction_ref = CONCAT('PAY', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), p_new_order_id);
    
    INSERT INTO payment (order_id, status, transaction_reference, total_amount)
    VALUES (p_new_order_id, v_payment_status, v_transaction_ref, 0);
    
    SET v_payment_id = LAST_INSERT_ID();
    
    -- 4. Create payment type record
    IF p_payment_method = 'online' THEN
        INSERT INTO online_payment (payment_id, provider, timestamp)
        VALUES (v_payment_id, COALESCE(p_payment_provider, 'Admin'), NOW());
    ELSE
        SET v_invoice_id = CONCAT('INV', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), p_new_order_id);
        INSERT INTO in_person_payment (payment_id, invoice_id, physical_address)
        VALUES (v_payment_id, v_invoice_id, COALESCE(p_shipping_address, v_customer_address));
    END IF;
    
    -- 5. Create shipping record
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
   13) sp_add_order_item
       - Thêm sản phẩm vào đơn hàng
       - Kiểm tra stock và trừ stock
       - Dùng sau khi gọi sp_create_order
   ============================================================ */
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_add_order_item $$
CREATE PROCEDURE sp_add_order_item(
    IN p_order_id BIGINT,
    IN p_product_id BIGINT,
    IN p_quantity INT
)
BEGIN
    DECLARE v_stock INT;
    DECLARE v_product_name VARCHAR(255);
    
    -- Check product exists and has enough stock
    SELECT stock_quantity, name INTO v_stock, v_product_name
    FROM product WHERE product_id = p_product_id;
    
    IF v_stock IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Product not found';
    END IF;
    
    IF v_stock < p_quantity THEN
        SET @err_msg = CONCAT('Insufficient stock for product: ', v_product_name);
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = @err_msg;
    END IF;
    
    -- Insert order item
    INSERT INTO order_product (order_id, product_id, quantity)
    VALUES (p_order_id, p_product_id, p_quantity);
    
    -- Reduce stock
    UPDATE product 
    SET stock_quantity = stock_quantity - p_quantity 
    WHERE product_id = p_product_id;
END$$
DELIMITER ;


/* ============================================================
   14) sp_calculate_order_totals
       - Tính tổng đơn hàng với voucher
       - Thay thế: calculate_order_totals trong Python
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
    
    -- Tạo bảng tạm từ danh sách products
    DROP TEMPORARY TABLE IF EXISTS temp_items;
    CREATE TEMPORARY TABLE temp_items (
        product_id BIGINT,
        quantity INT
    );
    
    -- Parse product_ids và quantities (comma-separated)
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

