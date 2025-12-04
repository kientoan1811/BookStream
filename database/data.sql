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
(7, 6, 'STF005', NULL, 'Completed', '2024-11-28');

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
                                                               (7, 10, 1);


-- ============================================================
-- SHIPPING RECORDS
-- ============================================================
INSERT INTO shipping_record (shipping_id, order_id, company_name, address, method, status, start_delivery_date, arrival_date) VALUES
(1, 1, 'Giao Hàng Nhanh', '28 Nguyễn Hữu Cảnh, Phường 22, Bình Thạnh, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-11-16', '2024-11-18'),
(2, 2, 'Viettel Post', '56 Trần Phú, Hải Châu, Đà Nẵng', 'Express', 'Delivered', '2024-11-19', '2024-11-20'),
(3, 3, 'J&T Express', '17 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-11-21', '2024-11-23'),
(4, 4, 'Giao Hàng Nhanh', '245 Lý Thường Kiệt, Tân Bình, TP. Hồ Chí Minh', 'Express', 'Shipped', '2024-12-02', NULL),
(5, 6, 'Shopee Express', '102 Võ Văn Tần, Phường 6, Quận 3, TP. Hồ Chí Minh', 'Express', 'Delivered', '2024-11-26', '2024-11-27'),
(6, 7, 'Giao Hàng Nhanh', '102 Võ Văn Tần, Phường 6, Quận 3, TP. Hồ Chí Minh', 'Standard', 'Delivered', '2024-11-29', '2024-12-01');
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
(7, 7, 'Completed', 'PAY20241128001', 735000);

INSERT INTO online_payment (payment_id, provider, timestamp) VALUES
(1, 'Momo', '2024-11-15 09:20:00'),
(2, 'VNPay', '2024-11-18 10:45:00'),
(5, 'ZaloPay', '2024-12-02 14:05:00');

INSERT INTO in_person_payment (payment_id, invoice_id, physical_address) VALUES
(3, 'INV20241120001', 'BookStream Store - 17 Lê Duẩn, Quận 1, TP. Hồ Chí Minh'),
(4, 'INV20241201001', 'BookStream Store - 245 Lý Thường Kiệt, Tân Bình'),
(6, 'INV20241125001', 'BookStream Store - 5 Lê Lợi, Quận 1, TP. Hồ Chí Minh');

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

-- ============================================================
-- MORE AUTHORS (Realistic Vietnamese and international authors)
-- ============================================================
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
(30, 'Đỗ Hoài Lam', 'Họa sĩ tranh phong cảnh, nổi tiếng với bộ tranh ký ức Đà Lạt xưa.', 'Artbook');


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

