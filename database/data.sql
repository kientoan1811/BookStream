USE bookstream;

-- ============================================================
-- ADMIN
-- ============================================================
INSERT INTO staff (staff_id, full_name, username, email, password_hash, role, salary)
VALUES ('SMN0001', 'Nguyễn Minh Tâm', 'sManager', 'smanager@example.com', 'sManager@123', 'Admin', 100000000);

-- ============================================================
-- MANUFACTURERS 
-- ============================================================
INSERT INTO manufacturer (tax_id_number, company_name, address, website, phone_no) VALUES
('0301234567', 'Công ty In Sài Gòn', '123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh', 'https://insaigon.vn', '028-3821-0001'),
('0312345678', 'Nhà in Việt Quang Media', '45 Nguyễn Văn Trỗi, Phú Nhuận, TP. Hồ Chí Minh', 'https://vietquangmedia.vn', '028-3999-1122'),
('0323456789', 'Công ty Văn Phòng Phẩm Hồng Hà', '89 Trần Hưng Đạo, Quận 5, TP. Hồ Chí Minh', 'https://hongha.com.vn', '028-3855-7788'),
('0334567890', 'Xưởng Thủ Công Mỹ Nghệ Sài Gòn', '12 Nguyễn Thị Minh Khai, Quận 3, TP. Hồ Chí Minh', 'https://thucongmynghe.vn', '028-3832-6677'),
('0345678901', 'Công ty Điện Tử Mộc Lâm', '5 Lê Lợi, Quận 1, TP. Hồ Chí Minh', 'https://moclamaudio.vn', '028-7300-8899');
-- ============================================================
-- PUBLISHERS 
-- ============================================================
INSERT INTO publisher (name, website, address, specialization) VALUES
('Nhà xuất bản Trẻ', 'https://nxbtre.com.vn', '161B Lý Chính Thắng, Quận 3, TP. Hồ Chí Minh', 'Văn học thiếu nhi, tiểu thuyết'),
('Nhà xuất bản Kim Đồng', 'https://nxbkimdong.com.vn', '55 Quang Trung, Hoàn Kiếm, Hà Nội', 'Truyện tranh, sách thiếu nhi'),
('Nhà xuất bản Tổng Hợp TP.HCM', 'https://nxbhcm.com.vn', '62 Nguyễn Thị Minh Khai, Quận 3, TP. Hồ Chí Minh', 'Sách kỹ năng, đời sống'),
('Nhà xuất bản Phụ Nữ Việt Nam', 'https://nxbphunu.com.vn', '39 Hàng Chuối, Hai Bà Trưng, Hà Nội', 'Ẩm thực, gia đình'),
('Nhà xuất bản Lao Động', 'https://nxblaodong.vn', '175 Giảng Võ, Đống Đa, Hà Nội', 'Sách kỹ thuật, công nghệ');

-- ============================================================
-- PRODUCTS - BOOKS & NON-BOOKS
-- ============================================================
INSERT INTO product (product_id, name, description, price, stock_quantity, tax_id_number) VALUES
(1, 'Tôi Thấy Hoa Vàng Trên Cỏ Xanh', 'Tiểu thuyết nổi tiếng của Nguyễn Nhật Ánh về tuổi thơ ở miền quê Việt Nam. Câu chuyện cảm động về tình anh em và những kỷ niệm đẹp.', 95000, 120, '0301234567'),
(2, 'Đắc Nhân Tâm', 'Cuốn sách kinh điển về nghệ thuật giao tiếp và xây dựng mối quan hệ của Dale Carnegie. Đã bán hơn 30 triệu bản trên toàn thế giới.', 125000, 80, '0312345678'),
(3, 'Mắt Biếc', 'Tiểu thuyết lãng mạn về mối tình đầu ở vùng đất Huế thơ mộng. Đã được chuyển thể thành phim điện ảnh thành công.', 110000, 90, '0301234567'),
(4, 'Lập Trình Python Từ Cơ Bản Đến Nâng Cao', 'Giáo trình Python toàn diện cho người mới bắt đầu. Bao gồm 200+ bài tập thực hành và 15 dự án thực tế.', 185000, 60, '0312345678'),
(5, 'Ẩm Thực Miền Tây Nam Bộ', 'Bộ sưu tập 100 công thức món ngon đặc trưng miền Tây. Hướng dẫn chi tiết với hình ảnh minh họa đẹp mắt.', 150000, 70, '0334567890'),
(6, 'Lịch Sử Việt Nam Từ 1945 Đến Nay', 'Tổng quan toàn diện về lịch sử Việt Nam hiện đại. Tài liệu tham khảo uy tín cho sinh viên và nhà nghiên cứu.', 210000, 50, '0312345678'),
(7, 'Bút Máy Tre Xanh Việt', 'Bút máy thân tre tự nhiên, thân thiện môi trường. Ngòi bút mạ vàng, viết êm và bền.', 35000, 200, '0323456789'),
(8, 'Sổ Tay Da Thủ Công A5', 'Sổ tay bìa da bò thật handmade, 200 trang giấy kraft. Thiết kế vintage sang trọng.', 89000, 150, '0334567890'),
(9, 'Bộ Bút Thư Pháp 12 Màu', 'Bộ bút thư pháp cao cấp 12 màu, đầu bút linh hoạt. Phù hợp cho calligraphy và hand lettering.', 129000, 180, '0323456789'),
(10, 'Gối Tựa Lưng Thổ Cẩm Tây Bắc', 'Gối trang trí họa tiết thổ cẩm dân tộc Thái. Chất liệu cotton tự nhiên, màu sắc bền đẹp.', 215000, 95, '0334567890'),
(11, 'Loa Bluetooth Sài Gòn Beat Mini', 'Loa bluetooth di động công suất 20W, pin 12 giờ. Thiết kế retro phong cách Sài Gòn.', 690000, 40, '0345678901');

INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id) VALUES
                                                                                 (1, '9786042081001', '2019-05-20', 'Lần 7', 1),
                                                                                 (2, '9786045884567', '2021-01-10', 'Lần 5', 3),
                                                                                 (3, '9786042082008', '2020-08-01', 'Lần 4', 1),
                                                                                 (4, '9786049923451', '2022-11-15', 'Lần 2', 5),
                                                                                 (5, '9786045653322', '2021-06-05', 'Lần 3', 4),
                                                                                 (6, '9786041150025', '2018-09-12', 'Lần 6', 3);

INSERT INTO hardcopy (product_id, print_edition, size, binding_type) VALUES
                                                                         (1, 'Bìa mềm', '14x20cm', 'Gáy keo'),
                                                                         (2, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
                                                                         (3, 'Bìa mềm', '14x20cm', 'Gáy keo');

INSERT INTO softcopy (product_id, file_format, license_key) VALUES
                                                                (4, 'PDF', 'Single user PDF'),
                                                                (5, 'EPUB', 'Multi device ePub'),
                                                                (6, 'PDF', 'Institutional DRM');

INSERT INTO non_book (product_id, item_type, material, brand) VALUES
                                                                  (7, 'Văn phòng phẩm', 'Tre', 'Xanh Việt'),
                                                                  (8, 'Văn phòng phẩm', 'Da', 'Thủ Công'),
                                                                  (9, 'Văn phòng phẩm', 'Nhựa', 'Nghệ Việt'),
                                                                  (10, 'Trang trí', 'Thổ cẩm', 'Hoa Ban'),
                                                                  (11, 'Điện tử', 'Nhựa', 'Sài Gòn Beat');

-- ============================================================
-- AUTHORS 
-- ============================================================
INSERT INTO authors (author_id, full_name, biography, genre) VALUES
(1, 'Nguyễn Nhật Ánh', 'Nhà văn nổi tiếng với hơn 100 tác phẩm dành cho thiếu nhi và thanh thiếu niên. Tác phẩm tiêu biểu: Tôi Thấy Hoa Vàng Trên Cỏ Xanh, Mắt Biếc.', 'Tiểu thuyết'),
(2, 'Dale Carnegie', 'Nhà văn và diễn giả người Mỹ, tác giả cuốn sách kinh điển về kỹ năng giao tiếp Đắc Nhân Tâm (How to Win Friends and Influence People).', 'Kỹ năng sống'),
(3, 'Nguyễn Hoàng Phương', 'Giảng viên CNTT tại Đại học Bách khoa Hà Nội, chuyên gia về Python và Machine Learning với 15 năm kinh nghiệm giảng dạy.', 'Công nghệ'),
(4, 'Bùi Thị Hương', 'Đầu bếp và food blogger nổi tiếng tại Cần Thơ, tác giả nhiều sách ẩm thực miền Tây được yêu thích.', 'Ẩm thực'),
(5, 'Phan Huy Lê', 'Giáo sư, Nhà giáo Nhân dân, chuyên gia hàng đầu về lịch sử Việt Nam hiện đại tại Đại học Quốc gia Hà Nội.', 'Lịch sử');

INSERT INTO book_author (product_id, author_id) VALUES
                                                 (1, 1),
                                                 (3, 1),
                                                 (2, 2),
                                                 (4, 3),
                                                 (5, 4),
                                                 (6, 5);

INSERT INTO product_category (product_id, category) VALUES
                                                        (1, 'Tiểu thuyết'),
                                                        (1, 'Thiếu nhi'),
                                                        (2, 'Kỹ năng'),
                                                        (3, 'Tiểu thuyết'),
                                                        (4, 'Công nghệ'),
                                                        (5, 'Ẩm thực'),
                                                        (6, 'Lịch sử'),
                                                        (7, 'Văn phòng phẩm'),
                                                        (8, 'Văn phòng phẩm'),
                                                        (9, 'Nghệ thuật'),
                                                        (10, 'Trang trí'),
                                                        (11, 'Điện tử');

-- ============================================================
-- CUSTOMERS
-- ============================================================
INSERT INTO customer (customer_id, full_name, username, email, password_hash, birthdate, loyalty_points, default_address) VALUES
(1, 'Nguyễn Thị Lan Anh', 'lananh94', 'lananh94@gmail.com', 'lananh@123', '1994-03-15', 120, '28 Nguyễn Hữu Cảnh, Phường 22, Bình Thạnh, TP. Hồ Chí Minh'),
(2, 'Trần Minh Quân', 'minhquan88', 'minhquan88@gmail.com', 'quan@2024', '1988-07-22', 80, '17 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh'),
(3, 'Đặng Thu Hà', 'thuha96', 'thuha96@gmail.com', 'thuha@96', '1996-12-05', 95, '56 Trần Phú, Hải Châu, Đà Nẵng'),
(4, 'Lại Nam Phong', 'namphong90', 'namphong90@gmail.com', 'phong@90', '1990-04-18', 60, '9 Phạm Văn Đồng, Cầu Giấy, Hà Nội'),
(5, 'Võ Kim Anh', 'kimanh95', 'kimanh95@gmail.com', 'kimanh@95', '1995-09-09', 110, '245 Lý Thường Kiệt, Tân Bình, TP. Hồ Chí Minh'),
(6, 'Lê Thị Hạnh Nguyên', 'hanhnguyen', 'hanhnguyen85@gmail.com', 'hanh@85', '1985-02-28', 150, '102 Võ Văn Tần, Phường 6, Quận 3, TP. Hồ Chí Minh');

INSERT INTO customer_phone (customer_id, phone_number) VALUES
(1, '0912-123-456'),
(1, '0355-234-567'),
(2, '0938-888-222'),
(3, '0933-456-789'),
(4, '0902-111-335'),
(5, '0907-555-900'),
(6, '0913-774-556');

-- ============================================================
-- VOUCHERS
-- ============================================================
INSERT INTO voucher (voucher_id, code, expiration_date, discount_percentage, date_issued) VALUES
(1, 'WELCOME15', '2025-12-31', 15.0, '2024-01-01'),
(2, 'SUMMER10', '2025-08-31', 10.0, '2024-04-01'),
(3, 'VIP20', '2025-06-30', 20.0, '2024-05-15'),
(4, 'LOYAL5', '2025-11-30', 5.0, '2024-02-10');

INSERT INTO customer_voucher (voucher_id, customer_id, quantity) VALUES
                                                                     (1, 1, 1),
                                                                     (1, 3, 1),
                                                                     (2, 2, 1),
                                                                     (3, 5, 1),
                                                                     (4, 6, 1);

-- ============================================================
-- ADDITIONAL STAFF (Managers and Sales)
-- ============================================================
INSERT INTO staff (staff_id, full_name, username, email, password_hash, role, salary) VALUES
('STF002', 'Trần Thị Linh', 'linh.tran', 'linh.tran@bookstream.vn', 'linh2024', 'Manager', 20000000),
('STF003', 'Nguyễn Quốc Bảo', 'bao.nguyen', 'bao.nguyen@bookstream.vn', 'bao2024', 'Sales', 12000000),
('STF004', 'Lê Thu Trang', 'trang.le', 'trang.le@bookstream.vn', 'trang2024', 'Sales', 12000000),
('STF005', 'Hoàng Trọng Sơn', 'son.hoang', 'son.hoang@bookstream.vn', 'son2024', 'Sales', 12000000),
('STF006', 'Phạm Ngọc Anh', 'anh.pham', 'anh.pham@bookstream.vn', 'anh2024', 'Sales', 12000000);

INSERT INTO staff_supervision (supervisor_id, supervisee_id) VALUES
('STF002', 'STF003'),
('STF002', 'STF004'),
('STF002', 'STF005'),
('STF002', 'STF006');

-- ============================================================
-- ORDERS
-- ============================================================
INSERT INTO customer_order (order_id, customer_id, staff_id, voucher_id, order_status, order_date) VALUES
(1, 1, 'STF003', 1, 'Completed', '2024-11-15'),
(2, 3, 'STF003', 1, 'Completed', '2024-11-18'),
(3, 2, 'STF002', 2, 'Completed', '2024-11-20'),
(4, 5, 'STF004', 3, 'Processing', '2024-12-01'),
(5, 4, 'STF006', NULL, 'Processing', '2024-12-02'),
(6, 6, 'STF005', 4, 'Completed', '2024-11-25'),
(7, 6, 'STF005', NULL, 'Completed', '2024-11-28'),
-- July 2024
(8, 2, 'STF002', NULL, 'Completed', '2024-07-10'),
(9, 4, 'STF003', NULL, 'Completed', '2024-07-22'),
-- August 2024
(10, 1, 'STF004', 2, 'Completed', '2024-08-05'),
(11, 5, 'STF002', NULL, 'Completed', '2024-08-18'),
(12, 3, 'STF006', NULL, 'Completed', '2024-08-28'),
-- September 2024
(13, 6, 'STF003', 1, 'Completed', '2024-09-08'),
(14, 2, 'STF005', NULL, 'Completed', '2024-09-20'),
-- October 2024
(15, 4, 'STF004', 3, 'Completed', '2024-10-05'),
(16, 1, 'STF002', NULL, 'Completed', '2024-10-15'),
(17, 5, 'STF003', 4, 'Completed', '2024-10-28'),
-- December 2024 (more completed)
(18, 3, 'STF005', NULL, 'Completed', '2024-12-03'),
(19, 2, 'STF004', 2, 'Completed', '2024-12-04'),
(20, 6, 'STF006', NULL, 'Completed', '2024-12-04'),
(21, 4, 'STF002', 1, 'Completed', '2024-12-04');

INSERT INTO order_product (order_id, product_id, quantity) VALUES
(1, 1, 2),
(1, 7, 1),
(2, 2, 1),
(2, 8, 2),
(3, 4, 1),
(3, 9, 1),
(4, 5, 2),
(4, 1, 1),
(5, 6, 1),
(5, 10, 2),
(6, 3, 1),
(6, 11, 1),
(7, 11, 1),
(7, 10, 1),
-- Order 8 (July)
(8, 12, 1),
(8, 15, 2),
(8, 62, 1),
-- Order 9 (July)
(9, 20, 1),
(9, 25, 1),
-- Order 10 (August)
(10, 30, 2),
(10, 35, 1),
(10, 70, 3),
-- Order 11 (August)
(11, 40, 1),
(11, 45, 2),
-- Order 12 (August)
(12, 50, 1),
(12, 55, 1),
(12, 75, 2),
-- Order 13 (September)
(13, 18, 2),
(13, 22, 1),
(13, 80, 1),
-- Order 14 (September)
(14, 28, 1),
(14, 33, 2),
-- Order 15 (October)
(15, 38, 1),
(15, 42, 1),
(15, 85, 2),
-- Order 16 (October)
(16, 48, 2),
(16, 52, 1),
-- Order 17 (October)
(17, 56, 1),
(17, 58, 1),
(17, 90, 1),
-- Order 18 (December)
(18, 14, 1),
(18, 19, 2),
(18, 95, 1),
-- Order 19 (December)
(19, 24, 1),
(19, 29, 1),
(19, 100, 2),
-- Order 20 (December)
(20, 34, 2),
(20, 39, 1),
-- Order 21 (December)
(21, 44, 1),
(21, 49, 1),
(21, 105, 3);


-- ============================================================
-- SHIPPING RECORDS
-- ============================================================
INSERT INTO shipping_record (shipping_id, order_id, company_name, address, method, status, start_delivery_date, arrival_date) VALUES
(1, 1, 'Giao Hàng Nhanh', '28 Nguyễn Hữu Cảnh, Phường 22, Bình Thạnh, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-11-16', '2024-11-18'),
(2, 2, 'Viettel Post', '56 Trần Phú, Hải Châu, Đà Nẵng', 'Express', 'Delivered', '2024-11-19', '2024-11-20'),
(3, 3, 'J&T Express', '17 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-11-21', '2024-11-23'),
(4, 4, 'Giao Hàng Nhanh', '245 Lý Thường Kiệt, Tân Bình, TP. Hồ Chí Minh', 'Express', 'Shipped', '2024-12-02', NULL),
(5, 6, 'Shopee Express', '102 Võ Văn Tần, Phường 6, Quận 3, TP. Hồ Chí Minh', 'Express', 'Delivered', '2024-11-26', '2024-11-27'),
(6, 7, 'Giao Hàng Nhanh', '102 Võ Văn Tần, Phường 6, Quận 3, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-11-29', '2024-12-01'),
-- July 2024
(7, 8, 'Viettel Post', '17 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-07-11', '2024-07-14'),
(8, 9, 'Giao Hàng Nhanh', '9 Phạm Văn Đồng, Cầu Giấy, Hà Nội', 'Express', 'Delivered', '2024-07-23', '2024-07-24'),
-- August 2024
(9, 10, 'J&T Express', '28 Nguyễn Hữu Cảnh, Phường 22, Bình Thạnh, TP. Hồ Chí Minh', 'Express', 'Delivered', '2024-08-06', '2024-08-07'),
(10, 11, 'Shopee Express', '245 Lý Thường Kiệt, Tân Bình, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-08-19', '2024-08-22'),
(11, 12, 'Viettel Post', '56 Trần Phú, Hải Châu, Đà Nẵng', 'Express', 'Delivered', '2024-08-29', '2024-08-30'),
-- September 2024
(12, 13, 'Giao Hàng Nhanh', '102 Võ Văn Tần, Phường 6, Quận 3, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-09-09', '2024-09-12'),
(13, 14, 'J&T Express', '17 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 'Express', 'Delivered', '2024-09-21', '2024-09-22'),
-- October 2024
(14, 15, 'Shopee Express', '9 Phạm Văn Đồng, Cầu Giấy, Hà Nội', 'Express', 'Delivered', '2024-10-06', '2024-10-07'),
(15, 16, 'Viettel Post', '28 Nguyễn Hữu Cảnh, Phường 22, Bình Thạnh, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-10-16', '2024-10-19'),
(16, 17, 'Giao Hàng Nhanh', '245 Lý Thường Kiệt, Tân Bình, TP. Hồ Chí Minh', 'Express', 'Delivered', '2024-10-29', '2024-10-30'),
-- December 2024
(17, 18, 'J&T Express', '56 Trần Phú, Hải Châu, Đà Nẵng', 'Express', 'Delivered', '2024-12-03', '2024-12-04'),
(18, 19, 'Viettel Post', '17 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-12-04', '2024-12-04'),
(19, 20, 'Giao Hàng Nhanh', '102 Võ Văn Tần, Phường 6, Quận 3, TP. Hồ Chí Minh', 'Express', 'Delivered', '2024-12-04', '2024-12-04'),
(20, 21, 'Shopee Express', '9 Phạm Văn Đồng, Cầu Giấy, Hà Nội', 'Express', 'Delivered', '2024-12-04', '2024-12-04');

-- ============================================================
-- PAYMENTS
-- ============================================================
INSERT INTO payment (payment_id, order_id, status, transaction_reference, total_amount) VALUES
(1, 1, 'Completed', 'PAY20241115001', 386750),
(2, 2, 'Completed', 'PAY20241118001', 265250),
(3, 3, 'Completed', 'PAY20241120001', 461700),
(4, 4, 'Pending', 'PAY20241201001', 0),
(5, 5, 'Pending', 'PAY20241202001', 0),
(6, 6, 'Completed', 'PAY20241125001', 840725),
(7, 7, 'Completed', 'PAY20241128001', 735000),
-- July 2024
(8, 8, 'Completed', 'PAY20240710001', 524500),
(9, 9, 'Completed', 'PAY20240722001', 385000),
-- August 2024
(10, 10, 'Completed', 'PAY20240805001', 892000),
(11, 11, 'Completed', 'PAY20240818001', 675500),
(12, 12, 'Completed', 'PAY20240828001', 548750),
-- September 2024
(13, 13, 'Completed', 'PAY20240908001', 725000),
(14, 14, 'Completed', 'PAY20240920001', 468500),
-- October 2024
(15, 15, 'Completed', 'PAY20241005001', 612000),
(16, 16, 'Completed', 'PAY20241015001', 485000),
(17, 17, 'Completed', 'PAY20241028001', 758500),
-- December 2024
(18, 18, 'Completed', 'PAY20241203001', 562000),
(19, 19, 'Completed', 'PAY20241204001', 695500),
(20, 20, 'Completed', 'PAY20241204002', 425000),
(21, 21, 'Completed', 'PAY20241204003', 875000);

INSERT INTO online_payment (payment_id, provider, timestamp) VALUES
(1, 'Momo', '2024-11-15 09:20:00'),
(2, 'VNPay', '2024-11-18 10:45:00'),
(5, 'ZaloPay', '2024-12-02 14:05:00'),
(7, 'VNPay', '2024-11-28 15:30:00'),
(8, 'Momo', '2024-07-10 14:30:00'),
(10, 'VNPay', '2024-08-05 11:15:00'),
(11, 'ZaloPay', '2024-08-18 16:20:00'),
(14, 'Momo', '2024-09-20 09:45:00'),
(16, 'VNPay', '2024-10-15 13:00:00'),
(18, 'ZaloPay', '2024-12-03 10:30:00'),
(20, 'Momo', '2024-12-04 11:45:00');

INSERT INTO in_person_payment (payment_id, invoice_id, physical_address) VALUES
(3, 'INV20241120001', 'BookStream Store - 17 Lê Duẩn, Quận 1, TP. Hồ Chí Minh'),
(4, 'INV20241201001', 'BookStream Store - 245 Lý Thường Kiệt, Tân Bình'),
(6, 'INV20241125001', 'BookStream Store - 5 Lê Lợi, Quận 1, TP. Hồ Chí Minh'),
(9, 'INV20240722001', 'BookStream Store - 9 Phạm Văn Đồng, Cầu Giấy, Hà Nội'),
(12, 'INV20240828001', 'BookStream Store - 56 Trần Phú, Hải Châu, Đà Nẵng'),
(13, 'INV20240908001', 'BookStream Store - 102 Võ Văn Tần, Quận 3, TP. Hồ Chí Minh'),
(15, 'INV20241005001', 'BookStream Store - 9 Phạm Văn Đồng, Cầu Giấy, Hà Nội'),
(17, 'INV20241028001', 'BookStream Store - 245 Lý Thường Kiệt, Tân Bình'),
(19, 'INV20241204001', 'BookStream Store - 17 Lê Duẩn, Quận 1, TP. Hồ Chí Minh'),
(21, 'INV20241204003', 'BookStream Store - 9 Phạm Văn Đồng, Cầu Giấy, Hà Nội');

-- ============================================================
-- REVIEWS
-- ============================================================
INSERT INTO review (review_id, customer_id, order_id, product_id, rating, content, review_date) VALUES
(1, 1, 1, 1, 5, 'Sách rất hay và cảm động! Đọc xong nhớ tuổi thơ quá. Bìa sách đẹp, giấy in chất lượng.', '2024-11-20'),
(2, 2, 3, 4, 4, 'Sách viết dễ hiểu, phù hợp cho người mới học Python. Bài tập thực hành phong phú.', '2024-11-25'),
(3, 3, 2, 2, 5, 'Cuốn sách kinh điển, ai cũng nên đọc ít nhất một lần. Bản dịch tiếng Việt rất hay.', '2024-11-22'),
(4, 5, 4, 5, 4, 'Món ngon và dễ làm theo. Hình ảnh minh họa rất đẹp. Nên mua cho chị em phụ nữ.', '2024-12-05'),
(5, 4, 5, 6, 5, 'Tài liệu lịch sử có chiều sâu, viết khách quan. Rất phù hợp cho sinh viên sử học.', '2024-12-06'),
(6, 6, 6, 11, 4, 'Âm thanh ổn nhưng bình thường. Thiết kế đẹp, pin dùng khoảng 10 tiếng.', '2024-11-28');

-- ============================================================
-- MORE PRODUCTS - BOOKS
-- ============================================================
INSERT INTO product (product_id, name, description, price, stock_quantity, tax_id_number) VALUES
(12, 'Bí Ẩn Thành Phố Sương Mù', 'Tiểu thuyết trinh thám ly kỳ lấy bối cảnh Đà Lạt những năm 1960. Một vụ án mạng bí ẩn và cuộc điều tra đầy bất ngờ.', 135000, 75, '0301234567'),
(13, 'Thuật Toán Cho Người Bận Rộn', 'Giải thích các thuật toán phức tạp bằng ví dụ đời sống đơn giản. Phù hợp cho cả lập trình viên và người không chuyên.', 175000, 120, '0312345678'),
(14, 'Hành Trình Khám Phá Vũ Trụ', 'Sách khoa học phổ thông về thiên văn học. Từ Hệ Mặt Trời đến các thiên hà xa xôi, viết dễ hiểu và hấp dẫn.', 220000, 95, '0301234567'),
(15, 'Nghệ Thuật Nấu Ăn Với Gia Vị Việt', 'Cẩm nang sử dụng 50 loại gia vị Việt Nam trong nấu ăn. Bí quyết tạo nên hương vị đậm đà chuẩn Việt.', 155000, 60, '0334567890'),
(16, 'Tư Duy Lập Trình Hiện Đại', 'Clean Code, Design Patterns và Best Practices cho lập trình viên chuyên nghiệp năm 2025.', 199000, 140, '0312345678'),
(17, 'Vùng Đất Rồng Thiêng', 'Tiểu thuyết fantasy sử thi về truyền thuyết loài rồng Việt Nam. Kết hợp văn hóa dân gian với yếu tố giả tưởng hiện đại.', 145000, 80, '0323456789'),
(18, 'Trí Tuệ Nhân Tạo Thời Đại Mới', 'Tổng quan về AI, Machine Learning và Deep Learning. Từ lý thuyết đến ứng dụng thực tế trong đời sống.', 260000, 110, '0312345678'),
(19, 'Cẩm Nang Kỹ Năng Sinh Tồn', 'Hướng dẫn kỹ năng ngoài trời, tự vệ cơ bản và xử lý tình huống khẩn cấp. Sách gối đầu giường cho người yêu phiêu lưu.', 89000, 95, '0334567890'),
(20, 'Khởi Nghiệp 4.0', 'Chiến lược kinh doanh thời chuyển đổi số. Case study từ các startup Việt Nam thành công.', 175000, 105, '0345678901'),
(21, 'Tâm Lý Học Đám Đông', 'Phân tích hành vi tập thể và tâm lý xã hội. Hiểu rõ cách con người hành động trong nhóm.', 135000, 75, '0301234567'),
(22, 'Hành Trình Của Những Vì Sao', 'Sách khoa học vũ trụ dành cho thiếu nhi 8-14 tuổi. Hình ảnh tuyệt đẹp và thông tin hấp dẫn.', 210000, 200, '0323456789'),
(23, 'Nhà Giả Kim - Phiên Bản Đặc Biệt', 'Phiên bản bìa cứng với tranh minh họa độc quyền. Câu chuyện kinh điển về hành trình theo đuổi ước mơ.', 195000, 90, '0334567890'),
(24, 'Lịch Sử Thế Giới Tối Giản', 'Lược sử thế giới từ thời tiền sử đến hiện đại dưới dạng infographic. 500 trang kiến thức cô đọng.', 175000, 85, '0312345678'),
(25, 'Nghệ Thuật Sống Tối Giản', 'Phương pháp KonMari và các bí quyết xây dựng cuộc sống tinh gọn, hạnh phúc hơn.', 125000, 65, '0345678901'),
(26, 'Kiến Trúc Xanh Cho Tương Lai', 'Nguyên lý thiết kế công trình bền vững. Từ lý thuyết đến các dự án thực tế của KTS Việt Nam.', 245000, 100, '0334567890'),
(27, 'Bí Quyết Giao Tiếp Đa Văn Hóa', 'Kỹ năng giao tiếp hiệu quả trong môi trường quốc tế. Phù hợp cho người đi làm và du học sinh.', 99000, 130, '0312345678'),
(28, 'Chiến Binh Bầu Trời - Tập 1', 'Manga action shonen về những anh hùng bảo vệ bầu trời. Phong cách vẽ đẹp mắt, cốt truyện hấp dẫn.', 65000, 70, '0323456789'),
(29, 'Học Viện Phép Thuật Alpha - Tập 1', 'Light novel fantasy học đường. Một sinh viên bình thường bất ngờ có siêu năng lực và bước vào thế giới phép thuật.', 115000, 150, '0323456789'),
(30, 'Giáo Trình Cơ Sở Trí Tuệ Nhân Tạo', 'Giáo trình chính thức cho sinh viên CNTT. Lý thuyết AI từ cơ bản đến nâng cao với bài tập thực hành.', 180000, 90, '0301234567'),
(31, 'Machine Learning Nâng Cao', 'Kỹ thuật ML cho người có nền tảng. Deep Learning, Reinforcement Learning và các thuật toán tiên tiến.', 295000, 85, '0312345678'),
(32, 'Phân Tích Dữ Liệu Thực Chiến', 'Data Analysis với Python và SQL. 20 case study thực tế từ các doanh nghiệp Việt Nam.', 245000, 75, '0345678901'),
(33, 'Bách Khoa Nghề Nghiệp', 'Cẩm nang hướng nghiệp toàn diện cho học sinh THPT. Giới thiệu 50 ngành nghề hot nhất hiện nay.', 160000, 95, '0334567890'),
(34, 'Sổ Tay Kiến Thức Mỹ Thuật', 'Tổng hợp kiến thức hội họa, phối màu, bố cục dành cho người mới học vẽ.', 99000, 60, '0312345678'),
(35, 'Món Chay Sáng Tạo', 'Cookbook với 50 món chay theo phong cách fusion Á-Âu. Ngon miệng, đẹp mắt và bổ dưỡng.', 145000, 70, '0334567890'),
(36, 'Ký Ức Đà Lạt Xưa', 'Artbook tranh minh họa về Đà Lạt thập niên 1950-1970. Bộ sưu tập 100 bức tranh màu nước tuyệt đẹp.', 210000, 150, '0323456789');

INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id) VALUES
                                                                                 (12, '9786049999001', '2023-10-12', 'Lần 1', 1),
                                                                                 (13, '9786049999002', '2022-05-20', 'Lần 2', 3),
                                                                                 (14, '9786049999003', '2024-02-01', 'Lần 1', 2),
                                                                                 (15, '9786049999004', '2023-07-18', 'Lần 3', 4),
                                                                                 (16, '9786049999005', '2024-04-05', 'Lần 1', 5),
                                                                                 (17, '9786049999006', '2023-03-28', 'Lần 1', 1),
                                                                                 (18, '9786049999007', '2024-01-10', 'Lần 1', 3),
                                                                                 (19, '9786049999008', '2022-09-22', 'Lần 1', 5),
                                                                                 (20, '9786049999009', '2024-03-05', 'Lần 1', 2),
                                                                                 (21, '9786049999010', '2023-11-11', 'Lần 2', 1),
                                                                                 (22, '9786049999011', '2024-01-20', 'Lần 1', 2),
                                                                                 (23, '9786049999012', '2023-08-15', 'Lần 1', 4),
                                                                                 (24, '9786049999013', '2022-12-02', 'Lần 1', 3),
                                                                                 (25, '9786049999014', '2023-05-10', 'Lần 1', 5),
                                                                                 (26, '9786049999015', '2024-02-22', 'Lần 1', 5),
                                                                                 (27, '9786049999016', '2022-11-07', 'Lần 1', 3),
                                                                                 (28, '9786049999017', '2023-04-01', 'Lần 1', 2),
                                                                                 (29, '9786049999018', '2024-03-12', 'Lần 1', 2),
                                                                                 (30, '9786049999019', '2024-01-15', 'Lần 1', 1),
                                                                                 (31, '9786049999020', '2024-02-10', 'Lần 1', 3),
                                                                                 (32, '9786049999021', '2023-06-18', 'Lần 1', 5),
                                                                                 (33, '9786049999022', '2023-09-05', 'Lần 1', 4),
                                                                                 (34, '9786049999023', '2022-10-25', 'Lần 1', 3),
                                                                                 (35, '9786049999024', '2023-12-12', 'Lần 1', 4),
                                                                                 (36, '9786049999025', '2024-02-08', 'Lần 1', 1);

INSERT INTO hardcopy (product_id, print_edition, size, binding_type) VALUES
                                                                         (12, 'Bìa mềm', '14x20cm', 'Gáy keo'),
                                                                         (13, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
                                                                         (14, 'Bìa mềm', '19x27cm', 'Gáy keo'),
                                                                         (15, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
                                                                         (17, 'Bìa mềm', '14x20cm', 'Gáy keo'),
                                                                         (18, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
                                                                         (19, 'Bìa mềm', '14x20cm', 'Gáy keo'),
                                                                         (20, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
                                                                         (21, 'Bìa mềm', '14x20cm', 'Gáy keo'),
                                                                         (22, 'Bìa cứng', '19x27cm', 'Gáy chỉ'),
                                                                         (23, 'Bìa cứng', '19x27cm', 'Gáy keo'),
                                                                         (24, 'Bìa mềm', '16x24cm', 'Gáy keo'),
                                                                         (25, 'Bìa mềm', '14x20cm', 'Gáy keo'),
                                                                         (26, 'Bìa cứng', '19x27cm', 'Gáy chỉ'),
                                                                         (27, 'Bìa mềm', '14x20cm', 'Gáy keo'),
                                                                         (28, 'Bìa mềm', '12x18cm', 'Gáy keo'),
                                                                         (29, 'Bìa mềm', '12x18cm', 'Gáy keo'),
                                                                         (30, 'Bìa cứng', '19x27cm', 'Gáy chỉ'),
                                                                         (31, 'Bìa cứng', '19x27cm', 'Gáy chỉ'),
                                                                         (32, 'Bìa mềm', '16x24cm', 'Gáy keo'),
                                                                         (33, 'Bìa mềm', '16x24cm', 'Gáy keo'),
                                                                         (34, 'Bìa mềm', '12x18cm', 'Gáy keo'),
                                                                         (35, 'Bìa mềm', '16x24cm', 'Gáy keo'),
                                                                         (36, 'Bìa cứng', '19x27cm', 'Gáy chỉ');

INSERT INTO softcopy (product_id, file_format, license_key) VALUES
                                                                (16, 'PDF', 'Single Device License'),
                                                                (18, 'PDF', 'Enterprise License'),
                                                                (20, 'EPUB', 'Multi-Device License'),
                                                                (22, 'PDF', 'Kids Edition License'),
                                                                (23, 'PDF', 'Digital Art License'),
                                                                (24, 'PDF', 'Illustrated PDF'),
                                                                (26, 'PDF', 'Institutional License'),
                                                                (30, 'PDF', 'Edu License'),
                                                                (31, 'PDF', 'Professional License'),
                                                                (32, 'PDF', 'Team License');


INSERT INTO authors (author_id, full_name, biography, genre) VALUES
(6, 'Nguyễn Hải Đăng', 'Nhà văn trẻ chuyên viết truyện trinh thám và phiêu lưu, từng đoạt giải Văn học trẻ năm 2022.', 'Trinh thám'),
(7, 'Trần Minh Khoa', 'Chuyên gia khoa học dữ liệu tại FPT Software, diễn giả thường xuyên tại các hội thảo CNTT quốc tế.', 'Công nghệ'),
(8, 'Vũ Thiên Tường', 'Tiến sĩ Vật lý Thiên văn tại Viện Hàn lâm Khoa học Việt Nam, nghiên cứu về lỗ đen và vũ trụ học.', 'Khoa học'),
(9, 'Nguyễn Hương Giang', 'Food blogger với hơn 2 triệu followers, chủ kênh YouTube Bếp Việt Hiện Đại.', 'Ẩm thực'),
(10, 'Phạm Quốc Huy', 'Lập trình viên kỳ cựu với 15 năm kinh nghiệm tại Silicon Valley, hiện là CTO của một startup công nghệ.', 'Công nghệ'),
(11, 'Lý Thiên Vân', 'Tác giả tiểu thuyết fantasy nổi tiếng, bút danh quen thuộc trên các nền tảng đọc truyện online.', 'Fantasy'),
(12, 'Hoàng Tuệ Minh', 'Tiến sĩ AI tại MIT, hiện là nhà nghiên cứu chính tại VinAI Research.', 'AI/ML'),
(13, 'Ngô Sơn Lâm', 'Huấn luyện viên kỹ năng sinh tồn, từng tham gia nhiều chương trình thực tế về wilderness survival.', 'Kỹ năng sống'),
(14, 'Bùi Gia Khánh', 'Nhà sáng lập 3 startup công nghệ thành công, mentor tại nhiều chương trình khởi nghiệp quốc gia.', 'Kinh doanh'),
(15, 'Nguyễn Thái An', 'Tiến sĩ Tâm lý học tại Đại học Sư phạm TP.HCM, chuyên gia về tâm lý học hành vi.', 'Tâm lý học'),
(16, 'Mai Sao Khuê', 'Giảng viên thiên văn học tại Trung tâm Khoa học và Công nghệ trẻ, chuyên viết sách khoa học cho trẻ em.', 'Khoa học'),
(17, 'Paulo Coelho', 'Nhà văn Brazil nổi tiếng thế giới, tác giả cuốn Nhà Giả Kim với hơn 150 triệu bản được bán ra toàn cầu.', 'Văn học'),
(18, 'Đinh Tư Duy', 'Nhà thiết kế infographic, từng làm việc cho National Geographic và BBC.', 'Kiến thức phổ thông'),
(19, 'Marie Kondo', 'Chuyên gia tối giản người Nhật, tác giả phương pháp dọn dẹp KonMari nổi tiếng thế giới.', 'Lối sống'),
(20, 'Võ Trọng Nghĩa', 'Kiến trúc sư Việt Nam nổi tiếng quốc tế với các công trình kiến trúc xanh, từng đoạt nhiều giải thưởng WAN Awards.', 'Kiến trúc'),
(21, 'Phan Ánh Dương', 'Chuyên gia giao tiếp đa văn hóa, giảng viên tại các tập đoàn đa quốc gia.', 'Kỹ năng'),
(22, 'Akira Toriyama', 'Họa sĩ manga huyền thoại người Nhật, cha đẻ của Dragon Ball và Dr. Slump.', 'Manga'),
(23, 'Reki Kawahara', 'Tác giả light novel Sword Art Online, một trong những series light novel bán chạy nhất lịch sử.', 'Light Novel'),
(24, 'Lê Quang Trí', 'Tiến sĩ AI tại Stanford, giáo sư thỉnh giảng tại Đại học Bách khoa Hà Nội.', 'AI/ML'),
(25, 'Nguyễn Khải Nguyên', 'Kỹ sư Machine Learning tại Google Brain, tác giả nhiều bài báo khoa học uy tín.', 'Machine Learning'),
(26, 'Trịnh Hải Nam', 'Giám đốc Data tại VNG Corporation, chuyên gia phân tích dữ liệu doanh nghiệp.', 'Data Science'),
(27, 'Võ Thanh Tâm', 'Chuyên gia hướng nghiệp với 20 năm kinh nghiệm tư vấn tại các trường THPT.', 'Hướng nghiệp'),
(28, 'Nguyễn Mỹ Linh', 'Họa sĩ mỹ thuật ứng dụng, giảng viên tại Đại học Mỹ thuật TP.HCM.', 'Mỹ thuật'),
(29, 'Phạm Bích Thảo', 'Đầu bếp thuần chay chuyên nghiệp, chủ nhà hàng chay cao cấp tại Hà Nội.', 'Ẩm thực'),
(30, 'Đỗ Hoài Lam', 'Họa sĩ tranh phong cảnh, nổi tiếng với bộ tranh ký ức Đà Lạt xưa.', 'Artbook'),
-- More international and Vietnamese authors
(31, 'Nguyễn Du', 'Đại thi hào dân tộc Việt Nam, tác giả Truyện Kiều - kiệt tác văn học cổ điển Việt Nam.', 'Thơ ca'),
(32, 'Nam Cao', 'Nhà văn hiện thực xuất sắc của văn học Việt Nam, tác giả Chí Phèo, Lão Hạc.', 'Văn học hiện thực'),
(33, 'Haruki Murakami', 'Nhà văn Nhật Bản nổi tiếng thế giới với phong cách siêu thực, tác giả Rừng Na-uy, Kafka Bên Bờ Biển.', 'Tiểu thuyết'),
(34, 'Tô Hoài', 'Nhà văn lớn của Việt Nam, tác giả Dế Mèn Phiêu Lưu Ký - tác phẩm kinh điển dành cho thiếu nhi.', 'Thiếu nhi'),
(35, 'Vũ Trọng Phụng', 'Nhà văn hiện thực phê phán xuất sắc, tác giả Số Đỏ, Giông Tố.', 'Văn học hiện thực'),
(36, 'Stephen Hawking', 'Nhà vật lý lý thuyết người Anh, tác giả Lược Sử Thời Gian - sách khoa học bán chạy nhất mọi thời đại.', 'Khoa học'),
(37, 'Ngô Tất Tố', 'Nhà văn hiện thực phê phán, tác giả Tắt Đèn - tiểu thuyết kinh điển về nông thôn Việt Nam.', 'Văn học hiện thực'),
(38, 'Thạch Lam', 'Nhà văn lãng mạn với văn phong nhẹ nhàng, tinh tế, tác giả Gió Đầu Mùa, Hà Nội Ba Mươi Sáu Phố Phường.', 'Văn học'),
(39, 'Yuval Noah Harari', 'Nhà sử học và giáo sư người Israel, tác giả bộ ba Sapiens, Homo Deus, 21 Lessons.', 'Lịch sử'),
(40, 'Xuân Diệu', 'Nhà thơ lớn của Việt Nam, được mệnh danh là Ông hoàng thơ tình với tập thơ Thơ Thơ.', 'Thơ ca'),
(41, 'Hồ Chí Minh', 'Lãnh tụ vĩ đại của dân tộc Việt Nam, tác giả Nhật Ký Trong Tù, Tuyên Ngôn Độc Lập.', 'Chính trị'),
(42, 'Antoine de Saint-Exupéry', 'Nhà văn và phi công người Pháp, tác giả Hoàng Tử Bé - tác phẩm được dịch nhiều nhất thế giới.', 'Văn học'),
(43, 'Victor Hugo', 'Đại văn hào Pháp, tác giả Những Người Khốn Khổ, Nhà Thờ Đức Bà Paris.', 'Văn học'),
(44, 'Fyodor Dostoevsky', 'Nhà văn Nga vĩ đại, tác giả Tội Ác và Trừng Phạt, Anh Em Nhà Karamazov.', 'Văn học'),
(45, 'Gabriel García Márquez', 'Nhà văn Colombia đoạt giải Nobel, tác giả Trăm Năm Cô Đơn - kiệt tác văn học Mỹ Latin.', 'Văn học'),
(46, 'Albert Camus', 'Nhà văn và triết gia Pháp đoạt giải Nobel, tác giả Người Xa Lạ, Dịch Hạch.', 'Triết học'),
(47, 'Franz Kafka', 'Nhà văn Do Thái viết tiếng Đức, tác giả Hóa Thân, Vụ Án - những tác phẩm siêu thực kinh điển.', 'Văn học'),
(48, 'Ernest Hemingway', 'Nhà văn Mỹ đoạt giải Nobel, tác giả Ông Già và Biển Cả, Giã Từ Vũ Khí.', 'Văn học'),
(49, 'Leo Tolstoy', 'Đại văn hào Nga, tác giả Chiến Tranh và Hòa Bình, Anna Karenina.', 'Văn học'),
(50, 'Jane Austen', 'Nhà văn Anh nổi tiếng với tiểu thuyết lãng mạn, tác giả Kiêu Hãnh và Định Kiến.', 'Văn học'),
(51, 'Mark Twain', 'Nhà văn hài hước Mỹ, tác giả Tom Sawyer, Huckleberry Finn.', 'Văn học'),
(52, 'J.K. Rowling', 'Nhà văn Anh, tác giả series Harry Potter - bộ truyện phép thuật bán chạy nhất lịch sử.', 'Fantasy'),
(53, 'George Orwell', 'Nhà văn Anh nổi tiếng với tiểu thuyết dystopia, tác giả 1984, Trại Súc Vật.', 'Chính trị'),
(54, 'Agatha Christie', 'Nữ hoàng truyện trinh thám, tác giả series Hercule Poirot và Miss Marple.', 'Trinh thám'),
(55, 'Dan Brown', 'Nhà văn Mỹ chuyên thể loại thriller, tác giả Mật Mã Da Vinci, Thiên Thần và Ác Quỷ.', 'Thriller'),
(56, 'Khaled Hosseini', 'Nhà văn Mỹ gốc Afghanistan, tác giả Người Đua Diều, Ngàn Mặt Trời Rực Rỡ.', 'Văn học'),
(57, 'Mitch Albom', 'Nhà văn và nhà báo Mỹ, tác giả Thứ Ba Cuối Cùng, Năm Người Bạn Gặp Trên Thiên Đường.', 'Văn học'),
(58, 'Robin Sharma', 'Tác giả và diễn giả người Canada, chuyên gia về leadership và self-help.', 'Self-help'),
(59, 'Robert Kiyosaki', 'Doanh nhân và tác giả người Mỹ, tác giả Cha Giàu Cha Nghèo.', 'Tài chính'),
(60, 'Napoleon Hill', 'Tác giả người Mỹ, cha đẻ cuốn Nghĩ Giàu Làm Giàu - sách self-help kinh điển.', 'Self-help');


INSERT INTO book_author (product_id, author_id) VALUES
                                                 (12, 6),
                                                 (13, 7),
                                                 (14, 8),
                                                 (15, 9),
                                                 (16, 10),
                                                 (17, 11),
                                                 (18, 12),
                                                 (19, 13),
                                                 (20, 14),
                                                 (21, 15),
                                                 (22, 16),
                                                 (23, 17),
                                                 (24, 18),
                                                 (25, 19),
                                                 (26, 20),
                                                 (27, 21),
                                                 (28, 22),
                                                 (29, 23),
                                                 (30, 24),
                                                 (31, 25),
                                                 (32, 26),
                                                 (33, 27),
                                                 (34, 28),
                                                 (35, 29),
                                                 (36, 30);

INSERT INTO product_category (product_id, category) VALUES
                                                        (12, 'Trinh thám'),
                                                        (13, 'Công nghệ'),
                                                        (14, 'Khoa học'),
                                                        (15, 'Ẩm thực'),
                                                        (16, 'Công nghệ'),
                                                        (17, 'Fantasy'),
                                                        (18, 'AI/ML'),
                                                        (19, 'Kỹ năng sống'),
                                                        (20, 'Kinh doanh'),
                                                        (21, 'Tâm lý học'),
                                                        (22, 'Thiếu nhi'),
                                                        (23, 'Artbook'),
                                                        (24, 'Lịch sử'),
                                                        (25, 'Self-help'),
                                                        (26, 'Kiến trúc'),
                                                        (27, 'Kỹ năng'),
                                                        (28, 'Truyện tranh'),
                                                        (29, 'Light Novel'),
                                                        (30, 'AI/ML'),
                                                        (31, 'Machine Learning'),
                                                        (32, 'Data'),
                                                        (33, 'Hướng nghiệp'),
                                                        (34, 'Mỹ thuật'),
                                                        (35, 'Ẩm thực'),
                                                        (36, 'Artbook');


INSERT INTO product (product_id, name, description, price, stock_quantity, tax_id_number) VALUES
-- BOOKS
(37, 'Rừng Na-uy', 'Tiểu thuyết kinh điển của Haruki Murakami về tình yêu, mất mát và sự trưởng thành. Bản dịch tiếng Việt được đánh giá cao.', 175000, 120, '0323456789'),
(38, 'Lược Sử Thời Gian', 'Stephen Hawking giải thích vũ trụ từ Big Bang đến lỗ đen. Sách khoa học bán chạy nhất mọi thời đại.', 195000, 85, '0301234567'),
(39, 'Sapiens - Lược Sử Loài Người', 'Yuval Noah Harari viết về hành trình 70.000 năm của nhân loại từ người vượn đến thời đại công nghệ.', 235000, 150, '0312345678'),
(40, 'Harry Potter và Hòn Đá Phù Thủy', 'Tập 1 series phép thuật huyền thoại của J.K. Rowling. Phiên bản bìa cứng kỷ niệm 25 năm.', 185000, 200, '0323456789'),
(41, '1984', 'Tiểu thuyết dystopia kinh điển của George Orwell về chế độ toàn trị. Bản dịch mới nhất 2024.', 125000, 90, '0334567890'),
-- NON-BOOKS (Stationery & Office)
(42, 'Bút Máy Parker IM Premium', 'Bút máy cao cấp thương hiệu Parker, thân nhôm anodized, ngòi thép không gỉ. Phù hợp làm quà tặng.', 850000, 45, '0345678901'),
(43, 'Bình Giữ Nhiệt Lock&Lock 500ml', 'Bình giữ nhiệt inox 304, giữ nóng 12h/lạnh 24h. Nắp thông minh, thiết kế gọn nhẹ.', 320000, 60, '0334567890'),
(44, 'Bộ Bút Màu Faber-Castell 48 Màu', 'Bộ bút chì màu cao cấp từ Đức, chống nước, lên màu mịn. Dành cho học sinh và họa sĩ.', 295000, 80, '0323456789'),
(45, 'Đèn Đọc Sách LED Xiaomi', 'Đèn bàn LED bảo vệ mắt, 3 chế độ ánh sáng, pin sạc USB-C. Thiết kế tối giản hiện đại.', 285000, 100, '0345678901'),
(46, 'Giá Đỡ Sách Gỗ Tre Tự Nhiên', 'Book stand gỗ tre organic, điều chỉnh được góc nghiêng. Thân thiện môi trường, bền đẹp.', 145000, 75, '0334567890');

INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id) VALUES
(37, '9786049999026', '2023-05-15', 'Lần 3', 1),
(38, '9786049999027', '2024-01-20', 'Lần 2', 3),
(39, '9786049999028', '2024-03-10', 'Lần 1', 5),
(40, '9786049999029', '2024-06-01', 'Lần 2', 2),
(41, '9786049999030', '2024-04-15', 'Lần 1', 4);

INSERT INTO hardcopy (product_id, print_edition, size, binding_type) VALUES
(37, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(38, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(39, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(40, 'Bìa cứng', '19x27cm', 'Gáy chỉ'),
(41, 'Bìa mềm', '14x20cm', 'Gáy keo');

INSERT INTO softcopy (product_id, file_format, license_key) VALUES
(39, 'EPUB', 'Multi-Device License'),
(40, 'PDF', 'Personal Use License');

INSERT INTO non_book (product_id, item_type, material, brand) VALUES
(42, 'Bút viết', 'Kim loại cao cấp', 'Parker'),
(43, 'Bình giữ nhiệt', 'Thép không gỉ 304', 'Lock&Lock'),
(44, 'Dụng cụ vẽ', 'Gỗ và chì màu', 'Faber-Castell'),
(45, 'Đèn đọc sách', 'Nhựa ABS + LED', 'Xiaomi'),
(46, 'Giá đỡ sách', 'Gỗ tre tự nhiên', 'Eco Bamboo');

INSERT INTO book_author (product_id, author_id) VALUES
(37, 33),  -- Haruki Murakami (đã có trong authors, ID 33 giả định)
(38, 36),  -- Stephen Hawking
(39, 39),  -- Yuval Noah Harari
(40, 52),  -- J.K. Rowling
(41, 53);  -- George Orwell

INSERT INTO product_category (product_id, category) VALUES
(37, 'Văn học'),
(37, 'Tiểu thuyết'),
(38, 'Khoa học'),
(38, 'Vật lý'),
(39, 'Lịch sử'),
(39, 'Khoa học xã hội'),
(40, 'Fantasy'),
(40, 'Thiếu nhi'),
(41, 'Văn học'),
(41, 'Kinh điển'),
(42, 'Văn phòng phẩm'),
(43, 'Văn phòng phẩm'),
(43, 'Quà tặng'),
(44, 'Dụng cụ mỹ thuật'),
(45, 'Phụ kiện công nghệ'),
(46, 'Phụ kiện đọc sách');

INSERT INTO product (product_id, name, description, price, stock_quantity, tax_id_number) VALUES
-- BOOKS (47-56) - UNIQUE TITLES (not duplicating products 1-11)
(47, 'Tội Ác và Trừng Phạt', 'Tiểu thuyết kinh điển của Dostoevsky về tội lỗi, cứu rỗi và bản chất con người. Bản dịch mới nhất.', 185000, 80, '0301234567'),
(48, 'Hoàng Tử Bé', 'Câu chuyện triết lý về tình bạn và ý nghĩa cuộc sống. Tác phẩm được dịch ra nhiều ngôn ngữ nhất thế giới.', 85000, 200, '0312345678'),
(49, 'Tắt Đèn', 'Tiểu thuyết hiện thực phê phán nổi tiếng của Ngô Tất Tố về cuộc sống nông thôn Việt Nam trước Cách mạng.', 75000, 120, '0323456789'),
(50, 'Dế Mèn Phiêu Lưu Ký', 'Tác phẩm kinh điển của Tô Hoài về cuộc phiêu lưu của chú Dế Mèn. Sách thiếu nhi được yêu thích nhất Việt Nam.', 78000, 180, '0334567890'),
(51, 'Kafka Bên Bờ Biển', 'Tiểu thuyết siêu thực của Haruki Murakami về cậu bé 15 tuổi bỏ nhà đi tìm mẹ và chị gái.', 165000, 90, '0345678901'),
(52, 'Vũ Trụ Trong Vỏ Hạt Dẻ', 'Stephen Hawking tiếp tục hành trình khám phá vũ trụ với lý thuyết dây và các chiều không gian.', 210000, 75, '0301234567'),
(53, 'Homo Deus - Lược Sử Tương Lai', 'Yuval Noah Harari dự đoán tương lai nhân loại với AI, công nghệ sinh học và sự bất tử.', 245000, 110, '0312345678'),
(54, 'Harry Potter và Phòng Chứa Bí Mật', 'Tập 2 series Harry Potter. Hogwarts bị đe dọa bởi một thế lực bí ẩn từ Phòng Chứa Bí Mật.', 195000, 180, '0323456789'),
(55, 'Trại Súc Vật', 'Ngụ ngôn chính trị của George Orwell về cuộc cách mạng của các con vật trong trang trại.', 85000, 95, '0334567890'),
(56, 'Cho Tôi Xin Một Vé Đi Tuổi Thơ', 'Nguyễn Nhật Ánh đưa người đọc trở về với ký ức tuổi thơ hồn nhiên và đáng yêu.', 89000, 150, '0345678901'),
-- NON-BOOKS (57-66)
(57, 'Bộ Thước Kẻ Inox 4 Món', 'Thước kẻ, êke, thước đo độ và compa inox không gỉ. Độ chính xác cao cho học sinh và kỹ thuật.', 65000, 150, '0323456789'),
(58, 'Hộp Bút Chì 2B Staedtler 12 Cây', 'Bút chì gỗ cao cấp từ Đức, độ đậm 2B lý tưởng cho thi cử và vẽ phác thảo.', 78000, 200, '0312345678'),
(59, 'Giấy In A4 Double A 80gsm (500 tờ)', 'Giấy in văn phòng cao cấp, trắng sáng, không kẹt máy. Tiêu chuẩn Thái Lan.', 125000, 300, '0334567890'),
(60, 'Kẹp Giấy Kim Loại Hộp 100 Cái', 'Kẹp giấy thép mạ niken chống gỉ, đa kích cỡ. Phù hợp văn phòng và học tập.', 25000, 400, '0345678901'),
(61, 'Bảng Vẽ Phác Thảo A3 Canson', 'Sketchbook 50 trang giấy Canson 150gsm, bìa cứng. Dành cho học sinh mỹ thuật.', 185000, 80, '0323456789'),
(62, 'Màu Nước Winsor & Newton 12 Màu', 'Bộ màu nước chuyên nghiệp từ Anh, độ bền màu cao, phù hợp cho họa sĩ và sinh viên mỹ thuật.', 450000, 45, '0312345678'),
(63, 'Đế Dán Điện Thoại Pop Socket', 'Đế dán lưng điện thoại tiện lợi, có thể làm giá đỡ xem video. Nhiều họa tiết sách và văn học.', 55000, 250, '0345678901'),
(64, 'Túi Vải Canvas In Hình Sách', 'Túi tote canvas 100% cotton, in hình các tác phẩm văn học kinh điển. Thân thiện môi trường.', 95000, 120, '0334567890'),
(65, 'Bookmark Kim Loại Mạ Vàng', 'Bộ 5 bookmark kim loại mạ vàng với các biểu tượng văn học. Hộp quà tặng sang trọng.', 125000, 90, '0323456789'),
(66, 'Flashcard Từ Vựng Tiếng Anh IELTS', 'Bộ 500 flashcard từ vựng IELTS theo chủ đề, kèm ví dụ và phiên âm. In 2 mặt chất lượng cao.', 185000, 150, '0301234567');

INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id) VALUES
(47, '9786049999031', '2024-01-15', 'Lần 3', 1),
(48, '9786049999032', '2023-11-20', 'Lần 2', 3),
(49, '9786049999033', '2024-05-10', 'Lần 1', 2),
(50, '9786049999034', '2024-02-28', 'Lần 2', 1),
(51, '9786049999035', '2023-08-15', 'Lần 1', 4),
(52, '9786049999036', '2024-03-22', 'Lần 2', 3),
(53, '9786049999037', '2024-06-18', 'Lần 1', 5),
(54, '9786049999038', '2024-07-01', 'Lần 2', 2),
(55, '9786049999039', '2024-04-12', 'Lần 1', 4),
(56, '9786049999040', '2023-12-25', 'Lần 3', 1);

INSERT INTO hardcopy (product_id, print_edition, size, binding_type) VALUES
(47, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(48, 'Bìa mềm', '13x19cm', 'Gáy keo'),
(49, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(50, 'Bìa mềm', '13x19cm', 'Gáy keo'),
(51, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(52, 'Bìa cứng', '19x27cm', 'Gáy chỉ'),
(53, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(54, 'Bìa cứng', '19x27cm', 'Gáy chỉ'),
(55, 'Bìa mềm', '13x19cm', 'Gáy keo'),
(56, 'Bìa mềm', '13x19cm', 'Gáy keo');

INSERT INTO softcopy (product_id, file_format, license_key) VALUES
(47, 'EPUB', 'Personal License'),
(48, 'PDF', 'Single Device License'),
(53, 'EPUB', 'Multi-Device License'),
(54, 'PDF', 'Personal Use License');

INSERT INTO non_book (product_id, item_type, material, brand) VALUES
(57, 'Dụng cụ học tập', 'Inox không gỉ', 'Thiên Long'),
(58, 'Bút viết', 'Gỗ tự nhiên', 'Staedtler'),
(59, 'Giấy in', 'Bột gỗ nguyên chất', 'Double A'),
(60, 'Dụng cụ văn phòng', 'Thép mạ niken', 'Plus'),
(61, 'Dụng cụ vẽ', 'Giấy Canson cao cấp', 'Canson'),
(62, 'Màu vẽ', 'Màu nước chuyên nghiệp', 'Winsor & Newton'),
(63, 'Phụ kiện điện thoại', 'Nhựa ABS', 'PopSockets'),
(64, 'Túi vải', 'Cotton canvas', 'Book Lover'),
(65, 'Bookmark', 'Kim loại mạ vàng', 'Literary Gifts'),
(66, 'Flashcard', 'Giấy couché 300gsm', 'IELTS Master');

INSERT INTO book_author (product_id, author_id) VALUES
(47, 44),  -- Dostoevsky
(48, 42),  -- Antoine de Saint-Exupéry
(49, 37),  -- Ngô Tất Tố
(50, 34),  -- Tô Hoài
(51, 33),  -- Haruki Murakami
(52, 36),  -- Stephen Hawking
(53, 39),  -- Yuval Noah Harari
(54, 52),  -- J.K. Rowling
(55, 53),  -- George Orwell
(56, 1);   -- Nguyễn Nhật Ánh

INSERT INTO product_category (product_id, category) VALUES
(47, 'Văn học'),
(47, 'Kinh điển'),
(48, 'Văn học'),
(48, 'Triết học'),
(49, 'Văn học Việt Nam'),
(49, 'Kinh điển'),
(50, 'Thiếu nhi'),
(50, 'Văn học Việt Nam'),
(51, 'Văn học'),
(51, 'Tiểu thuyết'),
(52, 'Khoa học'),
(52, 'Vật lý'),
(53, 'Lịch sử'),
(53, 'Tương lai học'),
(54, 'Fantasy'),
(54, 'Thiếu nhi'),
(55, 'Văn học'),
(55, 'Kinh điển'),
(56, 'Văn học'),
(56, 'Thiếu nhi'),
(57, 'Dụng cụ học tập'),
(58, 'Văn phòng phẩm'),
(59, 'Giấy in'),
(60, 'Văn phòng phẩm'),
(61, 'Dụng cụ mỹ thuật'),
(62, 'Dụng cụ mỹ thuật'),
(63, 'Phụ kiện lifestyle'),
(64, 'Quà tặng'),
(64, 'Túi vải'),
(65, 'Phụ kiện đọc sách'),
(65, 'Quà tặng'),
(66, 'Sản phẩm giáo dục');

-- ============================================================
-- BATCH 8: 20 MORE PRODUCTS (10 BOOKS + 10 NON-BOOKS)
-- ============================================================
INSERT INTO product (product_id, name, description, price, stock_quantity, tax_id_number) VALUES
-- BOOKS (67-76)
(67, 'Số Đỏ', 'Tiểu thuyết trào phúng kinh điển của Vũ Trọng Phụng về xã hội tư sản Việt Nam thập niên 1930.', 95000, 85, '0301234567'),
(68, 'Chí Phèo', 'Tập truyện ngắn kinh điển của Nam Cao về thân phận người nông dân Việt Nam trước Cách mạng.', 75000, 120, '0312345678'),
(69, 'Truyện Kiều', 'Kiệt tác thơ lục bát của Đại thi hào Nguyễn Du. Phiên bản song ngữ Việt-Anh với chú thích.', 185000, 100, '0323456789'),
(70, 'Những Người Khốn Khổ', 'Đại tác phẩm của Victor Hugo về tình yêu, công lý và sự cứu chuộc. Bản dịch đầy đủ 2 tập.', 450000, 60, '0334567890'),
(71, 'Trăm Năm Cô Đơn', 'Tiểu thuyết huyền ảo của García Márquez về dòng họ Buendía qua bảy thế hệ.', 195000, 75, '0345678901'),
(72, 'Người Đua Diều', 'Tiểu thuyết cảm động của Khaled Hosseini về tình bạn và sự chuộc lỗi ở Afghanistan.', 135000, 110, '0301234567'),
(73, 'Cha Giàu Cha Nghèo', 'Cuốn sách tài chính cá nhân bán chạy nhất của Robert Kiyosaki về tư duy làm giàu.', 145000, 200, '0312345678'),
(74, 'Nghĩ Giàu Làm Giàu', 'Sách self-help kinh điển của Napoleon Hill về 13 nguyên tắc thành công.', 125000, 180, '0323456789'),
(75, 'Mật Mã Da Vinci', 'Tiểu thuyết thriller hấp dẫn của Dan Brown về bí ẩn tôn giáo và lịch sử.', 175000, 95, '0334567890'),
(76, 'Và Rồi Núi Vọng', 'Tiểu thuyết xúc động của Khaled Hosseini về số phận hai chị em ly tán ở Afghanistan.', 145000, 85, '0345678901'),
-- NON-BOOKS (77-86)
(77, 'Hộp Bút Dạ Stabilo 24 Màu', 'Bút dạ cao cấp từ Đức, đầu bút fiber mềm, màu tươi sáng. Phù hợp cho học sinh và designer.', 185000, 120, '0323456789'),
(78, 'Bìa Kẹp Hồ Sơ A4 Leitz', 'Bìa kẹp hồ sơ cao cấp từ Đức, có kẹp đàn hồi, bền đẹp. Đa màu sắc cho văn phòng chuyên nghiệp.', 45000, 300, '0312345678'),
(79, 'Máy Tính Casio FX-580VN X', 'Máy tính khoa học được phép mang vào phòng thi, 521 chức năng, màn hình hiển thị tự nhiên.', 650000, 80, '0345678901'),
(80, 'Bộ Tẩy Mono Tombow 5 Cái', 'Tẩy cao cấp Nhật Bản, tẩy sạch không để lại vết, không làm rách giấy. Bộ 5 kích cỡ.', 75000, 200, '0334567890'),
(81, 'Cặp Sách Học Sinh Tiger Family', 'Cặp sách ergonomic từ Đức, chống gù lưng, chất liệu chống thấm nước. Nhiều họa tiết.', 890000, 50, '0323456789'),
(82, 'Bộ Cọ Vẽ Acrylic 12 Cây', 'Bộ cọ vẽ chuyên nghiệp cho màu acrylic, đầu cọ tổng hợp, cán gỗ tự nhiên.', 145000, 90, '0312345678'),
(83, 'Đồng Hồ Để Bàn Vintage', 'Đồng hồ để bàn phong cách vintage, kim loại mạ đồng, chạy pin yên lặng. Trang trí bàn làm việc.', 275000, 65, '0334567890'),
(84, 'Hộp Đựng Bút Gỗ Óc Chó', 'Hộp đựng bút thủ công từ gỗ óc chó Mỹ, thiết kế sang trọng. Quà tặng cao cấp.', 420000, 40, '0345678901'),
(85, 'Bảng Trắng Mini Để Bàn', 'Bảng trắng từ tính kích thước 30x40cm, kèm bút và nam châm. Tiện cho ghi chú và brainstorm.', 125000, 150, '0323456789'),
(86, 'Đèn Bàn Học Sinh Philips', 'Đèn bàn LED chống cận 10W, điều chỉnh 3 mức sáng, thiết kế hiện đại. Bảo hành 2 năm.', 385000, 75, '0301234567');

INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id) VALUES
(67, '9786049999041', '2024-02-15', 'Lần 2', 1),
(68, '9786049999042', '2024-03-20', 'Lần 1', 2),
(69, '9786049999043', '2024-01-10', 'Lần 3', 3),
(70, '9786049999044', '2023-11-25', 'Lần 1', 4),
(71, '9786049999045', '2024-04-18', 'Lần 2', 5),
(72, '9786049999046', '2024-05-22', 'Lần 1', 1),
(73, '9786049999047', '2024-06-10', 'Lần 3', 3),
(74, '9786049999048', '2024-07-05', 'Lần 2', 5),
(75, '9786049999049', '2023-12-12', 'Lần 1', 2),
(76, '9786049999050', '2024-08-01', 'Lần 1', 4);

INSERT INTO hardcopy (product_id, print_edition, size, binding_type) VALUES
(67, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(68, 'Bìa mềm', '13x19cm', 'Gáy keo'),
(69, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(70, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(71, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(72, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(73, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(74, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(75, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(76, 'Bìa mềm', '14x20cm', 'Gáy keo');

INSERT INTO softcopy (product_id, file_format, license_key) VALUES
(72, 'EPUB', 'Personal License'),
(73, 'PDF', 'Multi-Device License'),
(74, 'EPUB', 'Single Device License'),
(75, 'PDF', 'Personal Use License');

INSERT INTO non_book (product_id, item_type, material, brand) VALUES
(77, 'Bút viết', 'Nhựa cao cấp', 'Stabilo'),
(78, 'Dụng cụ văn phòng', 'Nhựa PP', 'Leitz'),
(79, 'Thiết bị học tập', 'Nhựa ABS', 'Casio'),
(80, 'Dụng cụ học tập', 'Cao su tổng hợp', 'Tombow'),
(81, 'Cặp sách', 'Polyester chống thấm', 'Tiger Family'),
(82, 'Dụng cụ vẽ', 'Gỗ và lông tổng hợp', 'Art Pro'),
(83, 'Đồng hồ', 'Kim loại mạ đồng', 'Vintage Home'),
(84, 'Hộp đựng bút', 'Gỗ óc chó', 'Wood Craft'),
(85, 'Bảng viết', 'Kim loại từ tính', 'Board Master'),
(86, 'Đèn học', 'Nhựa ABS + LED', 'Philips');

INSERT INTO book_author (product_id, author_id) VALUES
(67, 35),  -- Vũ Trọng Phụng
(68, 32),  -- Nam Cao
(69, 31),  -- Nguyễn Du
(70, 43),  -- Victor Hugo
(71, 45),  -- García Márquez
(72, 56),  -- Khaled Hosseini
(73, 59),  -- Robert Kiyosaki
(74, 60),  -- Napoleon Hill
(75, 55),  -- Dan Brown
(76, 56);  -- Khaled Hosseini

INSERT INTO product_category (product_id, category) VALUES
(67, 'Văn học Việt Nam'),
(67, 'Kinh điển'),
(68, 'Văn học Việt Nam'),
(68, 'Kinh điển'),
(69, 'Thơ ca'),
(69, 'Văn học Việt Nam'),
(70, 'Văn học'),
(70, 'Kinh điển'),
(71, 'Văn học'),
(71, 'Tiểu thuyết'),
(72, 'Văn học'),
(72, 'Tiểu thuyết'),
(73, 'Tài chính'),
(73, 'Self-help'),
(74, 'Self-help'),
(74, 'Kinh doanh'),
(75, 'Thriller'),
(75, 'Tiểu thuyết'),
(76, 'Văn học'),
(76, 'Tiểu thuyết'),
(77, 'Văn phòng phẩm'),
(78, 'Văn phòng phẩm'),
(79, 'Thiết bị học tập'),
(80, 'Dụng cụ học tập'),
(81, 'Cặp sách'),
(82, 'Dụng cụ mỹ thuật'),
(83, 'Trang trí'),
(83, 'Quà tặng'),
(84, 'Phụ kiện bàn làm việc'),
(84, 'Quà tặng'),
(85, 'Dụng cụ văn phòng'),
(86, 'Thiết bị học tập');

INSERT INTO product (product_id, name, description, price, stock_quantity, tax_id_number) VALUES
-- BOOKS (87-96)
(87, 'Ông Già và Biển Cả', 'Kiệt tác của Ernest Hemingway về cuộc chiến giữa ngư dân già Santiago và con cá kiếm khổng lồ.', 95000, 90, '0301234567'),
(88, 'Anna Karenina', 'Tiểu thuyết vĩ đại của Leo Tolstoy về tình yêu, hôn nhân và xã hội Nga thế kỷ 19.', 285000, 65, '0312345678'),
(89, 'Kiêu Hãnh và Định Kiến', 'Tiểu thuyết lãng mạn kinh điển của Jane Austen về Elizabeth Bennet và Mr. Darcy.', 145000, 110, '0323456789'),
(90, 'Hóa Thân', 'Truyện ngắn siêu thực của Franz Kafka về Gregor Samsa biến thành côn trùng khổng lồ.', 75000, 85, '0334567890'),
(91, 'Người Xa Lạ', 'Tiểu thuyết triết học của Albert Camus về sự vô nghĩa và phi lý của cuộc đời.', 85000, 95, '0345678901'),
(92, 'Thứ Ba Cuối Cùng', 'Mitch Albom viết về những bài học cuộc sống từ người thầy sắp qua đời Morrie Schwartz.', 115000, 140, '0301234567'),
(93, 'Nhà Lãnh Đạo Không Chức Danh', 'Robin Sharma chia sẻ triết lý lãnh đạo từ bên trong, không cần chức vụ để tạo ảnh hưởng.', 135000, 120, '0312345678'),
(94, 'Vụ Án Mạng Trên Chuyến Tàu Tốc Hành Phương Đông', 'Tiểu thuyết trinh thám kinh điển của Agatha Christie với thám tử Hercule Poirot.', 125000, 100, '0323456789'),
(95, 'Thiên Thần và Ác Quỷ', 'Tiểu thuyết thriller của Dan Brown về Illuminati và Vatican. Phần tiền truyện của Mật Mã Da Vinci.', 185000, 85, '0334567890'),
(96, 'Hà Nội Ba Mươi Sáu Phố Phường', 'Tập tản văn đẹp của Thạch Lam về Hà Nội xưa, những góc phố và con người.', 95000, 75, '0345678901'),
-- NON-BOOKS (97-106)
(97, 'Kính Lúp Đọc Sách 3X', 'Kính lúp cầm tay với đèn LED, độ phóng đại 3X. Phù hợp cho người lớn tuổi đọc sách.', 125000, 80, '0323456789'),
(98, 'Hộp Đựng Name Card Gỗ', 'Hộp đựng danh thiếp gỗ sồi tự nhiên, thiết kế sang trọng cho doanh nhân.', 185000, 60, '0334567890'),
(99, 'Bút Bi Cao Cấp Montblanc Style', 'Bút bi kim loại mạ chrome, ngòi viết êm. Thiết kế thanh lịch cho doanh nhân.', 450000, 40, '0345678901'),
(100, 'Giấy Note Dán 3M Post-it 5 Màu', 'Bộ giấy note dán 3M chính hãng, 5 màu pastel, 500 tờ. Dính chắc, không để lại keo.', 85000, 250, '0312345678'),
(101, 'Bàn Phím Cơ Akko 3068B', 'Bàn phím cơ không dây Bluetooth, switch Gateron, 68 phím compact. Hot-swap.', 1290000, 35, '0345678901'),
(102, 'Gối Đọc Sách Ergonomic', 'Gối đọc sách đa năng, chất liệu memory foam, hỗ trợ tư thế đọc thoải mái.', 295000, 55, '0334567890'),
(103, 'Đồng Hồ Cát Trang Trí 15 Phút', 'Đồng hồ cát thủy tinh, cát vàng, thời gian 15 phút. Trang trí bàn làm việc.', 145000, 90, '0323456789'),
(104, 'Bộ Sticker Trang Trí Sách 200 Cái', 'Bộ sticker vinyl chủ đề văn học, sách và cafe. Chống nước, dán được nhiều bề mặt.', 55000, 200, '0312345678'),
(105, 'Khay Đựng Bút Đa Năng Xoay 360°', 'Khay đựng bút để bàn xoay 360 độ, 6 ngăn, chất liệu nhựa ABS cao cấp.', 165000, 100, '0334567890'),
(106, 'Túi Chống Sốc Laptop 14 inch', 'Túi chống sốc laptop 14 inch, lớp đệm dày, chống thấm nước. Phù hợp mang theo sách.', 245000, 70, '0345678901');

INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id) VALUES
(87, '9786049999051', '2024-01-18', 'Lần 2', 1),
(88, '9786049999052', '2023-10-25', 'Lần 1', 3),
(89, '9786049999053', '2024-02-14', 'Lần 2', 4),
(90, '9786049999054', '2024-03-08', 'Lần 1', 2),
(91, '9786049999055', '2024-04-22', 'Lần 1', 5),
(92, '9786049999056', '2024-05-15', 'Lần 3', 1),
(93, '9786049999057', '2024-06-20', 'Lần 2', 3),
(94, '9786049999058', '2023-11-30', 'Lần 1', 2),
(95, '9786049999059', '2024-07-10', 'Lần 1', 4),
(96, '9786049999060', '2024-08-05', 'Lần 2', 1);

INSERT INTO hardcopy (product_id, print_edition, size, binding_type) VALUES
(87, 'Bìa mềm', '13x19cm', 'Gáy keo'),
(88, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(89, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(90, 'Bìa mềm', '13x19cm', 'Gáy keo'),
(91, 'Bìa mềm', '13x19cm', 'Gáy keo'),
(92, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(93, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(94, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(95, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(96, 'Bìa mềm', '13x19cm', 'Gáy keo');

INSERT INTO softcopy (product_id, file_format, license_key) VALUES
(87, 'EPUB', 'Personal License'),
(92, 'PDF', 'Multi-Device License'),
(93, 'EPUB', 'Single Device License');

INSERT INTO non_book (product_id, item_type, material, brand) VALUES
(97, 'Dụng cụ đọc sách', 'Nhựa và kính', 'Vision Plus'),
(98, 'Phụ kiện văn phòng', 'Gỗ sồi', 'Wood Craft'),
(99, 'Bút viết', 'Kim loại mạ chrome', 'Premium Pen'),
(100, 'Giấy note', 'Giấy cao cấp', '3M'),
(101, 'Thiết bị điện tử', 'Nhựa ABS + PCB', 'Akko'),
(102, 'Gối đọc sách', 'Memory foam', 'ComfortRead'),
(103, 'Trang trí', 'Thủy tinh và cát', 'Decor Home'),
(104, 'Sticker', 'Vinyl chống nước', 'Art Sticker'),
(105, 'Dụng cụ để bàn', 'Nhựa ABS', 'Office Pro'),
(106, 'Túi laptop', 'Vải Oxford chống thấm', 'TechBag');

INSERT INTO book_author (product_id, author_id) VALUES
(87, 48),  -- Ernest Hemingway
(88, 49),  -- Leo Tolstoy
(89, 50),  -- Jane Austen
(90, 47),  -- Franz Kafka
(91, 46),  -- Albert Camus
(92, 57),  -- Mitch Albom
(93, 58),  -- Robin Sharma
(94, 54),  -- Agatha Christie
(95, 55),  -- Dan Brown
(96, 38);  -- Thạch Lam

INSERT INTO product_category (product_id, category) VALUES
(87, 'Văn học'),
(87, 'Kinh điển'),
(88, 'Văn học'),
(88, 'Kinh điển'),
(89, 'Văn học'),
(89, 'Tiểu thuyết'),
(90, 'Văn học'),
(90, 'Siêu thực'),
(91, 'Văn học'),
(91, 'Triết học'),
(92, 'Self-help'),
(92, 'Văn học'),
(93, 'Self-help'),
(93, 'Lãnh đạo'),
(94, 'Trinh thám'),
(94, 'Kinh điển'),
(95, 'Thriller'),
(95, 'Tiểu thuyết'),
(96, 'Văn học Việt Nam'),
(96, 'Tản văn'),
(97, 'Phụ kiện đọc sách'),
(98, 'Phụ kiện văn phòng'),
(98, 'Quà tặng'),
(99, 'Văn phòng phẩm'),
(99, 'Quà tặng'),
(100, 'Văn phòng phẩm'),
(101, 'Thiết bị điện tử'),
(102, 'Phụ kiện đọc sách'),
(103, 'Trang trí'),
(104, 'Phụ kiện lifestyle'),
(105, 'Dụng cụ văn phòng'),
(106, 'Phụ kiện công nghệ');

INSERT INTO product (product_id, name, description, price, stock_quantity, tax_id_number) VALUES
-- BOOKS (107-116)
(107, 'Chiến Tranh và Hòa Bình', 'Đại tác phẩm của Leo Tolstoy về xã hội Nga trong thời kỳ Napoleon xâm lược. Bản dịch đầy đủ.', 395000, 55, '0301234567'),
(108, 'Anh Em Nhà Karamazov', 'Tiểu thuyết triết học cuối cùng của Dostoevsky về đức tin, lý trí và bản chất con người.', 285000, 60, '0312345678'),
(109, 'Tom Sawyer', 'Tiểu thuyết phiêu lưu của Mark Twain về cậu bé Tom và cuộc sống bên bờ sông Mississippi.', 95000, 120, '0323456789'),
(110, 'Nhà Thờ Đức Bà Paris', 'Tiểu thuyết lãng mạn của Victor Hugo về Quasimodo và Esmeralda trong Paris thời Trung cổ.', 195000, 75, '0334567890'),
(111, 'Dịch Hạch', 'Tiểu thuyết của Albert Camus về đại dịch ở thành phố Oran, Algeria. Tác phẩm triết học hiện sinh.', 125000, 85, '0345678901'),
(112, 'Ngàn Mặt Trời Rực Rỡ', 'Tiểu thuyết của Khaled Hosseini về số phận hai người phụ nữ Afghanistan qua ba thập kỷ.', 155000, 95, '0301234567'),
(113, '21 Bài Học Cho Thế Kỷ 21', 'Yuval Noah Harari phân tích những thách thức và cơ hội của nhân loại trong thế kỷ 21.', 225000, 100, '0312345678'),
(114, 'Harry Potter và Tên Tù Nhân Ngục Azkaban', 'Tập 3 series Harry Potter. Sirius Black trốn khỏi ngục Azkaban và truy tìm Harry.', 205000, 150, '0323456789'),
(115, 'Năm Người Bạn Gặp Trên Thiên Đường', 'Mitch Albom viết về cuộc gặp gỡ của Eddie với 5 người sau khi qua đời. Câu chuyện về ý nghĩa cuộc sống.', 105000, 110, '0334567890'),
(116, 'Gió Đầu Mùa', 'Tập truyện ngắn của Thạch Lam với văn phong nhẹ nhàng, tinh tế về cuộc sống thường nhật.', 85000, 80, '0345678901'),
-- NON-BOOKS (117-126)
(117, 'Móc Khóa Hình Sách Mini', 'Móc khóa kim loại hình cuốn sách có thể mở ra, khắc tên theo yêu cầu. Quà tặng độc đáo.', 65000, 150, '0323456789'),
(118, 'Hộp Quà Tặng Combo Văn Phòng', 'Bộ combo: bút bi, sổ tay A6, bookmark kim loại. Hộp quà sang trọng.', 285000, 45, '0334567890'),
(119, 'Thảm Lót Chuột XXL Gaming', 'Thảm lót chuột 80x30cm, bề mặt vải mịn, đế cao su chống trượt. In hình bản đồ thế giới.', 145000, 100, '0345678901'),
(120, 'Bộ Ghim Giấy Màu 500 Cái', 'Ghim giấy kim loại phủ màu, 5 màu pastel, hộp nhựa trong tiện lợi.', 35000, 300, '0312345678'),
(121, 'Đế Điện Thoại Gỗ Đa Năng', 'Đế điện thoại gỗ óc chó kết hợp khay đựng bút và giá đỡ tablet. Thiết kế 3 trong 1.', 275000, 60, '0334567890'),
(122, 'Bộ Mực In Epson 4 Màu', 'Bộ mực in phun Epson chính hãng CMYK, 70ml mỗi màu. Tương thích L series.', 320000, 80, '0345678901'),
(123, 'Kệ Sách Mini Để Bàn 3 Tầng', 'Kệ sách gỗ ép 3 tầng, kích thước 35x20x40cm. Lắp ráp dễ dàng, tiết kiệm không gian.', 195000, 70, '0323456789'),
(124, 'Bộ Bút Lông Bảng Stabilo 4 Màu', 'Bút lông bảng Stabilo Plan, mực không phai, dễ xóa. Bộ 4 màu cơ bản.', 95000, 150, '0312345678'),
(125, 'Tai Nghe Bluetooth Sony WH-1000XM4', 'Tai nghe chống ồn cao cấp, pin 30 giờ, kết nối đa điểm. Lý tưởng cho đọc sách và làm việc.', 5990000, 25, '0345678901'),
(126, 'Bình Xịt Khử Mùi Sách', 'Bình xịt khử mùi chuyên dụng cho sách cũ, công thức không gây hại giấy. 200ml.', 85000, 120, '0334567890');

INSERT INTO book (product_id, isbn, publication_date, edition, publisher_id) VALUES
(107, '9786049999061', '2023-09-15', 'Lần 1', 1),
(108, '9786049999062', '2024-01-28', 'Lần 1', 3),
(109, '9786049999063', '2024-02-20', 'Lần 2', 2),
(110, '9786049999064', '2023-11-18', 'Lần 1', 4),
(111, '9786049999065', '2024-03-25', 'Lần 1', 5),
(112, '9786049999066', '2024-04-30', 'Lần 2', 1),
(113, '9786049999067', '2024-05-20', 'Lần 1', 3),
(114, '9786049999068', '2024-06-15', 'Lần 2', 2),
(115, '9786049999069', '2024-07-22', 'Lần 3', 4),
(116, '9786049999070', '2024-08-10', 'Lần 2', 1);

INSERT INTO hardcopy (product_id, print_edition, size, binding_type) VALUES
(107, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(108, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(109, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(110, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(111, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(112, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(113, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
(114, 'Bìa cứng', '19x27cm', 'Gáy chỉ'),
(115, 'Bìa mềm', '14x20cm', 'Gáy keo'),
(116, 'Bìa mềm', '13x19cm', 'Gáy keo');

INSERT INTO softcopy (product_id, file_format, license_key) VALUES
(111, 'EPUB', 'Personal License'),
(113, 'PDF', 'Multi-Device License'),
(114, 'PDF', 'Personal Use License');

INSERT INTO non_book (product_id, item_type, material, brand) VALUES
(117, 'Móc khóa', 'Kim loại mạ bạc', 'Book Charm'),
(118, 'Bộ quà tặng', 'Đa chất liệu', 'Gift Box'),
(119, 'Thảm lót chuột', 'Vải và cao su', 'GameZone'),
(120, 'Ghim giấy', 'Kim loại phủ màu', 'Color Pin'),
(121, 'Đế điện thoại', 'Gỗ óc chó', 'Wood Stand'),
(122, 'Mực in', 'Mực nước', 'Epson'),
(123, 'Kệ sách', 'Gỗ ép MDF', 'Home Decor'),
(124, 'Bút lông bảng', 'Nhựa và mực', 'Stabilo'),
(125, 'Tai nghe', 'Nhựa và kim loại', 'Sony'),
(126, 'Dung dịch bảo quản', 'Hóa chất an toàn', 'Book Care');

INSERT INTO book_author (product_id, author_id) VALUES
(107, 49),  -- Leo Tolstoy
(108, 44),  -- Dostoevsky
(109, 51),  -- Mark Twain
(110, 43),  -- Victor Hugo
(111, 46),  -- Albert Camus
(112, 56),  -- Khaled Hosseini
(113, 39),  -- Yuval Noah Harari
(114, 52),  -- J.K. Rowling
(115, 57),  -- Mitch Albom
(116, 38);  -- Thạch Lam

INSERT INTO product_category (product_id, category) VALUES
(107, 'Văn học'),
(107, 'Kinh điển'),
(108, 'Văn học'),
(108, 'Triết học'),
(109, 'Văn học'),
(109, 'Thiếu nhi'),
(110, 'Văn học'),
(110, 'Kinh điển'),
(111, 'Văn học'),
(111, 'Triết học'),
(112, 'Văn học'),
(112, 'Tiểu thuyết'),
(113, 'Lịch sử'),
(113, 'Tương lai học'),
(114, 'Fantasy'),
(114, 'Thiếu nhi'),
(115, 'Self-help'),
(115, 'Văn học'),
(116, 'Văn học Việt Nam'),
(116, 'Truyện ngắn'),
(117, 'Quà tặng'),
(117, 'Phụ kiện'),
(118, 'Quà tặng'),
(118, 'Văn phòng phẩm'),
(119, 'Phụ kiện công nghệ'),
(120, 'Văn phòng phẩm'),
(121, 'Phụ kiện bàn làm việc'),
(122, 'Văn phòng phẩm'),
(123, 'Nội thất'),
(123, 'Phụ kiện sách'),
(124, 'Văn phòng phẩm'),
(125, 'Thiết bị điện tử'),
(126, 'Bảo quản sách');

INSERT INTO customer_order (order_id, customer_id, staff_id, voucher_id, order_status, order_date) VALUES
-- July 2024
(8, 2, 'STF002', NULL, 'Completed', '2024-07-10'),
(9, 4, 'STF003', NULL, 'Completed', '2024-07-22'),
-- August 2024
(10, 1, 'STF004', 2, 'Completed', '2024-08-05'),
(11, 5, 'STF002', NULL, 'Completed', '2024-08-18'),
(12, 3, 'STF006', NULL, 'Completed', '2024-08-28'),
-- September 2024
(13, 6, 'STF003', 1, 'Completed', '2024-09-08'),
(14, 2, 'STF005', NULL, 'Completed', '2024-09-20'),
-- October 2024
(15, 4, 'STF004', 3, 'Completed', '2024-10-05'),
(16, 1, 'STF002', NULL, 'Completed', '2024-10-15'),
(17, 5, 'STF003', 4, 'Completed', '2024-10-28'),
-- December 2024 (more completed)
(18, 3, 'STF005', NULL, 'Completed', '2024-12-03'),
(19, 2, 'STF004', 2, 'Completed', '2024-12-04'),
(20, 6, 'STF006', NULL, 'Completed', '2024-12-04'),
(21, 4, 'STF002', 1, 'Completed', '2024-12-04');

INSERT INTO order_product (order_id, product_id, quantity) VALUES
-- Order 8 (July)
(8, 12, 1),
(8, 15, 2),
(8, 62, 1),
-- Order 9 (July)
(9, 20, 1),
(9, 25, 1),
-- Order 10 (August)
(10, 30, 2),
(10, 35, 1),
(10, 70, 3),
-- Order 11 (August)
(11, 40, 1),
(11, 45, 2),
-- Order 12 (August)
(12, 50, 1),
(12, 55, 1),
(12, 75, 2),
-- Order 13 (September)
(13, 18, 2),
(13, 22, 1),
(13, 80, 1),
-- Order 14 (September)
(14, 28, 1),
(14, 33, 2),
-- Order 15 (October)
(15, 38, 1),
(15, 42, 1),
(15, 85, 2),
-- Order 16 (October)
(16, 48, 2),
(16, 52, 1),
-- Order 17 (October)
(17, 56, 1),
(17, 58, 1),
(17, 90, 1),
-- Order 18 (December)
(18, 14, 1),
(18, 19, 2),
(18, 95, 1),
-- Order 19 (December)
(19, 24, 1),
(19, 29, 1),
(19, 100, 2),
-- Order 20 (December)
(20, 34, 2),
(20, 39, 1),
-- Order 21 (December)
(21, 44, 1),
(21, 49, 1),
(21, 105, 3);

INSERT INTO shipping_record (shipping_id, order_id, company_name, address, method, status, start_delivery_date, arrival_date) VALUES
-- July 2024
(7, 8, 'Viettel Post', '17 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-07-11', '2024-07-14'),
(8, 9, 'Giao Hàng Nhanh', '9 Phạm Văn Đồng, Cầu Giấy, Hà Nội', 'Express', 'Delivered', '2024-07-23', '2024-07-24'),
-- August 2024
(9, 10, 'J&T Express', '28 Nguyễn Hữu Cảnh, Phường 22, Bình Thạnh, TP. Hồ Chí Minh', 'Express', 'Delivered', '2024-08-06', '2024-08-07'),
(10, 11, 'Shopee Express', '245 Lý Thường Kiệt, Tân Bình, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-08-19', '2024-08-22'),
(11, 12, 'Viettel Post', '56 Trần Phú, Hải Châu, Đà Nẵng', 'Express', 'Delivered', '2024-08-29', '2024-08-30'),
-- September 2024
(12, 13, 'Giao Hàng Nhanh', '102 Võ Văn Tần, Phường 6, Quận 3, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-09-09', '2024-09-12'),
(13, 14, 'J&T Express', '17 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 'Express', 'Delivered', '2024-09-21', '2024-09-22'),
-- October 2024
(14, 15, 'Shopee Express', '9 Phạm Văn Đồng, Cầu Giấy, Hà Nội', 'Express', 'Delivered', '2024-10-06', '2024-10-07'),
(15, 16, 'Viettel Post', '28 Nguyễn Hữu Cảnh, Phường 22, Bình Thạnh, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-10-16', '2024-10-19'),
(16, 17, 'Giao Hàng Nhanh', '245 Lý Thường Kiệt, Tân Bình, TP. Hồ Chí Minh', 'Express', 'Delivered', '2024-10-29', '2024-10-30'),
-- December 2024
(17, 18, 'J&T Express', '56 Trần Phú, Hải Châu, Đà Nẵng', 'Express', 'Delivered', '2024-12-03', '2024-12-04'),
(18, 19, 'Viettel Post', '17 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-12-04', '2024-12-04'),
(19, 20, 'Giao Hàng Nhanh', '102 Võ Văn Tần, Phường 6, Quận 3, TP. Hồ Chí Minh', 'Express', 'Delivered', '2024-12-04', '2024-12-04'),
(20, 21, 'Shopee Express', '9 Phạm Văn Đồng, Cầu Giấy, Hà Nội', 'Express', 'Delivered', '2024-12-04', '2024-12-04');

INSERT INTO payment (payment_id, order_id, status, transaction_reference, total_amount) VALUES
-- July 2024
(8, 8, 'Completed', 'PAY20240710001', 524500),
(9, 9, 'Completed', 'PAY20240722001', 385000),
-- August 2024
(10, 10, 'Completed', 'PAY20240805001', 892000),
(11, 11, 'Completed', 'PAY20240818001', 675500),
(12, 12, 'Completed', 'PAY20240828001', 548750),
-- September 2024
(13, 13, 'Completed', 'PAY20240908001', 725000),
(14, 14, 'Completed', 'PAY20240920001', 468500),
-- October 2024
(15, 15, 'Completed', 'PAY20241005001', 612000),
(16, 16, 'Completed', 'PAY20241015001', 485000),
(17, 17, 'Completed', 'PAY20241028001', 758500),
-- December 2024
(18, 18, 'Completed', 'PAY20241203001', 562000),
(19, 19, 'Completed', 'PAY20241204001', 695500),
(20, 20, 'Completed', 'PAY20241204002', 425000),
(21, 21, 'Completed', 'PAY20241204003', 875000);

INSERT INTO online_payment (payment_id, provider, timestamp) VALUES
(8, 'Momo', '2024-07-10 14:30:00'),
(10, 'VNPay', '2024-08-05 11:15:00'),
(11, 'ZaloPay', '2024-08-18 16:20:00'),
(14, 'Momo', '2024-09-20 09:45:00'),
(16, 'VNPay', '2024-10-15 13:00:00'),
(18, 'ZaloPay', '2024-12-03 10:30:00'),
(20, 'Momo', '2024-12-04 11:45:00');

INSERT INTO in_person_payment (payment_id, invoice_id, physical_address) VALUES
(9, 'INV20240722001', 'BookStream Store - 9 Phạm Văn Đồng, Cầu Giấy, Hà Nội'),
(12, 'INV20240828001', 'BookStream Store - 56 Trần Phú, Hải Châu, Đà Nẵng'),
(13, 'INV20240908001', 'BookStream Store - 102 Võ Văn Tần, Quận 3, TP. Hồ Chí Minh'),
(15, 'INV20241005001', 'BookStream Store - 9 Phạm Văn Đồng, Cầu Giấy, Hà Nội'),
(17, 'INV20241028001', 'BookStream Store - 245 Lý Thường Kiệt, Tân Bình'),
(19, 'INV20241204001', 'BookStream Store - 17 Lê Duẩn, Quận 1, TP. Hồ Chí Minh'),
(21, 'INV20241204003', 'BookStream Store - 9 Phạm Văn Đồng, Cầu Giấy, Hà Nội');
