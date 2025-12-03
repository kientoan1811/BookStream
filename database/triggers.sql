USE bookstream;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_staff_id_prefix $$
CREATE TRIGGER trg_staff_id_prefix 
BEFORE INSERT ON staff
FOR EACH ROW 
BEGIN
    DECLARE next_suffix INT;

    IF NEW.staff_id IS NULL OR NEW.staff_id = '' THEN
        SELECT COALESCE(MAX(CAST(SUBSTRING(staff_id, 4) AS UNSIGNED)), 0) + 1
        INTO next_suffix
        FROM staff;
        SET NEW.staff_id = CONCAT('EMP', LPAD(next_suffix, 3, '0'));

    ELSEIF NEW.staff_id REGEXP '^[0-9]+$' THEN
        SET NEW.staff_id = CONCAT('EMP', LPAD(NEW.staff_id, 3, '0'));
        END IF;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_format_staff_id $$
CREATE TRIGGER trg_format_staff_id
BEFORE INSERT ON customer_order
FOR EACH ROW
BEGIN
    DECLARE next_suffix INT;

    IF NEW.staff_id IS NULL OR NEW.staff_id = '' THEN
        SELECT COALESCE(MAX(CAST(SUBSTRING(staff_id, 4) AS UNSIGNED)), 0) + 1
        INTO next_suffix
        FROM staff;
        SET NEW.staff_id = CONCAT('EMP', LPAD(next_suffix, 3, '0'));

    ELSEIF NEW.staff_id REGEXP '^[0-9]+$' THEN
        SET NEW.staff_id = CONCAT('EMP', LPAD(NEW.staff_id, 3, '0'));
        END IF;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_staff_supervision_format $$
CREATE TRIGGER trg_staff_supervision_format
BEFORE INSERT ON staff_supervision
FOR EACH ROW 
BEGIN
    IF NEW.supervisor_id REGEXP '^[0-9]+$' THEN
        SET NEW.supervisor_id = CONCAT('EMP', LPAD(NEW.supervisor_id, 3, '0'));
    END IF;

    IF NEW.supervisee_id REGEXP '^[0-9]+$' THEN
        SET NEW.supervisee_id = CONCAT('EMP', LPAD(NEW.supervisee_id, 3, '0'));
    END IF;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_prevent_supervision_cycle $$
CREATE TRIGGER trg_prevent_supervision_cycle
BEFORE INSERT ON staff_supervision
FOR EACH ROW
BEGIN
    DECLARE cycle_found INT DEFAULT 0;

    -- Recursive CTE to check if the NEW.supervisor is already a subordinate of NEW.supervisee
    WITH RECURSIVE hierarchy AS (
        -- Anchor: Start with the person being supervised (NEW.supervisee)
        SELECT supervisee_id 
        FROM staff_supervision 
        WHERE supervisor_id = NEW.supervisee_id
        
        UNION ALL
        
        -- Recursive step: Find who they supervise
        SELECT ss.supervisee_id
        FROM staff_supervision ss
        INNER JOIN hierarchy h ON ss.supervisor_id = h.supervisee_id
    )
    -- If we find the NEW.supervisor_id in the downstream list of NEW.supervisee_id, it's a cycle
    SELECT COUNT(*) INTO cycle_found 
    FROM hierarchy 
    WHERE supervisee_id = NEW.supervisor_id;

    IF cycle_found > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Violation: Supervision cycle detected. A subordinate cannot supervise their superior.';
    END IF;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_check_supervisor_role_insert $$
CREATE TRIGGER trg_check_supervisor_role_insert
BEFORE INSERT ON staff_supervision
FOR EACH ROW
BEGIN
    DECLARE v_role VARCHAR(20);
    
    -- Check the role of the supervisor
    SELECT role INTO v_role 
    FROM staff 
    WHERE staff_id = NEW.supervisor_id;
    
    IF v_role <> 'Manager' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Violation: Only staff with Manager role can be supervisors.';
    END IF;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_check_supervisor_role_update $$
CREATE TRIGGER trg_check_supervisor_role_update
BEFORE UPDATE ON staff_supervision
FOR EACH ROW
BEGIN
    DECLARE v_role VARCHAR(20);
    
    SELECT role INTO v_role 
    FROM staff 
    WHERE staff_id = NEW.supervisor_id;
    
    IF v_role <> 'Manager' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Violation: Only staff with Manager role can be supervisors.';
    END IF;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_book_pub_date_insert $$
CREATE TRIGGER trg_book_pub_date_insert
BEFORE INSERT ON book
FOR EACH ROW
BEGIN
    IF NEW.publication_date > CURDATE() THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Violation: Publication date cannot be in the future.';
    END IF;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_book_pub_date_update $$
CREATE TRIGGER trg_book_pub_date_update
BEFORE UPDATE ON book
FOR EACH ROW
BEGIN
    IF NEW.publication_date > CURDATE() THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Violation: Publication date cannot be in the future.';
    END IF;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_calculate_payment_total $$
CREATE TRIGGER trg_calculate_payment_total
BEFORE INSERT ON payment
FOR EACH ROW
BEGIN
    SET NEW.total_amount = func_calculate_order_total(NEW.order_id);
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_update_payment_on_product_insert $$
CREATE TRIGGER trg_update_payment_on_product_insert
AFTER INSERT ON order_product
FOR EACH ROW
BEGIN
    UPDATE payment 
    SET total_amount = func_calculate_order_total(NEW.order_id)
    WHERE order_id = NEW.order_id;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_update_payment_on_product_update $$
CREATE TRIGGER trg_update_payment_on_product_update
AFTER UPDATE ON order_product
FOR EACH ROW
BEGIN
    -- Only recalculate if the quantity or product changed, to save performance
    IF NEW.quantity <> OLD.quantity OR NEW.product_id <> OLD.product_id THEN
        UPDATE payment 
        SET total_amount = func_calculate_order_total(NEW.order_id)
        WHERE order_id = NEW.order_id;
    END IF;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_update_payment_on_product_delete $$
CREATE TRIGGER trg_update_payment_on_product_delete
AFTER DELETE ON order_product
FOR EACH ROW
BEGIN
    -- We must use OLD.order_id to know which order the item was removed from
    UPDATE payment 
    SET total_amount = func_calculate_order_total(OLD.order_id)
    WHERE order_id = OLD.order_id;
END$$
DELIMITER ;

DELIMITER $$
DROP TRIGGER IF EXISTS trg_supervision_salary $$
CREATE TRIGGER trg_supervision_salary
BEFORE INSERT ON staff_supervision
FOR EACH ROW
BEGIN
    DECLARE v_super_salary DECIMAL(12,2);
    DECLARE v_sub_salary DECIMAL(12,2);

    SELECT salary INTO v_super_salary FROM staff WHERE staff_id = NEW.supervisor_id;
    SELECT salary INTO v_sub_salary FROM staff WHERE staff_id = NEW.supervisee_id;

    IF v_super_salary IS NULL OR v_sub_salary IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Both supervisor and supervisee must exist in the staff table';
    END IF;

    IF v_super_salary <= v_sub_salary THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Supervisor salary must be higher than supervisee salary';
    END IF;
END $$

DELIMITER ;