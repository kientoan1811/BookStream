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

DELIMITER ;