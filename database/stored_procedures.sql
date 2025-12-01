USE bookstream;
DELIMITER $$    

DROP PROCEDURE IF EXISTS sp_get_young_customers;

DELIMITER $$

CREATE PROCEDURE sp_get_young_customers(IN min_age INT)
BEGIN
    -- USAGE: Finds customers strictly younger than the input parameter
    -- Satisfies: "Queries with WHERE", "Input parameters", "Control statements"
    
    IF min_age < 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Age cannot be negative';
    ELSE
        SELECT 
            c.customer_id, 
            c.full_name, 
            c.email,
            func_calculate_age(c.customer_id) AS current_age -- Calling your function here
        FROM customer c
        HAVING current_age < min_age -- Using derived value in HAVING
        ORDER BY current_age ASC;
    END IF;
END$$

DELIMITER ;

DROP PROCEDURE IF EXISTS sp_complete_order;

DELIMITER $$

CREATE PROCEDURE sp_complete_order(IN p_order_id BIGINT)
BEGIN
    DECLARE v_current_status VARCHAR(20);
    
    -- 1. Check current status
    SELECT order_status INTO v_current_status 
    FROM customer_order WHERE order_id = p_order_id;
    
    -- 2. Validation: Can only complete 'Pending' or 'Processing' orders
    IF v_current_status = 'Completed' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Order is already completed.';
    ELSEIF v_current_status = 'Cancelled' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot complete a cancelled order.';
    END IF;

    -- 3. START TRANSACTION (All or Nothing)
    START TRANSACTION;

    -- A. Deduct Stock (This will fail if stock < 0 due to Table Check Constraint)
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

DELIMITER $$

/* ============================================================
   1) sp_manager_sales_summary
      - Tóm tắt doanh thu theo từng product trong 1 khoảng ngày
      - SELECT + WHERE + ORDER BY + GROUP BY + HAVING, join 4 bảng
   ============================================================ */
DROP PROCEDURE IF EXISTS sp_manager_sales_summary $$
CREATE PROCEDURE sp_manager_sales_summary(
    IN p_start_date  DATE,
    IN p_end_date    DATE,
    IN p_min_revenue DECIMAL(12,2)
)
BEGIN
    /*
      Mỗi dòng = 1 product:
        - total_orders : số đơn Completed có bán product đó
        - total_quantity: tổng số lượng bán
        - gross_revenue: SUM(quantity * price)
      Chỉ lấy các product có gross_revenue >= p_min_revenue.
    */

    SELECT
        p.product_id,
        p.name AS product_name,
        COUNT(DISTINCT co.order_id)          AS total_orders,
        SUM(op.quantity)                     AS total_quantity,
        SUM(op.quantity * p.price)           AS gross_revenue
    FROM customer_order AS co
    JOIN order_product  AS op   ON co.order_id    = op.order_id
    JOIN product        AS p    ON p.product_id   = op.product_id
    JOIN payment        AS pay  ON pay.order_id   = co.order_id
    WHERE pay.status = 'Completed'
      AND co.order_status = 'Completed'
      AND DATE(co.order_date) BETWEEN p_start_date AND p_end_date
    GROUP BY p.product_id, p.name
    HAVING gross_revenue >= p_min_revenue
    ORDER BY gross_revenue DESC;
END$$


/* ============================================================
   2) sp_manager_customer_segmentation
      - Phân nhóm khách hàng theo tổng chi tiêu & số đơn trong khoảng ngày
      - SELECT + WHERE + ORDER BY + GROUP BY + HAVING, join 3 bảng
   ============================================================ */
DROP PROCEDURE IF EXISTS sp_manager_customer_segmentation $$
CREATE PROCEDURE sp_manager_customer_segmentation(
    IN p_start_date DATE,
    IN p_end_date   DATE,
    IN p_min_total  DECIMAL(12,2),
    IN p_min_orders INT
)
BEGIN
    /*
      Mỗi dòng = 1 customer:
        - order_count, total_spent
        - segment: Gold / Silver / Bronze
      Chỉ lấy khách có order_count >= p_min_orders và total_spent >= p_min_total.
    */

    SELECT
        c.customer_id,
        c.full_name,
        c.email,
        COUNT(DISTINCT co.order_id) AS order_count,
        SUM(pay.total_amount)       AS total_spent,
        CASE
            WHEN SUM(pay.total_amount) >= 5000000 THEN 'Gold'
            WHEN SUM(pay.total_amount) >= 2000000 THEN 'Silver'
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

DROP PROCEDURE IF EXISTS sp_get_top_n_best_selling_products;

DELIMITER $$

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
END $$

DELIMITER ;