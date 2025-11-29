USE bookstream;

DROP FUNCTION IF EXISTS func_calculate_age;

DELIMITER $$

CREATE FUNCTION func_calculate_age(birthdate DATE) 
RETURNS INT
NOT DETERMINISTIC
READS SQL DATA
BEGIN
    -- This performs the calculation relevant to business topic
    DECLARE calculated_age INT;
    
    IF birthdate IS NULL THEN
        RETURN 0;
    END IF;

    SET calculated_age = TIMESTAMPDIFF(YEAR, birthdate, CURDATE());
    
    RETURN calculated_age;
END$$

DELIMITER ;

DROP FUNCTION IF EXISTS func_calculate_order_total;

DELIMITER $$

CREATE FUNCTION func_calculate_order_total(p_order_id BIGINT) 
RETURNS DECIMAL(12,2)
NOT DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_subtotal DECIMAL(12,2);
    DECLARE v_discount_pct DECIMAL(5,2);
    DECLARE v_final_total DECIMAL(12,2);

    -- 1. Calculate Subtotal (Sum of Quantity * Price)
    SELECT COALESCE(SUM(op.quantity * p.price), 0)
    INTO v_subtotal
    FROM order_product op
    JOIN product p ON op.product_id = p.product_id
    WHERE op.order_id = p_order_id;

    -- 2. Get Discount Percentage from Voucher (if exists)
    SELECT COALESCE(v.discount_percentage, 0)
    INTO v_discount_pct
    FROM customer_order co
    LEFT JOIN voucher v ON co.voucher_id = v.voucher_id
    WHERE co.order_id = p_order_id;

    -- 3. Apply Math
    SET v_final_total = v_subtotal * (1 - (v_discount_pct / 100));

    RETURN v_final_total;
END$$


/* ============================================================
   1) get_customer_spending(customer_id)
      - Tính tổng tiền đã chi cho tất cả đơn Completed & thanh toán Completed
      - Dùng CURSOR + LOOP + IF + kiểm tra tham số
   ============================================================ */
DROP FUNCTION IF EXISTS get_customer_spending $$
CREATE FUNCTION get_customer_spending(p_customer_id BIGINT)
RETURNS DECIMAL(12,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_total     DECIMAL(12,2) DEFAULT 0;
    DECLARE v_amount    DECIMAL(12,2);
    DECLARE done        INT DEFAULT 0;

    -- Cursor duyệt qua tất cả payment của customer
    DECLARE cur_pay CURSOR FOR
        SELECT pay.total_amount
        FROM payment       AS pay
        JOIN customer_order AS co ON co.order_id = pay.order_id
        WHERE co.customer_id = p_customer_id
          AND co.order_status = 'Completed'
          AND pay.status = 'Completed';

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

    -- Kiểm tra tham số
    IF p_customer_id IS NULL OR p_customer_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid customer_id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM customer WHERE customer_id = p_customer_id) THEN
        SIGNAL SQLSTATE '46000'
            SET MESSAGE_TEXT = 'Customer not found';
    END IF;

    -- Tính tổng bằng cursor
    OPEN cur_pay;
    read_loop: LOOP
        FETCH cur_pay INTO v_amount;
        IF done = 1 THEN
            LEAVE read_loop;
        END IF;
        SET v_total = v_total + COALESCE(v_amount, 0);
    END LOOP;
    CLOSE cur_pay;

    RETURN v_total;
END$$


/* ============================================================
   2) get_monthly_revenue_for_product(product_id, year, month)
      - Doanh thu (gross) của 1 product trong 1 tháng (số lượng * price)
      - Chỉ tính đơn + payment Completed
      - Dùng CURSOR + LOOP + IF + kiểm tra tham số
   ============================================================ */
DROP FUNCTION IF EXISTS get_monthly_revenue_for_product $$
CREATE FUNCTION get_monthly_revenue_for_product(
    p_product_id BIGINT,
    p_year       INT,
    p_month      INT
)
RETURNS DECIMAL(12,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_total  DECIMAL(12,2) DEFAULT 0;
    DECLARE v_price  DECIMAL(12,2);
    DECLARE v_qty    INT;
    DECLARE done     INT DEFAULT 0;

    DECLARE cur_lines CURSOR FOR
        SELECT op.quantity, p.price
        FROM order_product   AS op
        JOIN customer_order  AS co  ON co.order_id = op.order_id
        JOIN payment         AS pay ON pay.order_id = co.order_id
        JOIN product         AS p   ON p.product_id = op.product_id
        WHERE op.product_id = p_product_id
          AND co.order_status = 'Completed'
          AND pay.status = 'Completed'
          AND YEAR(co.order_date)  = p_year
          AND MONTH(co.order_date) = p_month;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

    -- Kiểm tra tham số
    IF p_product_id IS NULL OR p_product_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid product_id';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM product WHERE product_id = p_product_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Product not found';
    END IF;

    IF p_year IS NULL OR p_year < 2000 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid year parameter';
    END IF;

    IF p_month IS NULL OR p_month < 1 OR p_month > 12 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid month parameter';
    END IF;

    -- Tính doanh thu
    OPEN cur_lines;
    read_loop: LOOP
        FETCH cur_lines INTO v_qty, v_price;
        IF done = 1 THEN
            LEAVE read_loop;
        END IF;
        SET v_total = v_total + v_qty * v_price;
    END LOOP;
    CLOSE cur_lines;

    RETURN v_total;
END$$


/* ============================================================
   3) get_avg_rating(product_id)
      - Điểm rating trung bình 1–5 cho product, COALESCE về 0.00
      - Dùng aggregate AVG + tham số trong WHERE
   ============================================================ */
DROP FUNCTION IF EXISTS get_avg_rating $$
CREATE FUNCTION get_avg_rating(p_product_id BIGINT)
RETURNS DECIMAL(3,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_avg DECIMAL(3,2);

    IF p_product_id IS NULL OR p_product_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid product_id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM product WHERE product_id = p_product_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Product not found';
    END IF;

    SELECT AVG(r.rating)
    INTO v_avg
    FROM review AS r
    WHERE r.product_id = p_product_id;

    RETURN COALESCE(ROUND(v_avg, 2), 0.00);
END$$


/* ============================================================
   4) get_sold_a_product_type(product_id)
      - Tổng số lượng đã bán của 1 product
      - Chỉ tính đơn + payment Completed
   ============================================================ */
DROP FUNCTION IF EXISTS get_sold_a_product_type $$
CREATE FUNCTION get_sold_a_product_type(p_product_id BIGINT)
RETURNS INT
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_qty INT;

    IF p_product_id IS NULL OR p_product_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid product_id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM product WHERE product_id = p_product_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Product not found';
    END IF;

    SELECT COALESCE(SUM(op.quantity), 0)
    INTO v_qty
    FROM order_product  AS op
    JOIN customer_order AS co  ON co.order_id = op.order_id
    JOIN payment        AS pay ON pay.order_id = co.order_id
    WHERE op.product_id = p_product_id
      AND co.order_status = 'Completed'
      AND pay.status = 'Completed';

    RETURN v_qty;
END$$

DELIMITER ;