USE bookstore;

INSERT INTO manufacturer (tax_id_number, address, website, phone_no) VALUES
                                                                         ('MFRVN01', '123 Đường Nguyễn Huệ, Quận 1, Hồ Chí Minh', 'https://saigonprint.vn', '+84-28-3821-0001'),
                                                                         ('MFRVN02', '45 Nguyễn Văn Trỗi, Phú Nhuận, Hồ Chí Minh', 'https://vietquangmedia.vn', '+84-28-3999-1122'),
                                                                            ('MFRVN03', '89 Trần Hưng Đạo, Quận 5, Hồ Chí Minh', 'https://sakurastationery.vn', '+84-28-3855-7788'),
                                                                         ('MFRVN04', '12 Nguyễn Thị Minh Khai, Quận 3, Hồ Chí Minh', 'https://saigonkraft.vn', '+84-28-3832-6677'),
                                                                         ('MFRVN05', '5 Lê Lợi, Quận 1, Hồ Chí Minh', 'https://moclamaudio.vn', '+84-28-7300-8899');

INSERT INTO publisher (name, website, address, specialization) VALUES
                                                                   ('NXB Trẻ', 'https://nxbtre.com.vn', '161B Lý Chính Thắng, Quận 3, Hồ Chí Minh', 'Sách thiếu nhi và văn học'),
                                                                   ('NXB Kim Đồng', 'https://nxbkimdong.com.vn', '55 Quang Trung, Quận Hoàn Kiếm, Hà Nội', 'Truyện tranh và thiếu nhi'),
                                                                   ('NXB Tổng Hợp TPHCM', 'https://nxbhcm.com.vn', '62 Nguyễn Thị Minh Khai, Quận 3, Hồ Chí Minh', 'Sách kỹ năng và giải trí'),
                                                                   ('NXB Phụ Nữ Việt Nam', 'https://nxbphunu.com.vn', '39 Hàng Chuối, Hai Bà Trưng, Hà Nội', 'Sách ẩm thực và gia đình'),
                                                                   ('NXB Lao Động', 'https://nxblaodong.vn', '175 Giảng Võ, Đống Đa, Hà Nội', 'Sách kỹ thuật và lao động');

INSERT INTO product (product_id, stock_quantity, name, price, description, tax_id_number) VALUES
                                                                                              (1, 120, 'Tôi Thấy Hoa Vàng Trên Cỏ Xanh', 95000.00, 'Tiểu thuyết nổi tiếng của Nguyễn Nhật Ánh', 'MFRVN01'),
                                                                                              (2, 80, 'Đắc Nhân Tâm', 125000.00, 'Sách kỹ năng sống bán chạy', 'MFRVN02'),
                                                                                              (3, 90, 'Mắt Biếc', 110000.00, 'Tiểu thuyết lãng mạn đất Huế', 'MFRVN01'),
                                                                                              (4, 60, 'Lập Trình Python Cơ Bản', 185000.00, 'Giới thiệu lập trình Python cho người mới', 'MFRVN02'),
                                                                                              (5, 70, 'Ẩm Thực Miền Tây', 150000.00, 'Bộ sưu tập món ngon miền Tây Nam Bộ', 'MFRVN04'),
                                                                                              (6, 50, 'Lịch Sử Việt Nam Hiện Đại', 210000.00, 'Tổng quan lịch sử Việt Nam từ 1945', 'MFRVN02'),
                                                                                              (7, 200, 'Bút Mây Tre Xanh', 35000.00, 'Bút mây thân tre thân thiện môi trường', 'MFRVN03'),
                                                                                              (8, 150, 'Sổ Tay Da Thủ Công', 89000.00, 'Sổ tay da thật màu nâu khổ A5', 'MFRVN04'),
                                                                                              (9, 180, 'Bộ Gôm Chữ Thư Pháp', 129000.00, 'Bộ gôm chữ thư pháp 12 màu', 'MFRVN03'),
                                                                                              (10, 95, 'Gối Tựa Lưng Thổ Cẩm', 215000.00, 'Gối trang trí họa tiết Thái đẹp', 'MFRVN04'),
                                                                                              (11, 40, 'Loa Bluetooth Sài Gòn Beat', 690000.00, 'Loa bluetooth công suất 20W', 'MFRVN05');

INSERT INTO book (product_id, isbn, publication_date, edition, publisher_name) VALUES
                                                                                   (1, '9786042081001', '2019-05-20', 'Lần 7', 'NXB Trẻ'),
                                                                                   (2, '9786045884567', '2021-01-10', 'Lần 5', 'NXB Tổng Hợp TPHCM'),
                                                                                   (3, '9786042082008', '2020-08-01', 'Lần 4', 'NXB Trẻ'),
                                                                                   (4, '9786049923451', '2022-11-15', 'Lần 2', 'NXB Lao Động'),
                                                                                   (5, '9786045653322', '2021-06-05', 'Lần 3', 'NXB Phụ Nữ Việt Nam'),
                                                                                   (6, '9786041150025', '2018-09-12', 'Lần 6', 'NXB Tổng Hợp TPHCM');

INSERT INTO hardcopy (product_id, print_edition, size, binding_type) VALUES
                                                                         (1, 'Bìa mềm', '14x20cm', 'Gáy keo'),
                                                                         (2, 'Bìa cứng', '16x24cm', 'Gáy chỉ'),
                                                                         (3, 'Bìa mềm', '14x20cm', 'Gáy keo');

INSERT INTO softcopy (product_id, license, file_format) VALUES
                                                            (4, 'Single user PDF', 'PDF'),
                                                            (5, 'Multi device ePub', 'EPUB'),
                                                            (6, 'Institutional DRM', 'PDF');

INSERT INTO non_book (product_id, item_type, material, brand) VALUES
                                                                  (7, 'Văn phòng phẩm', 'Tre', 'Xanh Việt'),
                                                                  (8, 'Văn phòng phẩm', 'Da', 'Thủ Công'),
                                                                  (9, 'Văn phòng phẩm', 'Nhựa', 'Nghệ Việt'),
                                                                  (10, 'Trang trí', 'Thổ cẩm', 'Hoa Ban'),
                                                                  (11, 'Điện tử', 'Nhựa', 'Sài Gòn Beat');

INSERT INTO authors (author_id, biography, genres) VALUES
                                                       (1, 'Nhà văn nổi tiếng với tác phẩm cho thiếu nhi', 'Tiểu thuyết'),
                                                       (2, 'Nhà diễn thuyết Mỹ, tác giả sách kỹ năng', 'Kỹ năng sống'),
                                                       (3, 'Giảng viên công nghệ thông tin tại Hà Nội', 'Công nghệ'),
                                                       (4, 'Đầu bếp và blogger ẩm thực ở Cần Thơ', 'Ẩm thực'),
                                                       (5, 'Nhà sử học tại Huế', 'Lịch sử');

INSERT INTO author_book (author_id, product_id) VALUES
                                                    (1, 1),
                                                    (1, 3),
                                                    (2, 2),
                                                    (3, 4),
                                                    (4, 5),
                                                    (5, 6);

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

INSERT INTO customer (customer_id, address, birthdate, username, password, loyalty_points) VALUES
                                                                                               (1, '28 Nguyễn Hữu Cảnh, Bình Thạnh, Hồ Chí Minh', '1994-03-15', 'lananh94', 'matkhau1!', 120),
                                                                                               (2, '17 Lê Duẩn, Quận 1, Hồ Chí Minh', '1988-07-22', 'minhquan88', 'mkquan88', 80),
                                                                                               (3, '56 Trần Phú, Hải Châu, Đà Nẵng', '1996-12-05', 'thuha96', 'passha96', 95),
                                                                                               (4, '9 Phạm Văn Đồng, Cầu Giấy, Hà Nội', '1990-04-18', 'namphong90', 'phong90@', 60),
                                                                                               (5, '245 Lý Thường Kiệt, Tân Bình, Hồ Chí Minh', '1995-09-09', 'kimanh95', 'kimanh95', 110),
                                                                                               (6, '102 Võ Văn Tần, Quận 3, Hồ Chí Minh', '1985-02-28', 'hanhnguyen85', 'hanh@85', 150);

INSERT INTO customer_phone (customer_id, phone_number) VALUES
                                                           (1, '+84-912-123-456'),
                                                           (1, '+84-355-234-567'),
                                                           (2, '+84-938-888-222'),
                                                           (3, '+84-933-456-789'),
                                                           (4, '+84-902-111-335'),
                                                           (5, '+84-907-555-900'),
                                                           (6, '+84-913-774-556');

INSERT INTO voucher (voucher_id, expiration_date, discount_percentage, date_issued) VALUES
                                                                                        (1, '2024-12-31', 15.00, '2024-01-01'),
                                                                                        (2, '2024-08-31', 10.00, '2024-04-01'),
                                                                                        (3, '2025-03-31', 20.00, '2024-05-15'),
                                                                                        (4, '2024-11-30', 5.00, '2024-02-10');

INSERT INTO voucher_use (voucher_id, customer_id) VALUES
                                                      (1, 1),
                                                      (1, 3),
                                                      (2, 2),
                                                      (3, 5),
                                                      (4, 6);

INSERT INTO staff (staff_id, username, email, password, name, role) VALUES
                                                                        (1, 'adminlinh', 'linh.tran@nhasach.vn', 'linhpass1', 'Trần Thị Linh', 'Manager'),
                                                                        (2, 'quocbao', 'bao.nguyen@nhasach.vn', 'bao2024', 'Nguyễn Quốc Bảo', 'Sales'),
                                                                        (3, 'thutrang', 'trang.le@nhasach.vn', 'trangpass', 'Lê Thu Trang', 'Support'),
                                                                        (4, 'hoangson', 'son.hoang@nhasach.vn', 'sonpwd', 'Hoàng Trọng Sơn', 'Warehouse'),
                                                                        (5, 'ngocanh', 'anh.ngoc@nhasach.vn', 'anhsecure', 'Phạm Ngọc Anh', 'Logistics');

INSERT INTO supervises (supervisee_id, supervisor_id) VALUES
                                                          (2, 1),
                                                          (3, 1),
                                                          (5, 4);

INSERT INTO customer_order (order_id, customer_id, order_status, order_date, staff_id) VALUES
                                                                                           (1, 1, 'Processing', '2024-02-12', 2),
                                                                                           (2, 3, 'Shipped', '2024-02-10', 2),
                                                                                           (3, 2, 'Delivered', '2024-01-28', 1),
                                                                                           (4, 5, 'Pending Payment', '2024-03-05', 3),
                                                                                           (5, 4, 'Processing', '2024-03-02', 5),
                                                                                           (6, 6, 'Delivered', '2024-02-20', 4);

INSERT INTO order_item (order_id, product_id, quantity) VALUES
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
                                                            (6, 11, 1);

INSERT INTO shipping_record (delivery_id, address, method, status, start_delivery_date, arrival_date, order_id) VALUES
                                                                                                                    (1, '28 Nguyễn Hữu Cảnh, Bình Thạnh, Hồ Chí Minh', 'Bike', 'In transit', '2024-02-13', '2024-02-14', 1),
                                                                                                                    (2, '56 Trần Phú, Hải Châu, Đà Nẵng', 'Express', 'Delivered', '2024-02-11', '2024-02-13', 2),
                                                                                                                    (3, '17 Lê Duẩn, Quận 1, Hồ Chí Minh', 'Courier', 'Delivered', '2024-01-29', '2024-02-01', 3),
                                                                                                                    (4, '102 Võ Văn Tần, Quận 3, Hồ Chí Minh', 'Express', 'Delivered', '2024-02-21', '2024-02-23', 6);

INSERT INTO payment (payment_id, status, transaction_reference, order_id) VALUES
                                                                              (1, 'Completed', 'PAY2024021201', 1),
                                                                              (2, 'Completed', 'PAY2024021001', 2),
                                                                              (3, 'Completed', 'PAY2024012801', 3),
                                                                              (4, 'Pending', 'PAY2024030501', 4),
                                                                              (5, 'Completed', 'PAY2024030201', 5),
                                                                              (6, 'Completed', 'PAY2024022001', 6);

INSERT INTO online_payment (payment_id, provider, paid_at) VALUES
                                                               (1, 'Momo', '2024-02-12 09:20:00'),
                                                               (2, 'VNPay', '2024-02-10 10:45:00'),
                                                               (5, 'ZaloPay', '2024-03-02 14:05:00');

INSERT INTO in_person_payment (payment_id, physical_address, invoice_id) VALUES
                                                                             (3, 'Cửa hàng 17 Lê Duẩn, Quận 1, Hồ Chí Minh', 'INV2024012801'),
                                                                             (4, 'Cửa hàng 245 Lý Thường Kiệt, Tân Bình, Hồ Chí Minh', 'INV2024030501'),
                                                                             (6, 'Cửa hàng 5 Lê Lợi, Quận 1, Hồ Chí Minh', 'INV2024022001');

INSERT INTO review (review_id, customer_id, product_id, rating, review_date, content) VALUES
                                                                                          (1, 1, 1, 5, '2024-02-15', 'Sách rất cảm động.'),
                                                                                          (2, 2, 2, 4, '2024-02-05', 'Bản dịch chất lượng.'),
                                                                                          (3, 3, 4, 5, '2024-02-18', 'Hướng dẫn dễ hiểu cho người mới.'),
                                                                                          (4, 5, 5, 4, '2024-03-07', 'Món ngon và dễ làm.'),
                                                                                          (5, 4, 7, 5, '2024-03-01', 'Bút viết mượt và bền.'),
                                                                                          (6, 6, 11, 3, '2024-02-25', 'Âm thanh ổn nhưng bình thường.');

USE bookstore;

-- ============================================================
--  PRODUCT (12 → 36) – 25 SÁCH MAKE-UP ĐẦY ĐỦ THỂ LOẠI
-- ============================================================
INSERT INTO product (product_id, stock_quantity, name, price, description, tax_id_number) VALUES
                                                                                              (12, 75, 'Bí Ẩn Thành Phố Sương Mù', 135000.00, 'Tiểu thuyết trinh thám hư cấu tại Đà Lạt', 'MFRVN01'),
                                                                                              (13, 120, 'Thuật Toán Cho Người Bận Rộn', 175000.00, 'Thuật toán được giải thích bằng ví dụ đời sống', 'MFRVN02'),
                                                                                              (14, 95, 'Hành Trình Khám Phá Vũ Trụ', 220000.00, 'Khoa học phổ thông về thiên văn học', 'MFRVN01'),
                                                                                              (15, 60, 'Nghệ Thuật Nấu Ăn Với Gia Vị Việt', 155000.00, 'Cẩm nang nấu ăn chuẩn vị Việt', 'MFRVN04'),
                                                                                              (16, 140, 'Tư Duy Lập Trình Hiện Đại', 199000.00, 'Best practices lập trình 2025', 'MFRVN02'),
                                                                                              (17, 80, 'Vùng Đất Rồng Thiêng', 145000.00, 'Fantasy sử thi về loài rồng cổ', 'MFRVN03'),
                                                                                              (18, 110, 'Trí Tuệ Nhân Tạo Thời Đại Mới', 260000.00, 'Tổng quan AI/ML cho thế hệ 2030', 'MFRVN02'),
                                                                                              (19, 95, 'Cẩm Nang Kỹ Năng Sinh Tồn', 89000.00, 'Kỹ năng ngoài trời và tự vệ cơ bản', 'MFRVN04'),
                                                                                              (20, 105, 'Khởi Nghiệp 4.0', 175000.00, 'Tư duy kinh doanh thời chuyển đổi số', 'MFRVN05'),
                                                                                              (21, 75, 'Tâm Lý Học Đám Đông', 135000.00, 'Giải mã hành vi tập thể', 'MFRVN01'),
                                                                                              (22, 200, 'Hành Trình Của Những Vì Sao', 210000.00, 'Khoa học vũ trụ cho thiếu nhi', 'MFRVN03'),
                                                                                              (23, 90, 'Nhà Giả Kim – Phiên bản Nghệ Thuật', 195000.00, 'Artbook minh họa lại nội dung kinh điển', 'MFRVN04'),
                                                                                              (24, 85, 'Lịch Sử Thế Giới Tối Giản', 175000.00, 'Lược sử thế giới dạng infographic', 'MFRVN02'),
                                                                                              (25, 65, 'Phong Cách Sống Tối Giản', 125000.00, 'Hướng dẫn xây dựng cuộc sống tinh gọn', 'MFRVN05'),
                                                                                              (26, 100, 'Kiến Trúc Xanh Cho Tương Lai', 245000.00, 'Cách thiết kế công trình bền vững', 'MFRVN04'),
                                                                                              (27, 130, 'Bí Quyết Giao Tiếp Chuẩn Quốc Tế', 99000.00, 'Kỹ năng giao tiếp đa văn hóa', 'MFRVN02'),
                                                                                              (28, 70, 'Manga: Chiến Binh Bầu Trời', 65000.00, 'Truyện tranh shonen hư cấu', 'MFRVN03'),
                                                                                              (29, 150, 'Light Novel: Học Viện Phép Thuật Alpha', 115000.00, 'Light novel fantasy học đường', 'MFRVN03'),
                                                                                              (30, 90, 'Giáo Trình Cơ Sở Trí Tuệ Nhân Tạo', 180000.00, 'Giáo trình dành cho sinh viên CNTT', 'MFRVN01'),
                                                                                              (31, 85, 'Machine Learning Nâng Cao', 295000.00, 'Kỹ thuật ML cho người có nền tảng', 'MFRVN02'),
                                                                                              (32, 75, 'Phân Tích Dữ Liệu Thực Chiến', 245000.00, 'Data analysis với case study thực tế', 'MFRVN05'),
                                                                                              (33, 95, 'Bách Khoa Nghề Nghiệp 50 Lĩnh Vực', 160000.00, 'Hướng nghiệp toàn diện cho học sinh', 'MFRVN04'),
                                                                                              (34, 60, 'Sổ Tay Kiến Thức Mỹ Thuật', 99000.00, 'Khái niệm hội họa, phối màu, bố cục', 'MFRVN02'),
                                                                                              (35, 70, 'Cookbook: Món Chay Sáng Tạo', 145000.00, '50 món chay theo phong cách Á – Âu', 'MFRVN04'),
                                                                                              (36, 150, 'Artbook: Ký Ức Thành Phố Cổ', 210000.00, 'Tập tranh minh họa Đà Lạt xưa', 'MFRVN03');

-- ============================================================
--  BOOK (12 → 36)
-- ============================================================
INSERT INTO book (product_id, isbn, publication_date, edition, publisher_name) VALUES
                                                                                   (12, '9786049999001', '2023-10-12', 'Lần 1', 'NXB Trẻ'),
                                                                                   (13, '9786049999002', '2022-05-20', 'Lần 2', 'NXB Tổng Hợp TPHCM'),
                                                                                   (14, '9786049999003', '2024-02-01', 'Lần 1', 'NXB Kim Đồng'),
                                                                                   (15, '9786049999004', '2023-07-18', 'Lần 3', 'NXB Phụ Nữ Việt Nam'),
                                                                                   (16, '9786049999005', '2024-04-05', 'Lần 1', 'NXB Lao Động'),
                                                                                   (17, '9786049999006', '2023-03-28', 'Lần 1', 'NXB Trẻ'),
                                                                                   (18, '9786049999007', '2024-01-10', 'Lần 1', 'NXB Tổng Hợp TPHCM'),
                                                                                   (19, '9786049999008', '2022-09-22', 'Lần 1', 'NXB Lao Động'),
                                                                                   (20, '9786049999009', '2024-03-05', 'Lần 1', 'NXB Kim Đồng'),
                                                                                   (21, '9786049999010', '2023-11-11', 'Lần 2', 'NXB Trẻ'),
                                                                                   (22, '9786049999011', '2024-01-20', 'Lần 1', 'NXB Kim Đồng'),
                                                                                   (23, '9786049999012', '2023-08-15', 'Lần 1', 'NXB Phụ Nữ Việt Nam'),
                                                                                   (24, '9786049999013', '2022-12-02', 'Lần 1', 'NXB Tổng Hợp TPHCM'),
                                                                                   (25, '9786049999014', '2023-05-10', 'Lần 1', 'NXB Lao Động'),
                                                                                   (26, '9786049999015', '2024-02-22', 'Lần 1', 'NXB Lao Động'),
                                                                                   (27, '9786049999016', '2022-11-07', 'Lần 1', 'NXB Tổng Hợp TPHCM'),
                                                                                   (28, '9786049999017', '2023-04-01', 'Lần 1', 'NXB Kim Đồng'),
                                                                                   (29, '9786049999018', '2024-03-12', 'Lần 1', 'NXB Kim Đồng'),
                                                                                   (30, '9786049999019', '2024-01-15', 'Lần 1', 'NXB Trẻ'),
                                                                                   (31, '9786049999020', '2024-02-10', 'Lần 1', 'NXB Tổng Hợp TPHCM'),
                                                                                   (32, '9786049999021', '2023-06-18', 'Lần 1', 'NXB Lao Động'),
                                                                                   (33, '9786049999022', '2023-09-05', 'Lần 1', 'NXB Phụ Nữ Việt Nam'),
                                                                                   (34, '9786049999023', '2022-10-25', 'Lần 1', 'NXB Tổng Hợp TPHCM'),
                                                                                   (35, '9786049999024', '2023-12-12', 'Lần 1', 'NXB Phụ Nữ Việt Nam'),
                                                                                   (36, '9786049999025', '2024-02-08', 'Lần 1', 'NXB Trẻ');

-- ============================================================
--  HARDCOPY / SOFTCOPY
-- ============================================================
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

INSERT INTO softcopy (product_id, license, file_format) VALUES
                                                            (16, 'Single Device License', 'PDF'),
                                                            (18, 'Enterprise License', 'PDF'),
                                                            (20, 'Multi-Device License', 'EPUB'),
                                                            (22, 'Kids Edition License', 'PDF'),
                                                            (23, 'Digital Art License', 'PDF'),
                                                            (24, 'Illustrated PDF', 'PDF'),
                                                            (26, 'Institutional License', 'PDF'),
                                                            (30, 'Edu License', 'PDF'),
                                                            (31, 'Professional License', 'PDF'),
                                                            (32, 'Team License', 'PDF');

-- ============================================================
--  AUTHORS (ID 6 → 30)
-- ============================================================
INSERT INTO authors (author_id, biography, genres) VALUES
                                                       (6, 'Nhà văn trẻ chuyên viết truyện trinh thám và phiêu lưu', 'Trinh thám'),
                                                       (7, 'Chuyên gia khoa học dữ liệu, diễn giả tại các hội thảo CNTT', 'Công nghệ'),
                                                       (8, 'Tiến sĩ vật lý thiên văn nghiên cứu lỗ đen', 'Khoa học'),
                                                       (9, 'Food blogger nổi tiếng', 'Ẩm thực'),
                                                       (10, 'Lập trình viên kỳ cựu với 15 năm kinh nghiệm', 'Công nghệ'),
                                                       (11, 'Tác giả fantasy với phong cách sử thi', 'Fantasy'),
                                                       (12, 'Nhà nghiên cứu AI thế hệ mới', 'AI/ML'),
                                                       (13, 'Huấn luyện viên kỹ năng ngoài trời', 'Sinh tồn'),
                                                       (14, 'Chuyên gia startup trong lĩnh vực công nghệ', 'Kinh doanh'),
                                                       (15, 'Tiến sĩ tâm lý học hành vi', 'Tâm lý'),
                                                       (16, 'Giảng viên thiên văn cho trẻ em', 'Khoa học'),
                                                       (17, 'Họa sĩ minh họa tự do', 'Nghệ thuật'),
                                                       (18, 'Nhà thiết kế infographic', 'Kiến thức phổ thông'),
                                                       (19, 'Chuyên gia tối giản hóa cuộc sống', 'Self-help'),
                                                       (20, 'Kiến trúc sư công trình xanh', 'Kiến trúc'),
                                                       (21, 'Chuyên gia giao tiếp đa văn hóa', 'Kỹ năng'),
                                                       (22, 'Mangaka 10 năm kinh nghiệm', 'Manga'),
                                                       (23, 'Tác giả light novel Nhật – Việt', 'Light Novel'),
                                                       (24, 'Tiến sĩ AI, giảng viên đại học', 'AI/ML'),
                                                       (25, 'Kỹ sư ML tại BigTech', 'Machine Learning'),
                                                       (26, 'Chuyên gia dữ liệu doanh nghiệp', 'Data'),
                                                       (27, 'Nhà hướng nghiệp tại các trường phổ thông', 'Hướng nghiệp'),
                                                       (28, 'Họa sĩ mỹ thuật ứng dụng', 'Mỹ thuật'),
                                                       (29, 'Đầu bếp thuần chay chuyên nghiệp', 'Ẩm thực'),
                                                       (30, 'Họa sĩ tranh ký ức Đà Lạt', 'Artbook');

-- ============================================================
--  AUTHOR_BOOK
-- ============================================================
INSERT INTO author_book (author_id, product_id) VALUES
                                                    (6, 12),
                                                    (7, 13),
                                                    (8, 14),
                                                    (9, 15),
                                                    (10, 16),
                                                    (11, 17),
                                                    (12, 18),
                                                    (13, 19),
                                                    (14, 20),
                                                    (15, 21),
                                                    (16, 22),
                                                    (17, 23),
                                                    (18, 24),
                                                    (19, 25),
                                                    (20, 26),
                                                    (21, 27),
                                                    (22, 28),
                                                    (23, 29),
                                                    (24, 30),
                                                    (25, 31),
                                                    (26, 32),
                                                    (27, 33),
                                                    (28, 34),
                                                    (29, 35),
                                                    (30, 36);

-- ============================================================
--  PRODUCT_CATEGORY
-- ============================================================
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
