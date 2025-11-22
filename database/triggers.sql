USE bookstream;

DROP TRIGGER IF EXISTS trg_staff_id_prefix

DELIMITER $$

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

DELIMITER;

DROP TRIGGER IF EXISTS trg_format_staff_id;
DELIMITER $$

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

DROP TRIGGER IF EXISTS trg_staff_supervision_format;

DELIMITER $$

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

DROP TRIGGER IF EXISTS trg_calculate_payment_total;

DELIMITER $$

CREATE TRIGGER trg_calculate_payment_total
BEFORE INSERT ON payment
FOR EACH ROW
BEGIN
    SET NEW.total_amount = func_calculate_order_total(NEW.order_id);
END$$

DELIMITER ;

DROP TRIGGER IF EXISTS trg_supervision_salary;

DELIMITER $$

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