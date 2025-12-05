USE bookstream;

DELIMITER $$
DROP FUNCTION IF EXISTS func_calculate_age $$
CREATE FUNCTION func_calculate_age(p_customer_id BIGINT) -- Calculate age based on customer_id
    RETURNS INT
    NOT DETERMINISTIC
    READS SQL DATA
BEGIN
    DECLARE v_birthdate DATE;
    DECLARE v_age       INT DEFAULT 0;

    -- Invalid parameter -> return 0
    IF p_customer_id IS NULL OR p_customer_id <= 0 THEN
        RETURN 0;
    END IF;

    -- Get birthdate from customer table
    SELECT c.birthdate
    INTO v_birthdate
    FROM customer AS c
    WHERE c.customer_id = p_customer_id
    LIMIT 1;

    -- If customer not found or birthdate missing -> return 0
    IF v_birthdate IS NULL THEN
        RETURN 0;
    END IF;

    -- Calculate age in years
    SET v_age = TIMESTAMPDIFF(YEAR, v_birthdate, CURDATE());

    RETURN v_age;
END$$
DELIMITER ;

DELIMITER $$
DROP FUNCTION IF EXISTS func_calculate_order_total $$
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

    -- 2. Get Discount Percentage safely
    -- Logic: check if voucher exists AND if the customer actually has quantity > 0 of it
    SELECT
        CASE
            -- If no voucher is attached to the order, discount is 0
            WHEN co.voucher_id IS NULL THEN 0
            -- If the customer_voucher record is missing OR quantity is 0, discount is 0
            WHEN cv.quantity IS NULL OR cv.quantity <= 0 THEN 0
            -- Otherwise, verify the voucher definition exists and return its percentage
            ELSE COALESCE(v.discount_percentage, 0)
            END
    INTO v_discount_pct
    FROM customer_order co
             -- Join to get the discount value definition
             LEFT JOIN voucher v ON co.voucher_id = v.voucher_id
        -- Join to check if the customer actually owns this voucher in their wallet
             LEFT JOIN customer_voucher cv ON co.customer_id = cv.customer_id AND co.voucher_id = cv.voucher_id
    WHERE co.order_id = p_order_id;

    -- Safety check if query returned NULL (e.g. order doesn't exist)
    SET v_discount_pct = COALESCE(v_discount_pct, 0);

    -- 3. Apply Math
    SET v_final_total = v_subtotal * (1 - (v_discount_pct / 100));

    RETURN v_final_total;
END$$
DELIMITER ;

/* ============================================================
   1) get_customer_spending(customer_id)
      - Sum total spent for Completed orders with Completed payments
      - Uses CURSOR + LOOP + IF + input validation
   ============================================================ */
DELIMITER $$
DROP FUNCTION IF EXISTS get_customer_spending $$
CREATE FUNCTION get_customer_spending(p_customer_id BIGINT) -- Total amount a customer has spent
    RETURNS DECIMAL(12,2)
    DETERMINISTIC
    READS SQL DATA
BEGIN
    -- Working variables
    DECLARE v_total   DECIMAL(12,2) DEFAULT 0;
    DECLARE v_amount  DECIMAL(12,2);
    DECLARE v_exists  INT DEFAULT 0;
    DECLARE done      INT DEFAULT 0;

    -- Cursor over customer's payments
    DECLARE cur_pay CURSOR FOR
        SELECT pay.total_amount
        FROM customer_order AS co
                 JOIN payment        AS pay ON pay.order_id = co.order_id
        WHERE co.customer_id  = p_customer_id
          AND co.order_status = 'Completed'
          AND pay.status      = 'Completed';

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;


    -- 1) Validate input

    IF p_customer_id IS NULL OR p_customer_id <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid customer_id';
    END IF;

    -- Check existence of customer; if missing, return 0
    SELECT COUNT(*)
    INTO v_exists
    FROM customer
    WHERE customer_id = p_customer_id;

    IF v_exists = 0 THEN
        RETURN 0.00;
    END IF;

    -- 2) Sum spending via CURSOR + LOOP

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
DELIMITER ;

/* ============================================================
   2) get_monthly_revenue_for_product(product_id, year, month)
      - Gross revenue for all products in a given month (quantity * price)
      - Only includes orders and payments with status Completed
      - Uses CURSOR + LOOP + IF + input validation
   ============================================================ */
DELIMITER $$
DROP FUNCTION IF EXISTS get_monthly_revenue $$
CREATE FUNCTION get_monthly_revenue(
    p_year  INT,
    p_month INT
)
    RETURNS DECIMAL(12,2)
    DETERMINISTIC
    READS SQL DATA
BEGIN
    DECLARE v_total   DECIMAL(12,2) DEFAULT 0;  -- monthly revenue total
    DECLARE v_amount  DECIMAL(12,2);           -- each order total_amount
    DECLARE done      INT DEFAULT 0;

    -- Cursor: iterate all payments of Completed orders in the month
    DECLARE cur_pay CURSOR FOR
        SELECT pay.total_amount
        FROM customer_order AS co
                 JOIN payment        AS pay ON pay.order_id = co.order_id
        WHERE co.order_status = 'Completed'
          AND pay.status      = 'Completed'
          AND YEAR(co.order_date)  = p_year
          AND MONTH(co.order_date) = p_month;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

    -- 1) Validate input params



    IF p_year IS NULL OR p_year < 2000 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid year parameter';
    END IF;

    IF p_month IS NULL OR p_month < 1 OR p_month > 12 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Invalid month parameter';
    END IF;

    -- 2) Sum monthly revenue via CURSOR + LOOP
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
DELIMITER ;

/* ============================================================
   3) get_avg_rating(product_id)
      - Average rating 1–5 for a product, COALESCE to 0.00
      - Uses AVG aggregate with input parameter in WHERE
   ============================================================ */
DELIMITER $$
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

    RETURN ROUND(v_avg, 2);
END$$
DELIMITER ;

/* ============================================================
   4) get_sold_a_product_type(product_id)
      - Total quantity sold for a product
      - Only counts orders/payments with status Completed
   ============================================================ */
DELIMITER $$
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
