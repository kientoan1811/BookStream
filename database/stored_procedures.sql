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

