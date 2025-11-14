-- Bookstore schema for MySQL
CREATE DATABASE IF NOT EXISTS bookstore;
USE bookstore;

CREATE TABLE manufacturer (
                              tax_id_number VARCHAR(20) PRIMARY KEY,
                              address TEXT,
                              website TEXT,
                              phone_no VARCHAR(20)
);

CREATE TABLE publisher (
                           name VARCHAR(255) PRIMARY KEY,
                           website TEXT,
                           address TEXT,
                           specialization TEXT
);

CREATE TABLE product (
                         product_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                         stock_quantity INT NOT NULL,
                         name VARCHAR(255) NOT NULL,
                         price DECIMAL(12,2) NOT NULL,
                         description TEXT,
                         tax_id_number VARCHAR(20),
                         CONSTRAINT fk_product_manufacturer FOREIGN KEY (tax_id_number)
                             REFERENCES manufacturer (tax_id_number)
                             ON UPDATE CASCADE
                             ON DELETE SET NULL,
                         CONSTRAINT chk_product_stock CHECK (stock_quantity >= 0),
                         CONSTRAINT chk_product_price CHECK (price >= 0)
);

CREATE TABLE book (
                      product_id BIGINT PRIMARY KEY,
                      isbn VARCHAR(20) UNIQUE,
                      publication_date DATE,
                      edition VARCHAR(50),
                      publisher_name VARCHAR(255) NOT NULL,
                      CONSTRAINT fk_book_product FOREIGN KEY (product_id)
                          REFERENCES product (product_id)
                          ON DELETE CASCADE,
                      CONSTRAINT fk_book_publisher FOREIGN KEY (publisher_name)
                          REFERENCES publisher (name)
                          ON UPDATE CASCADE
                          ON DELETE RESTRICT
);

CREATE TABLE hardcopy (
                          product_id BIGINT PRIMARY KEY,
                          print_edition VARCHAR(100),
                          size VARCHAR(50),
                          binding_type VARCHAR(50),
                          CONSTRAINT fk_hardcopy_book FOREIGN KEY (product_id)
                              REFERENCES book (product_id)
                              ON DELETE CASCADE
);

CREATE TABLE softcopy (
                          product_id BIGINT PRIMARY KEY,
                          license TEXT,
                          file_format VARCHAR(50),
                          CONSTRAINT fk_softcopy_book FOREIGN KEY (product_id)
                              REFERENCES book (product_id)
                              ON DELETE CASCADE
);

CREATE TABLE non_book (
                          product_id BIGINT PRIMARY KEY,
                          item_type VARCHAR(100),
                          material VARCHAR(100),
                          brand VARCHAR(100),
                          CONSTRAINT fk_non_book_product FOREIGN KEY (product_id)
                              REFERENCES product (product_id)
                              ON DELETE CASCADE
);

CREATE TABLE authors (
                         author_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                         biography TEXT,
                         genres VARCHAR(200)
);

CREATE TABLE author_book (
                             author_id BIGINT NOT NULL,
                             product_id BIGINT NOT NULL,
                             PRIMARY KEY (author_id, product_id),
                             CONSTRAINT fk_author_book_author FOREIGN KEY (author_id)
                                 REFERENCES authors (author_id)
                                 ON DELETE CASCADE,
                             CONSTRAINT fk_author_book_book FOREIGN KEY (product_id)
                                 REFERENCES book (product_id)
                                 ON DELETE CASCADE
);

CREATE TABLE product_category (
                                  product_id BIGINT NOT NULL,
                                  category VARCHAR(100) NOT NULL,
                                  PRIMARY KEY (product_id, category),
                                  CONSTRAINT fk_product_category_product FOREIGN KEY (product_id)
                                      REFERENCES product (product_id)
                                      ON DELETE CASCADE
);

CREATE TABLE customer (
                          customer_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                          address TEXT,
                          birthdate DATE,
                          username VARCHAR(50) NOT NULL UNIQUE,
                          password TEXT NOT NULL,
                          loyalty_points INT NOT NULL DEFAULT 0,
                          CONSTRAINT chk_customer_loyalty CHECK (loyalty_points >= 0)
);

CREATE TABLE customer_phone (
                                customer_id BIGINT NOT NULL,
                                phone_number VARCHAR(20) NOT NULL,
                                PRIMARY KEY (customer_id, phone_number),
                                CONSTRAINT fk_customer_phone_customer FOREIGN KEY (customer_id)
                                    REFERENCES customer (customer_id)
                                    ON DELETE CASCADE
);

CREATE TABLE voucher (
                         voucher_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                         expiration_date DATE,
                         discount_percentage DECIMAL(5,2),
                         date_issued DATE,
                         CONSTRAINT chk_voucher_discount CHECK (discount_percentage BETWEEN 0 AND 100)
);

CREATE TABLE voucher_use (
                             voucher_id BIGINT NOT NULL,
                             customer_id BIGINT NOT NULL,
                             PRIMARY KEY (voucher_id, customer_id),
                             CONSTRAINT fk_voucher_use_voucher FOREIGN KEY (voucher_id)
                                 REFERENCES voucher (voucher_id)
                                 ON DELETE CASCADE,
                             CONSTRAINT fk_voucher_use_customer FOREIGN KEY (customer_id)
                                 REFERENCES customer (customer_id)
                                 ON DELETE CASCADE
);

CREATE TABLE staff (
                       staff_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                       username VARCHAR(50) NOT NULL UNIQUE,
                       email VARCHAR(255) UNIQUE,
                       password TEXT NOT NULL,
                       name TEXT NOT NULL,
                       role VARCHAR(50) NOT NULL
);

CREATE TABLE supervises (
                            supervisee_id BIGINT PRIMARY KEY,
                            supervisor_id BIGINT NOT NULL,
                            CONSTRAINT fk_supervises_supervisee FOREIGN KEY (supervisee_id)
                                REFERENCES staff (staff_id)
                                ON DELETE CASCADE,
                            CONSTRAINT fk_supervises_supervisor FOREIGN KEY (supervisor_id)
                                REFERENCES staff (staff_id)
                                ON DELETE RESTRICT,
                            CONSTRAINT chk_supervises_self CHECK (supervisee_id <> supervisor_id)
);

CREATE TABLE customer_order (
                                order_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                customer_id BIGINT NOT NULL,
                                order_status VARCHAR(50) NOT NULL,
                                order_date DATE NOT NULL DEFAULT (CURRENT_DATE),
                                staff_id BIGINT,
                                CONSTRAINT fk_order_customer FOREIGN KEY (customer_id)
                                    REFERENCES customer (customer_id)
                                    ON DELETE CASCADE,
                                CONSTRAINT fk_order_staff FOREIGN KEY (staff_id)
                                    REFERENCES staff (staff_id)
                                    ON DELETE SET NULL
);

CREATE TABLE order_item (
                            order_id BIGINT NOT NULL,
                            product_id BIGINT NOT NULL,
                            quantity INT NOT NULL,
                            PRIMARY KEY (order_id, product_id),
                            CONSTRAINT fk_order_item_order FOREIGN KEY (order_id)
                                REFERENCES customer_order (order_id)
                                ON DELETE CASCADE,
                            CONSTRAINT fk_order_item_product FOREIGN KEY (product_id)
                                REFERENCES product (product_id)
                                ON DELETE RESTRICT,
                            CONSTRAINT chk_order_item_qty CHECK (quantity > 0)
);

CREATE TABLE shipping_record (
                                 delivery_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                                 address TEXT NOT NULL,
                                 method VARCHAR(50),
                                 status VARCHAR(50),
                                 start_delivery_date DATE,
                                 arrival_date DATE,
                                 order_id BIGINT NOT NULL,
                                 CONSTRAINT fk_shipping_order FOREIGN KEY (order_id)
                                     REFERENCES customer_order (order_id)
                                     ON DELETE CASCADE
);

CREATE TABLE payment (
                         payment_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                         status VARCHAR(50),
                         transaction_reference VARCHAR(100) UNIQUE,
                         order_id BIGINT NOT NULL,
                         CONSTRAINT fk_payment_order FOREIGN KEY (order_id)
                             REFERENCES customer_order (order_id)
                             ON DELETE CASCADE
);

CREATE TABLE online_payment (
                                payment_id BIGINT PRIMARY KEY,
                                provider VARCHAR(100),
                                paid_at TIMESTAMP NULL,
                                CONSTRAINT fk_online_payment FOREIGN KEY (payment_id)
                                    REFERENCES payment (payment_id)
                                    ON DELETE CASCADE
);

CREATE TABLE in_person_payment (
                                   payment_id BIGINT PRIMARY KEY,
                                   physical_address TEXT,
                                   invoice_id VARCHAR(100),
                                   CONSTRAINT fk_in_person_payment FOREIGN KEY (payment_id)
                                       REFERENCES payment (payment_id)
                                       ON DELETE CASCADE
);

CREATE TABLE review (
                        review_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                        customer_id BIGINT NOT NULL,
                        product_id BIGINT NOT NULL,
                        rating SMALLINT NOT NULL,
                        review_date DATE NOT NULL DEFAULT (CURRENT_DATE),
                        content TEXT,
                        CONSTRAINT fk_review_customer FOREIGN KEY (customer_id)
                            REFERENCES customer (customer_id)
                            ON DELETE CASCADE,
                        CONSTRAINT fk_review_product FOREIGN KEY (product_id)
                            REFERENCES product (product_id)
                            ON DELETE CASCADE,
                        CONSTRAINT uq_review_customer_product UNIQUE (customer_id, product_id),
                        CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5)
);

COMMIT;
