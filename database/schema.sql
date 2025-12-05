DROP DATABASE IF EXISTS bookstream;
CREATE DATABASE bookstream ;
USE bookstream;

-- DBA task: create sManager account with full privileges on this schema
CREATE USER IF NOT EXISTS 'sManager'@'%' IDENTIFIED BY 'sManager@123';
GRANT ALL PRIVILEGES ON bookstream.* TO 'sManager'@'%';
FLUSH PRIVILEGES;

-- Master data ----------------------------------------------------------------
CREATE TABLE manufacturer (
                              tax_id_number VARCHAR(20) PRIMARY KEY,
                              company_name VARCHAR(150) NOT NULL UNIQUE,
                              address VARCHAR(255) NOT NULL,
                              website VARCHAR(255),
                              phone_no VARCHAR(25) NOT NULL
);

CREATE TABLE publisher (
                           publisher_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                           name VARCHAR(150) NOT NULL UNIQUE,
                           website VARCHAR(255),
                           address VARCHAR(255) NOT NULL,
                           specialization VARCHAR(150)
);
CREATE TABLE staff (
                       staff_id CHAR(7) PRIMARY KEY,
                       full_name VARCHAR(150) NOT NULL,
                       username VARCHAR(50) NOT NULL UNIQUE,
                       email VARCHAR(150) NOT NULL UNIQUE,
                       password_hash VARCHAR(255) NOT NULL,
                       role ENUM('Sales','Manager','Admin') NOT NULL,
                       salary DECIMAL(12,2) NOT NULL CHECK (salary >= 0)
);

CREATE TABLE staff_supervision (
                                   supervisor_id CHAR(7) NOT NULL,
                                   supervisee_id CHAR(7) NOT NULL UNIQUE,
                                   PRIMARY KEY (supervisor_id, supervisee_id),
                                   CONSTRAINT fk_supervision_supervisor FOREIGN KEY (supervisor_id)
                                       REFERENCES staff (staff_id)
                                       ON DELETE CASCADE,
                                   CONSTRAINT fk_supervision_supervisee FOREIGN KEY (supervisee_id)
                                       REFERENCES staff (staff_id)
                                       ON DELETE CASCADE,
                                   CONSTRAINT chk_supervision_pair CHECK (supervisor_id <> supervisee_id)
);

CREATE TABLE customer (
                          customer_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                          full_name VARCHAR(150) NOT NULL,
                          username VARCHAR(50) NOT NULL UNIQUE,
                          email VARCHAR(150) NOT NULL UNIQUE,
                          password_hash VARCHAR(255) NOT NULL,
                          birthdate DATE NOT NULL,
                          loyalty_points INT NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
                          default_address VARCHAR(255) NOT NULL
);

CREATE TABLE customer_phone (
                                customer_id BIGINT UNSIGNED NOT NULL,
                                phone_number VARCHAR(20) NOT NULL,
                                PRIMARY KEY (customer_id, phone_number),
                                CONSTRAINT fk_customer_phone_customer FOREIGN KEY (customer_id)
                                    REFERENCES customer (customer_id)
                                    ON DELETE CASCADE
);

CREATE TABLE voucher (
                         voucher_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                         code VARCHAR(20) NOT NULL UNIQUE,
                         expiration_date DATE NOT NULL,
                         discount_percentage DECIMAL(5,2) NOT NULL CHECK (discount_percentage BETWEEN 0 AND 100),
                         date_issued DATE NOT NULL DEFAULT (CURRENT_DATE)
);

CREATE TABLE customer_voucher (
                                  voucher_id INT UNSIGNED NOT NULL,
                                  customer_id BIGINT UNSIGNED NOT NULL,
                                  quantity INT DEFAULT 1,
                                  PRIMARY KEY (voucher_id, customer_id),
                                  CONSTRAINT fk_customer_voucher_voucher FOREIGN KEY (voucher_id)
                                      REFERENCES voucher (voucher_id)
                                      ON DELETE CASCADE,
                                  CONSTRAINT fk_customer_voucher_customer FOREIGN KEY (customer_id)
                                      REFERENCES customer (customer_id)
                                      ON DELETE CASCADE,
                                  CONSTRAINT chk_cust_voucher_qty CHECK (quantity > 0)
);

CREATE TABLE product (
                         product_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                         name VARCHAR(255) NOT NULL UNIQUE,
                         description TEXT,
                         price DECIMAL(12,2) NOT NULL CHECK (price > 0),
                         stock_quantity INT NOT NULL CHECK (stock_quantity >= 0),
                         tax_id_number VARCHAR(20) NOT NULL,
                         CONSTRAINT fk_product_manufacturer FOREIGN KEY (tax_id_number)
                             REFERENCES manufacturer (tax_id_number)
                             ON UPDATE CASCADE
                             ON DELETE CASCADE
);

CREATE TABLE product_category (
                                  product_id BIGINT UNSIGNED NOT NULL,
                                  category VARCHAR(100) NOT NULL,
                                  PRIMARY KEY (product_id, category),
                                  CONSTRAINT fk_product_category_product FOREIGN KEY (product_id)
                                      REFERENCES product (product_id)
                                      ON DELETE CASCADE
);

CREATE TABLE book (
                      product_id BIGINT UNSIGNED PRIMARY KEY,
                      isbn VARCHAR(20) UNIQUE NOT NULL,
                      publication_date DATE NOT NULL,
                      edition VARCHAR(50),
                      publisher_id INT UNSIGNED NOT NULL,
                      CONSTRAINT fk_book_product FOREIGN KEY (product_id)
                          REFERENCES product (product_id)
                          ON DELETE CASCADE,
                      CONSTRAINT fk_book_publisher FOREIGN KEY (publisher_id)
                          REFERENCES publisher (publisher_id)
                          ON DELETE CASCADE
);

CREATE TABLE hardcopy (
                          product_id BIGINT UNSIGNED PRIMARY KEY,
                          print_edition VARCHAR(100),
                          size VARCHAR(50),
                          binding_type VARCHAR(50),
                          CONSTRAINT fk_hardcopy_book FOREIGN KEY (product_id)
                              REFERENCES book (product_id)
                              ON DELETE CASCADE
);

CREATE TABLE softcopy (
                          product_id BIGINT UNSIGNED PRIMARY KEY,
                          file_format VARCHAR(50) NOT NULL,
                          license_key VARCHAR(100),
                          CONSTRAINT fk_softcopy_book FOREIGN KEY (product_id)
                              REFERENCES book (product_id)
                              ON DELETE CASCADE
);

CREATE TABLE non_book (
                          product_id BIGINT UNSIGNED PRIMARY KEY,
                          item_type VARCHAR(100) NOT NULL,
                          material VARCHAR(100) NOT NULL,
                          brand VARCHAR(100) NOT NULL,
                          CONSTRAINT fk_non_book_product FOREIGN KEY (product_id)
                              REFERENCES product (product_id)
                              ON DELETE CASCADE
);

CREATE TABLE authors (
                         author_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                         full_name VARCHAR(150) NOT NULL,
                         biography TEXT,
                         genre VARCHAR(150)
);

CREATE TABLE book_author (
                             product_id BIGINT UNSIGNED NOT NULL,
                             author_id INT UNSIGNED NOT NULL,
                             PRIMARY KEY (product_id, author_id),
                             CONSTRAINT fk_book_author_book FOREIGN KEY (product_id)
                                 REFERENCES book (product_id)
                                 ON DELETE CASCADE,
                             CONSTRAINT fk_book_author_author FOREIGN KEY (author_id)
                                 REFERENCES authors (author_id)
                                 ON DELETE CASCADE
);

CREATE TABLE customer_order (
                                order_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                                customer_id BIGINT UNSIGNED NOT NULL,
                                staff_id CHAR(7),
                                voucher_id INT UNSIGNED,
                                order_status ENUM('Pending','Processing','Completed','Cancelled') NOT NULL DEFAULT 'Pending',
                                order_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                CONSTRAINT fk_order_customer FOREIGN KEY (customer_id)
                                    REFERENCES customer (customer_id),
                                CONSTRAINT fk_order_staff FOREIGN KEY (staff_id)
                                    REFERENCES staff (staff_id)
                                    ON DELETE SET NULL,
                                CONSTRAINT fk_order_voucher FOREIGN KEY (voucher_id)
                                    REFERENCES voucher (voucher_id)
);

CREATE TABLE order_product (
                               order_id BIGINT UNSIGNED NOT NULL,
                               product_id BIGINT UNSIGNED NOT NULL,
                               quantity INT NOT NULL CHECK (quantity > 0),
                               PRIMARY KEY (order_id, product_id),
                               CONSTRAINT fk_order_product_order FOREIGN KEY (order_id)
                                   REFERENCES customer_order (order_id)
                                   ON DELETE CASCADE,
                               CONSTRAINT fk_order_product_product FOREIGN KEY (product_id)
                                   REFERENCES product (product_id)
                                   ON DELETE CASCADE
);

CREATE TABLE shipping_record (
                                 shipping_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                                 order_id BIGINT UNSIGNED NOT NULL UNIQUE,
                                 company_name VARCHAR(150) NOT NULL,
                                 address VARCHAR(255) NOT NULL,
                                 method ENUM('Standard','Express') NOT NULL,
                                 status ENUM('Preparing','Shipped','Delivered','Failed') NOT NULL,
                                 start_delivery_date DATE NOT NULL,
                                 arrival_date DATE,
                                 CONSTRAINT chk_shipping_status CHECK ((status <> 'Delivered') OR (arrival_date IS NOT NULL)),
                                 CONSTRAINT fk_shipping_order FOREIGN KEY (order_id)
                                     REFERENCES customer_order (order_id)
                                     ON DELETE CASCADE,
                                 CONSTRAINT chk_shipping_dates CHECK (arrival_date IS NULL OR arrival_date >= start_delivery_date)
);

CREATE TABLE payment (
                         payment_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                         order_id BIGINT UNSIGNED NOT NULL UNIQUE,
                         status ENUM('Pending','Completed','Failed','Refunded') NOT NULL DEFAULT 'Pending',
                         transaction_reference VARCHAR(100) NOT NULL UNIQUE,
                         total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
                         CONSTRAINT fk_payment_order FOREIGN KEY (order_id)
                             REFERENCES customer_order (order_id)
                             ON DELETE CASCADE
);

CREATE TABLE online_payment (
                                payment_id BIGINT UNSIGNED PRIMARY KEY,
                                provider VARCHAR(100) NOT NULL,
                                timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                CONSTRAINT fk_online_payment FOREIGN KEY (payment_id)
                                    REFERENCES payment (payment_id)
                                    ON DELETE CASCADE
);

CREATE TABLE in_person_payment (
                                   payment_id BIGINT UNSIGNED PRIMARY KEY,
                                   invoice_id VARCHAR(50) UNIQUE NOT NULL,
                                   physical_address VARCHAR(255),
                                   CONSTRAINT fk_in_person_payment FOREIGN KEY (payment_id)
                                       REFERENCES payment (payment_id)
                                       ON DELETE CASCADE
);

CREATE TABLE review (
                        review_id BIGINT UNSIGNED AUTO_INCREMENT NOT NULL UNIQUE,
                        customer_id BIGINT UNSIGNED NOT NULL,
                        order_id BIGINT UNSIGNED NOT NULL,
                        product_id BIGINT UNSIGNED NOT NULL,
                        rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
                        content TEXT,
                        review_date DATE NOT NULL DEFAULT (CURRENT_DATE),
                        PRIMARY KEY (review_id, customer_id, product_id),
                        CONSTRAINT fk_review_customer FOREIGN KEY (customer_id)
                            REFERENCES customer (customer_id)
                            ON DELETE CASCADE,
                        CONSTRAINT fk_review_product FOREIGN KEY (product_id)
                            REFERENCES product (product_id)
                            ON DELETE CASCADE,
                        CONSTRAINT fk_review_order FOREIGN KEY (order_id)
                            REFERENCES customer_order (order_id)
                            ON DELETE CASCADE
);

CREATE INDEX idx_product_name ON product (name);
CREATE INDEX idx_product_price ON product (price);
CREATE INDEX idx_order_customer ON customer_order (customer_id, order_status);
CREATE INDEX idx_order_staff ON customer_order (staff_id);
COMMIT;
