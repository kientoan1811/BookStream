USE bookstream;

-- ==============================================================================
-- 1. MANUFACTURERS & PUBLISHERS
-- ==============================================================================
INSERT INTO manufacturer (tax_id_number, company_name, address, website, phone_no) VALUES
    ('MFRVN01', 'Saigon Print Supply', '123 Nguyen Hue, District 1, HCM', 'https://saigonprint.vn', '+84-28-3821-0001'),
    ('MFRVN02', 'Viet Quang Media', '45 Nguyen Van Troi, Phu Nhuan, HCM', 'https://vietquangmedia.vn', '+84-28-3999-1122'),
    ('MFRVN03', 'Sakura Stationery', '89 Tran Hung Dao, District 5, HCM', 'https://sakurastationery.vn', '+84-28-3855-7788'),
    ('MFRVN04', 'Moc Lam Audio', '5 Le Loi, District 1, HCM', 'https://moclamaudio.vn', '+84-28-7300-8899');

INSERT INTO publisher (name, website, address, specialization) VALUES
    ('NXB Tre', 'https://nxbtre.com.vn', '161B Ly Chinh Thang, Dist 3, HCM', 'Fiction'),
    ('Kim Dong Publishing', 'https://nxbkimdong.com.vn', '55 Quang Trung, Ha Noi', 'Children & Comics'),
    ('OReilly Media', 'https://oreilly.com', '1005 Gravenstein Hwy N, Sebastopol, CA', 'Technology'),
    ('HarperCollins', 'https://harpercollins.com', '195 Broadway, New York, NY', 'Literature');

-- ==============================================================================
-- 2. STAFF
-- ==============================================================================

INSERT INTO staff (staff_id, full_name, username, email, password_hash, role, salary) VALUES
    ('1', 'Tran Minh Anh', 'smanager', 'smanager@bookstream.vn', '$2b$12$hashedpassword1', 'Manager', 25000000.00),
    ('2', 'Le Hoang Gia', 'gia.le', 'gia.le@bookstream.vn', '$2b$12$hashedpassword2', 'Sales', 15000000.00),
    ('3', 'Pham Thi Ngoc', 'ngoc.pham', 'ngoc.pham@bookstream.vn', '$2b$12$hashedpassword3', 'Admin', 18000000.00),
    ('4', 'Doan Van Hau', 'hau.doan', 'hau.doan@bookstream.vn', '$2b$12$hashedpassword4', 'Sales', 14000000.00);

INSERT INTO staff_supervision (supervisor_id, supervisee_id) VALUES
    ('1', '2'),
    ('1', '3'),
    ('1', '4');

-- ==============================================================================
-- 3. CUSTOMERS
-- ==============================================================================
INSERT INTO customer (customer_id, full_name, username, email, password_hash, birthdate, loyalty_points, default_address) VALUES
    (1, 'Nguyen Thanh Binh', 'binh.nguyen', 'binh.nguyen@example.com', '$2b$12$hash1', '1998-05-21', 120, '45 Nguyen Du, Dist 1, HCM'),
    (2, 'Pham Hoai Thu', 'thu.pham', 'thu.pham@example.com', '$2b$12$hash2', '1995-11-12', 400, '128 Tran Hung Dao, Dist 5, HCM'),
    (3, 'Le Anh Tuan', 'tuan.le', 'tuan.le@example.com', '$2b$12$hash3', '2000-04-03', 60, '250 CMT8, Dist 10, HCM'),
    (4, 'Dang Mai Chi', 'chi.dang', 'chi.dang@example.com', '$2b$12$hash4', '1999-07-30', 250, '88 NTMK, Dist 3, HCM'),
    (5, 'Vo Quang Huy', 'huy.vo', 'huy.vo@example.com', '$2b$12$hash5', '1994-09-18', 520, '12 Le Van Sy, Phu Nhuan, HCM');

INSERT INTO customer_phone (customer_id, phone_number) VALUES
    (1, '+84-905-112-233'),
    (1, '+84-907-998-877'),
    (2, '+84-934-441-221'),
    (3, '+84-981-123-456'),
    (4, '+84-916-702-908'),
    (5, '+84-932-221-004');

-- ==============================================================================
-- 4. VOUCHERS
-- ==============================================================================
INSERT INTO voucher (voucher_id, code, expiration_date, discount_percentage, date_issued) VALUES
    (1, 'AUTUMN10', '2025-10-30', 10.00, '2025-08-01'),
    (2, 'NEWCUS15', '2025-12-31', 15.00, '2025-01-01'),
    (3, 'VIP20', '2025-05-15', 20.00, '2025-02-01'),
    (4, 'CHRISMAST25', '2025-12-30', 100.00, '2025-12-01');

INSERT INTO customer_voucher (voucher_id, customer_id, quantity) VALUES
    (1, 1, 3),
    (2, 3, 1),
    (3, 5, 3),
    (4, 2, 2),
    (2, 1, 1);

-- ==============================================================================
-- 5. PRODUCTS
-- ==============================================================================
INSERT INTO product (product_id, name, description, price, stock_quantity, tax_id_number) VALUES
    (1, 'Mat Biec', 'A poignant love story about unrequited love and nostalgia.', 110000.00, 150, 'MFRVN01'),
    (2, 'Designing Data-Intensive Applications', 'The big ideas behind reliable, scalable, and maintainable systems.', 850000.00, 60, 'MFRVN02'),
    (3, 'Cay Cam Ngot Cua Toi', 'A heartwarming classic about a boys imagination.', 108000.00, 80, 'MFRVN01'),
    (4, 'De Men Phieu Luu Ky', 'The adventures of a cricket - a Vietnamese classic.', 65000.00, 95, 'MFRVN01'),
    (5, 'Bamboo Bookmark Set', 'Eco-friendly bookmarks (set of 5)', 45000.00, 400, 'MFRVN03'),
    (6, 'Leather Notebook A5', 'Handmade leather cover notebook', 189000.00, 120, 'MFRVN04'),
    (7, 'Canvas Tote', 'Reusable tote bag for books', 120000.00, 220, 'MFRVN03'),
    (8, 'Good Omens', 'The Nice and Accurate Prophecies of Agnes Nutter, Witch.', 320000.00, 70, 'MFRVN02'),
    (9, 'Classic Fountain Pen', 'Blue ink, smooth writing', 85000.00, 50, 'MFRVN03'),
    (10, 'Dune', 'The bestselling science fiction novel of all time.', 250000.00, 0, 'MFRVN02'); -- Out of stock

INSERT INTO product_category (product_id, category) VALUES
    (1, 'Literature'), (1, 'Best Sellers'),
    (2, 'Technology'), (2, 'Data'),
    (3, 'Literature'), (3, 'Children'),
    (4, 'Literature'), (4, 'Children'),
    (5, 'Accessories'),
    (6, 'Stationery'),
    (7, 'Merchandise'),
    (8, 'Fiction'), (8, 'Fantasy'),
    (9, 'Stationery'),
    (10, 'Fiction'), (10, 'Sci-Fi');

-- ==============================================================================
-- 6. SUBCLASSES
-- ==============================================================================
INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id) VALUES
    (1, '9786041152292', '2019-01-01', 'Reprint', 1), -- Mat Biec (NXB Tre)
    (2, '9781449373320', '2017-03-16', 'First', 3), -- DDIA (OReilly)
    (3, '9786043218766', '2020-10-05', 'Reprint', 1), -- Cay Cam Ngot (NXB Tre)
    (4, '9786042115488', '2021-02-18', 'Special', 2), -- De Men (Kim Dong)
    (8, '9780060853983', '2006-11-28', 'Reprint', 4), -- Good Omens (HarperCollins)
    (10, '9780441172719', '1965-08-01', 'Mass Market', 4); -- Dune (HarperCollins)

INSERT INTO hardcopy (product_id, print_edition, size, binding_type) VALUES
    (1, 'Softcover', '13 x 20 cm', 'Perfect Bound'),
    (3, 'Softcover', '14 x 20.5 cm', 'Perfect Bound'),
    (4, 'Hardcover', '16 x 24 cm', 'Case Laminate'),
    (8, 'Paperback', '15 x 23 cm', 'Perfect Bound'),
    (10, 'Paperback', '12 x 18 cm', 'Perfect Bound');

INSERT INTO softcopy (product_id, file_format, license_key) VALUES
    (1, 'EPUB', 'LIC-MB-2025-0009'),
    (2, 'PDF', 'LIC-DDIA-2025-0001'),
    (4, 'EPUB', 'LIC-DM-2025-0004'),
    (8, 'KINDLE', 'LIC-GO-2025-0005');

INSERT INTO non_book (product_id, item_type, material, brand) VALUES
    (5, 'Accessory', 'Bamboo', 'GreenCraft'),
    (6, 'Stationery', 'Leather', 'CraftHaus'),
    (7, 'Merchandise', 'Canvas', 'BookStream Studio'),
    (9, 'Stationery', 'Plastic', 'Sakura');

-- ==============================================================================
-- 7. AUTHORS
-- ==============================================================================
INSERT INTO authors (full_name, biography, genre) VALUES
    ('Nguyen Nhat Anh', 'Best-selling Vietnamese author for youth.', 'Fiction'),
    ('Martin Kleppmann', 'Researcher in distributed systems at Cambridge.', 'Technology'),
    ('Jose Mauro de Vasconcelos', 'Brazilian writer, famous for My Sweet Orange Tree.', 'Fiction'),
    ('To Hoai', 'Renowned Vietnamese writer, author of Dế Mèn.', 'Children'),
    ('Neil Gaiman', 'English author of short fiction and novels.', 'Fantasy'),
    ('Terry Pratchett', 'English humorist and satirist.', 'Fantasy'),
    ('Frank Herbert', 'American science fiction author.', 'Sci-Fi');

-- Linking Books to Real Authors
INSERT INTO book_author (book_id, author_id) VALUES
    (1, 1), -- Mat Biec -> Nguyen Nhat Anh
    (2, 2), -- DDIA -> Martin Kleppmann
    (3, 3), -- Cay Cam Ngot -> Jose Mauro de Vasconcelos
    (4, 4), -- De Men -> To Hoai
    (10, 7), -- Dune -> Frank Herbert
    (8, 5), -- Neil Gaiman
    (8, 6); -- Terry Pratchett

-- ==============================================================================
-- 8. ORDERS & ITEMS
-- ==============================================================================
INSERT INTO customer_order (order_id, customer_id, staff_id, voucher_id, order_status, order_date) VALUES
    (1, 1, '2', 1, 'Completed', '2025-03-12 10:15:00'),
    (2, 2, '2', NULL, 'Completed', '2025-03-18 15:20:00'),
    (3, 3, '3', 2, 'Processing', '2025-04-05 09:45:00'),
    (4, 5, '2', 3, 'Completed', '2025-04-15 11:30:00'),
    (5, 4, '3', 4, 'Completed', '2025-04-20 14:00:00');

INSERT INTO order_product (order_id, product_id, quantity)
    SELECT 1, product_id, 1 FROM product WHERE product_id = 1
    UNION ALL
    SELECT 1, product_id, 2 FROM product WHERE product_id = 5
    UNION ALL
    SELECT 2, product_id, 1 FROM product WHERE product_id = 2
    UNION ALL
    SELECT 2, product_id, 1 FROM product WHERE product_id = 6
    UNION ALL
    SELECT 3, product_id, 1 FROM product WHERE product_id = 4
    UNION ALL
    SELECT 3, product_id, 1 FROM product WHERE product_id = 7
    UNION ALL
    SELECT 4, product_id, 1 FROM product WHERE product_id = 8
    UNION ALL
    SELECT 4, product_id, 3 FROM product WHERE product_id = 5
    UNION ALL
    SELECT 5, product_id, 5 FROM product WHERE product_id = 9;
-- ==============================================================================
-- 9. LOGISTICS & PAYMENT
-- ==============================================================================
INSERT INTO shipping_record (order_id, address, method, status, start_delivery_date, arrival_date) VALUES
    (1, '45 Nguyen Du, Dist 1, HCM', 'Standard', 'Delivered', '2025-03-13', '2025-03-16'),
    (2, '128 Tran Hung Dao, Dist 5, HCM', 'Express', 'Delivered', '2025-03-19', '2025-03-20'),
    (3, '250 CMT8, Dist 10, HCM', 'Standard', 'Preparing', '2025-04-06', NULL),
    (4, '12 Le Van Sy, Phu Nhuan, HCM', 'Express', 'Shipped', '2025-04-16', NULL),
    (5, '88 NTMK, Dist 3, HCM', 'Standard', 'Delivered', '2025-04-21', '2025-04-23');

INSERT INTO payment (payment_id, order_id, status, transaction_reference, total_amount) VALUES
    (1, 1, 'Completed', 'PAY-20250312-001', 0),
    (2, 2, 'Completed', 'PAY-20250318-002', 0),
    (3, 4, 'Completed', 'PAY-20250415-004', 0),
    (4, 5, 'Completed', 'PAY-20250420-005', 0);

INSERT INTO online_payment (payment_id, provider, timestamp) VALUES
    (1, 'ZaloPay', '2025-03-12 10:17:00'),
    (2, 'MoMo', '2025-03-18 15:22:00'),
    (4, 'Visa', '2025-04-20 14:05:00');

INSERT INTO in_person_payment (payment_id, invoice_id, physical_address) VALUES
    (3, 'INV-20250415-004', 'BookStream Flagship Store, District 1');

-- ==============================================================================
-- 10. REVIEWS
-- ==============================================================================
INSERT INTO review (customer_id, order_id, product_id, rating, content, review_date) VALUES
    (1, 1, 1, 5, 'A timeless classic. Ngan and Ha Lan never get old.', '2025-03-20'),
    (2, 2, 2, 5, 'Must read for any backend engineer. Dense but worth it.', '2025-03-25'),
    (5, 4, 8, 5, 'Hilarious and witty. Pratchett and Gaiman are geniuses.', '2025-04-20'),
    (4, 5, 9, 5, 'Smooth writing, love the blue ink.', '2025-04-25'),
    (3, 3, 4, 4, 'Bought for my little brother, he loves the cricket adventures.', '2025-04-12');

COMMIT;