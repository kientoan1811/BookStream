USE bookstream;

INSERT INTO staff (staff_id, full_name, username, email, password_hash, role, salary)
VALUES ('SMN0001', 'Nguyễn Minh Tâm', 'sManager', 'smanager@example.com', 'sManager@123', 'Admin', 100000000);

INSERT INTO manufacturer (tax_id_number, company_name, address, website, phone_no) VALUES
                                                                                       ('MFRVN01', 'Nhà sản xuất MFRVN01', '123 Đường Nguyễn Huệ, Quận 1, Hồ Chí Minh', 'https://saigonprint.vn', '+84-28-3821-0001'),
                                                                                       ('MFRVN02', 'Nhà sản xuất MFRVN02', '45 Nguyễn Văn Trỗi, Phú Nhuận, Hồ Chí Minh', 'https://vietquangmedia.vn', '+84-28-3999-1122'),
                                                                                       ('MFRVN03', 'Nhà sản xuất MFRVN03', '89 Trần Hưng Đạo, Quận 5, Hồ Chí Minh', 'https://sakurastationery.vn', '+84-28-3855-7788'),
                                                                                       ('MFRVN04', 'Nhà sản xuất MFRVN04', '12 Nguyễn Thị Minh Khai, Quận 3, Hồ Chí Minh', 'https://saigonkraft.vn', '+84-28-3832-6677'),
                                                                                       ('MFRVN05', 'Nhà sản xuất MFRVN05', '5 Lê Lợi, Quận 1, Hồ Chí Minh', 'https://moclamaudio.vn', '+84-28-7300-8899');
INSERT INTO publisher (name, website, address, specialization) VALUES
                                                                   ('NXB Trẻ', 'https://nxbtre.com.vn', '161B Lý Chính Thắng, Quận 3, Hồ Chí Minh', 'Sách thiếu nhi và văn học'),
                                                                   ('NXB Kim Đồng', 'https://nxbkimdong.com.vn', '55 Quang Trung, Quận Hoàn Kiếm, Hà Nội', 'Truyện tranh và thiếu nhi'),
                                                                   ('NXB Tổng Hợp TPHCM', 'https://nxbhcm.com.vn', '62 Nguyễn Thị Minh Khai, Quận 3, Hồ Chí Minh', 'Sách kỹ năng và giải trí'),
                                                                   ('NXB Phụ Nữ Việt Nam', 'https://nxbphunu.com.vn', '39 Hàng Chuối, Hai Bà Trưng, Hà Nội', 'Sách ẩm thực và gia đình'),
                                                                   ('NXB Lao Động', 'https://nxblaodong.vn', '175 Giảng Võ, Đống Đa, Hà Nội', 'Sách kỹ thuật và lao động');

INSERT INTO product (product_id, name, description, price, stock_quantity, tax_id_number) VALUES
                                                                                              (1, 'Tôi Thấy Hoa Vàng Trên Cỏ Xanh', 'Tiểu thuyết nổi tiếng của Nguyễn Nhật Ánh', 95000.0, 120, 'MFRVN01'),
                                                                                              (2, 'Đắc Nhân Tâm', 'Sách kỹ năng sống bán chạy', 125000.0, 80, 'MFRVN02'),
                                                                                              (3, 'Mắt Biếc', 'Tiểu thuyết lãng mạn đất Huế', 110000.0, 90, 'MFRVN01'),
                                                                                              (4, 'Lập Trình Python Cơ Bản', 'Giới thiệu lập trình Python cho người mới', 185000.0, 60, 'MFRVN02'),
                                                                                              (5, 'Ẩm Thực Miền Tây', 'Bộ sưu tập món ngon miền Tây Nam Bộ', 150000.0, 70, 'MFRVN04'),
                                                                                              (6, 'Lịch Sử Việt Nam Hiện Đại', 'Tổng quan lịch sử Việt Nam từ 1945', 210000.0, 50, 'MFRVN02'),
                                                                                              (7, 'Bút Mây Tre Xanh', 'Bút mây thân tre thân thiện môi trường', 35000.0, 200, 'MFRVN03'),
                                                                                              (8, 'Sổ Tay Da Thủ Công', 'Sổ tay da thật màu nâu khổ A5', 89000.0, 150, 'MFRVN04'),
                                                                                              (9, 'Bộ Gôm Chữ Thư Pháp', 'Bộ gôm chữ thư pháp 12 màu', 129000.0, 180, 'MFRVN03'),
                                                                                              (10, 'Gối Tựa Lưng Thổ Cẩm', 'Gối trang trí họa tiết Thái đẹp', 215000.0, 95, 'MFRVN04'),
                                                                                              (11, 'Loa Bluetooth Sài Gòn Beat', 'Loa bluetooth công suất 20W', 690000.0, 40, 'MFRVN05');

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

INSERT INTO authors (author_id, full_name, biography, genre) VALUES
                                                                 (1, 'Nguyễn Văn A', 'Nhà văn nổi tiếng với tác phẩm cho thiếu nhi', 'Tiểu thuyết'),
                                                                 (2, 'Nguyễn Văn B', 'Nhà diễn thuyết Mỹ, tác giả sách kỹ năng', 'Kỹ năng sống'),
                                                                 (3, 'Nguyễn Văn C', 'Giảng viên công nghệ thông tin tại Hà Nội', 'Công nghệ'),
                                                                 (4, 'Nguyễn Văn D', 'Đầu bếp và blogger ẩm thực ở Cần Thơ', 'Ẩm thực'),
                                                                 (5, 'Nguyễn Văn E', 'Nhà sử học tại Huế', 'Lịch sử');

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

INSERT INTO customer (customer_id, full_name, username, email, password_hash, birthdate, loyalty_points, default_address) VALUES
                                                                                                                              (1, 'Nguyễn Thị Lan Anh', 'lananh94', 'lananh94@mail.com', 'matkhau1!', '1994-03-15', 120, '28 Nguyễn Hữu Cảnh, Bình Thạnh, Hồ Chí Minh'),
                                                                                                                              (2, 'Trần Minh Quân', 'minhquan88', 'minhquan88@mail.com', 'mkquan88', '1988-07-22', 80, '17 Lê Duẩn, Quận 1, Hồ Chí Minh'),
                                                                                                                              (3, 'Đặng Thu Hà', 'thuha96', 'thuha96@mail.com', 'passha96', '1996-12-05', 95, '56 Trần Phú, Hải Châu, Đà Nẵng'),
                                                                                                                              (4, 'Lại Nam Phong', 'namphong90', 'namphong90@mail.com', 'phong90@', '1990-04-18', 60, '9 Phạm Văn Đồng, Cầu Giấy, Hà Nội'),
                                                                                                                              (5, 'Võ Kim Anh', 'kimanh95', 'kimanh95@mail.com', 'kimanh95', '1995-09-09', 110, '245 Lý Thường Kiệt, Tân Bình, Hồ Chí Minh'),
                                                                                                                              (6, 'Lê Thị Hạnh Nguyên', 'hanhnguyen85', 'hanhnguyen85@mail.com', 'hanh@85', '1985-02-28', 150, '102 Võ Văn Tần, Quận 3, Hồ Chí Minh');

INSERT INTO customer_phone (customer_id, phone_number) VALUES
                                                           (1, '+84-912-123-456'),
                                                           (1, '+84-355-234-567'),
                                                           (2, '+84-938-888-222'),
                                                           (3, '+84-933-456-789'),
                                                           (4, '+84-902-111-335'),
                                                           (5, '+84-907-555-900'),
                                                           (6, '+84-913-774-556');

INSERT INTO voucher (voucher_id, code, expiration_date, discount_percentage, date_issued) VALUES
                                                                                              (1, 'VC015', '2024-12-31', 15.0, '2024-01-01'),
                                                                                              (2, 'VC010', '2024-08-31', 10.0, '2024-04-01'),
                                                                                              (3, 'VC020', '2025-03-31', 20.0, '2024-05-15'),
                                                                                              (4, 'VC005', '2024-11-30', 5.0, '2024-02-10');

INSERT INTO customer_voucher (voucher_id, customer_id, quantity) VALUES
                                                                     (1, 1, 1),
                                                                     (1, 3, 1),
                                                                     (2, 2, 1),
                                                                     (3, 5, 1),
                                                                     (4, 6, 1);

INSERT INTO staff (staff_id, full_name, username, email, password_hash, role, salary) VALUES
                                                                                          (1, 'Trần Thị Linh', 'adminlinh', 'linh.tran@nhasach.vn', 'linhpass1', 'Manager', 20000000.0),
                                                                                          (2, 'Nguyễn Quốc Bảo', 'quocbao', 'bao.nguyen@nhasach.vn', 'bao2024', 'Sales', 12000000.0),
                                                                                          (3, 'Lê Thu Trang', 'thutrang', 'trang.le@nhasach.vn', 'trangpass', 'Sales', 12000000.0),
                                                                                          (4, 'Hoàng Trọng Sơn', 'hoangson', 'son.hoang@nhasach.vn', 'sonpwd', 'Sales', 12000000.0),
                                                                                          (5, 'Phạm Ngọc Anh', 'ngocanh', 'anh.ngoc@nhasach.vn', 'anhsecure', 'Sales', 12000000.0),
                                                                                          (6, 'Lê Minh Quân', 'minhquan', 'quan.le@nhasach.vn', 'quanpass', 'Manager', 20000000.0);

INSERT INTO staff_supervision (supervisor_id, supervisee_id) VALUES
                                                                 (1, 2),
                                                                 (1, 3),
                                                                 (6, 5);

INSERT INTO customer_order (order_id, customer_id, staff_id, voucher_id, order_status, order_date) VALUES
                                                                                           (1, 1, 2,1 ,'Processing', '2024-02-12'),
                                                                                           (2, 3, 2,1 ,'Processing', '2024-02-10'),
                                                                                           (3, 2, 1,2 ,'Completed', '2024-01-28'),
                                                                                           (4, 5, 3,3 ,'Pending', '2024-03-05'),
                                                                                           (5, 4, 5,null, 'Processing', '2024-03-02'),
                                                                                           (6, 6, 4,4  ,'Completed', '2024-02-20'),
                                                                                           (7, 6, 4,4 ,'Completed', '2024-01-20');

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


INSERT INTO shipping_record
(shipping_id, order_id, company_name, address, method, status, start_delivery_date, arrival_date) VALUES
                                                                                                      (1, 1, 'Giao Hang Nhanh', '28 Nguyễn Hữu Cảnh, Bình Thạnh, Hồ Chí Minh', 'Standard', 'Shipped', '2024-02-13', '2024-02-14'),
                                                                                                      (2, 2, 'Viettel Post', '56 Trần Phú, Hải Châu, Đà Nẵng', 'Express', 'Delivered', '2024-02-11', '2024-02-13'),
                                                                                                      (3, 3, 'Shopee Express', '17 Lê Duẩn, Quận 1, Hồ Chí Minh', 'Standard', 'Delivered', '2024-01-29', '2024-02-01'),
                                                                                                      (4, 6, 'J&T Express', '102 Võ Văn Tần, Quận 3, Hồ Chí Minh', 'Express', 'Delivered', '2024-02-21', '2024-02-23');
INSERT INTO payment (payment_id, order_id, status, transaction_reference, total_amount) VALUES
                                                                                            (1, 1, 'Completed', 'PAY2024021201',0),
                                                                                            (2, 2, 'Completed', 'PAY2024021001', 0),
                                                                                            (3, 3, 'Completed', 'PAY2024012801', 0),
                                                                                            (4, 4, 'Pending', 'PAY2024030501', 0),
                                                                                            (5, 5, 'Completed', 'PAY2024030201', 0),
                                                                                            (6, 6, 'Completed', 'PAY2024022001', 0),
                                                                                            (7, 7, 'Completed', 'PAY2024022002', 0);

INSERT INTO online_payment (payment_id, provider, timestamp) VALUES
                                                                 (1, 'Momo', '2024-02-12 09:20:00'),
                                                                 (2, 'VNPay', '2024-02-10 10:45:00'),
                                                                 (5, 'ZaloPay', '2024-03-02 14:05:00');

INSERT INTO in_person_payment (payment_id, invoice_id, physical_address) VALUES
                                                                             (3, 'INV2024012801', 'Cửa hàng 17 Lê Duẩn, Quận 1, Hồ Chí Minh'),
                                                                             (4, 'INV2024030501', 'Cửa hàng 245 Lý Thường Kiệt, Tân Bình, Hồ Chí Minh'),
                                                                             (6, 'INV2024022001', 'Cửa hàng 5 Lê Lợi, Quận 1, Hồ Chí Minh');

INSERT INTO review (review_id, customer_id, order_id, product_id, rating, content, review_date) VALUES
                                                                                                    (1, 1, 1, 1, 5, 'Sách rất cảm động.', '2024-02-15'),
                                                                                                    (2, 2, 3, 2, 4, 'Bản dịch chất lượng.', '2024-02-05'),
                                                                                                    (3, 3, 2, 4, 5, 'Hướng dẫn dễ hiểu cho người mới.', '2024-02-18'),
                                                                                                    (4, 5, 4, 5, 4, 'Món ngon và dễ làm.', '2024-03-07'),
                                                                                                    (5, 4, 5, 7, 5, 'Bút viết mượt và bền.', '2024-03-01'),
                                                                                                    (6, 6, 6, 11, 3, 'Âm thanh ổn nhưng bình thường.', '2024-02-25');

INSERT INTO product (product_id, name, description, price, stock_quantity, tax_id_number) VALUES
                                                                                              (12, 'Bí Ẩn Thành Phố Sương Mù', 'Tiểu thuyết trinh thám hư cấu tại Đà Lạt', 135000.0, 75, 'MFRVN01'),
                                                                                              (13, 'Thuật Toán Cho Người Bận Rộn', 'Thuật toán được giải thích bằng ví dụ đời sống', 175000.0, 120, 'MFRVN02'),
                                                                                              (14, 'Hành Trình Khám Phá Vũ Trụ', 'Khoa học phổ thông về thiên văn học', 220000.0, 95, 'MFRVN01'),
                                                                                              (15, 'Nghệ Thuật Nấu Ăn Với Gia Vị Việt', 'Cẩm nang nấu ăn chuẩn vị Việt', 155000.0, 60, 'MFRVN04'),
                                                                                              (16, 'Tư Duy Lập Trình Hiện Đại', 'Best practices lập trình 2025', 199000.0, 140, 'MFRVN02'),
                                                                                              (17, 'Vùng Đất Rồng Thiêng', 'Fantasy sử thi về loài rồng cổ', 145000.0, 80, 'MFRVN03'),
                                                                                              (18, 'Trí Tuệ Nhân Tạo Thời Đại Mới', 'Tổng quan AI/ML cho thế hệ 2030', 260000.0, 110, 'MFRVN02'),
                                                                                              (19, 'Cẩm Nang Kỹ Năng Sinh Tồn', 'Kỹ năng ngoài trời và tự vệ cơ bản', 89000.0, 95, 'MFRVN04'),
                                                                                              (20, 'Khởi Nghiệp 4.0', 'Tư duy kinh doanh thời chuyển đổi số', 175000.0, 105, 'MFRVN05'),
                                                                                              (21, 'Tâm Lý Học Đám Đông', 'Giải mã hành vi tập thể', 135000.0, 75, 'MFRVN01'),
                                                                                              (22, 'Hành Trình Của Những Vì Sao', 'Khoa học vũ trụ cho thiếu nhi', 210000.0, 200, 'MFRVN03'),
                                                                                              (23, 'Nhà Giả Kim – Phiên bản Nghệ Thuật', 'Artbook minh họa lại nội dung kinh điển', 195000.0, 90, 'MFRVN04'),
                                                                                              (24, 'Lịch Sử Thế Giới Tối Giản', 'Lược sử thế giới dạng infographic', 175000.0, 85, 'MFRVN02'),
                                                                                              (25, 'Phong Cách Sống Tối Giản', 'Hướng dẫn xây dựng cuộc sống tinh gọn', 125000.0, 65, 'MFRVN05'),
                                                                                              (26, 'Kiến Trúc Xanh Cho Tương Lai', 'Cách thiết kế công trình bền vững', 245000.0, 100, 'MFRVN04'),
                                                                                              (27, 'Bí Quyết Giao Tiếp Chuẩn Quốc Tế', 'Kỹ năng giao tiếp đa văn hóa', 99000.0, 130, 'MFRVN02'),
                                                                                              (28, 'Manga: Chiến Binh Bầu Trời', 'Truyện tranh shonen hư cấu', 65000.0, 70, 'MFRVN03'),
                                                                                              (29, 'Light Novel: Học Viện Phép Thuật Alpha', 'Light novel fantasy học đường', 115000.0, 150, 'MFRVN03'),
                                                                                              (30, 'Giáo Trình Cơ Sở Trí Tuệ Nhân Tạo', 'Giáo trình dành cho sinh viên CNTT', 180000.0, 90, 'MFRVN01'),
                                                                                              (31, 'Machine Learning Nâng Cao', 'Kỹ thuật ML cho người có nền tảng', 295000.0, 85, 'MFRVN02'),
                                                                                              (32, 'Phân Tích Dữ Liệu Thực Chiến', 'Data analysis với case study thực tế', 245000.0, 75, 'MFRVN05'),
                                                                                              (33, 'Bách Khoa Nghề Nghiệp 50 Lĩnh Vực', 'Hướng nghiệp toàn diện cho học sinh', 160000.0, 95, 'MFRVN04'),
                                                                                              (34, 'Sổ Tay Kiến Thức Mỹ Thuật', 'Khái niệm hội họa, phối màu, bố cục', 99000.0, 60, 'MFRVN02'),
                                                                                              (35, 'Cookbook: Món Chay Sáng Tạo', '50 món chay theo phong cách Á – Âu', 145000.0, 70, 'MFRVN04'),
                                                                                              (36, 'Artbook: Ký Ức Thành Phố Cổ', 'Tập tranh minh họa Đà Lạt xưa', 210000.0, 150, 'MFRVN03');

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
                                                                 (6,  'Nguyễn Hải Đăng',     'Nhà văn trẻ chuyên viết truyện trinh thám và phiêu lưu', 'Trinh thám'),
                                                                 (7,  'Trần Minh Khoa',      'Chuyên gia khoa học dữ liệu, diễn giả tại các hội thảo CNTT', 'Công nghệ'),
                                                                 (8,  'Vũ Thiên Tường',      'Tiến sĩ vật lý thiên văn nghiên cứu lỗ đen', 'Khoa học'),
                                                                 (9,  'Nguyễn Hương Giang',  'Food blogger nổi tiếng', 'Ẩm thực'),
                                                                 (10, 'Phạm Quốc Huy',       'Lập trình viên kỳ cựu với 15 năm kinh nghiệm', 'Công nghệ'),
                                                                 (11, 'Lý Thiên Vân',        'Tác giả fantasy với phong cách sử thi', 'Fantasy'),
                                                                 (12, 'Hoàng Tuệ Minh',      'Nhà nghiên cứu AI thế hệ mới', 'AI/ML'),
                                                                 (13, 'Ngô Sơn Lâm',         'Huấn luyện viên kỹ năng ngoài trời', 'Sinh tồn'),
                                                                 (14, 'Bùi Gia Khánh',       'Chuyên gia startup trong lĩnh vực công nghệ', 'Kinh doanh'),
                                                                 (15, 'Nguyễn Thái An',      'Tiến sĩ tâm lý học hành vi', 'Tâm lý'),
                                                                 (16, 'Mai Sao Khuê',        'Giảng viên thiên văn cho trẻ em', 'Khoa học'),
                                                                 (17, 'Tạ Bích Họa',         'Họa sĩ minh họa tự do', 'Nghệ thuật'),
                                                                 (18, 'Đinh Tư Duy',         'Nhà thiết kế infographic', 'Kiến thức phổ thông'),
                                                                 (19, 'Lâm Tĩnh Nhiên',      'Chuyên gia tối giản hóa cuộc sống', 'Self-help'),
                                                                 (20, 'Kiều Thanh Trúc',     'Kiến trúc sư công trình xanh', 'Kiến trúc'),
                                                                 (21, 'Phan Ánh Dương',      'Chuyên gia giao tiếp đa văn hóa', 'Kỹ năng'),
                                                                 (22, 'Takahashi Ren',       'Mangaka 10 năm kinh nghiệm', 'Manga'),
                                                                 (23, 'Hoshino Yuki',        'Tác giả light novel Nhật – Việt', 'Light Novel'),
                                                                 (24, 'Lê Quang Trí',        'Tiến sĩ AI, giảng viên đại học', 'AI/ML'),
                                                                 (25, 'Nguyễn Khải Nguyên',  'Kỹ sư ML tại BigTech', 'Machine Learning'),
                                                                 (26, 'Trịnh Hải Nam',       'Chuyên gia dữ liệu doanh nghiệp', 'Data'),
                                                                 (27, 'Võ Thanh Tâm',        'Nhà hướng nghiệp tại các trường phổ thông', 'Hướng nghiệp'),
                                                                 (28, 'Nguyễn Mỹ Linh',      'Họa sĩ mỹ thuật ứng dụng', 'Mỹ thuật'),
                                                                 (29, 'Phạm Bích Thảo',      'Đầu bếp thuần chay chuyên nghiệp', 'Ẩm thực'),
                                                                 (30, 'Đỗ Hoài Lam',         'Họa sĩ tranh ký ức Đà Lạt', 'Artbook');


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

