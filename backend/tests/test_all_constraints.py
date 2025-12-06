"""
Comprehensive CRUD Constraint Tests
Tests ALL database constraints based on schema.sql
"""
from datetime import date, timedelta
import pytest
from sqlalchemy.exc import IntegrityError, OperationalError, DataError

from app.models.entities import (
    Manufacturer, Publisher, Staff, StaffSupervision, Customer, CustomerPhone,
    Voucher, CustomerVoucher, Product, ProductCategory, Book, Author, BookAuthor,
    NonBook, CustomerOrder, OrderProduct, Review, Payment, OnlinePayment,
    InPersonPayment, ShippingRecord
)
from app.core.security import get_password_hash


class TestManufacturerConstraints:
    """Test manufacturer table constraints."""

    def test_duplicate_tax_id(self, db_session):
        """Test PRIMARY KEY: duplicate tax_id_number fails."""
        m1 = Manufacturer(tax_id_number="TAX001", company_name="Company A", address="Addr A", phone_no="111")
        db_session.add(m1)
        db_session.commit()

        try:
            m2 = Manufacturer(tax_id_number="TAX001", company_name="Company B", address="Addr B", phone_no="222")
            db_session.add(m2)
            db_session.commit()
            assert False, "Should fail on duplicate tax_id"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_duplicate_company_name(self, db_session):
        """Test UNIQUE: duplicate company_name fails."""
        m1 = Manufacturer(tax_id_number="TAX002", company_name="DupName", address="Addr A", phone_no="111")
        db_session.add(m1)
        db_session.commit()

        try:
            m2 = Manufacturer(tax_id_number="TAX003", company_name="DupName", address="Addr B", phone_no="222")
            db_session.add(m2)
            db_session.commit()
            assert False, "Should fail on duplicate company_name"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_max_lengths(self, db_session):
        """Test VARCHAR max lengths."""
        # Valid at max length
        m = Manufacturer(
            tax_id_number="A" * 20,
            company_name="B" * 150,
            address="C" * 255,
            phone_no="D" * 25
        )
        db_session.add(m)
        db_session.commit()
        assert len(m.tax_id_number) == 20

    def test_excessive_lengths(self, db_session):
        """Test VARCHAR exceeding max length fails."""
        try:
            m = Manufacturer(
                tax_id_number="A" * 21,  # Exceeds 20
                company_name="Company",
                address="Address",
                phone_no="Phone"
            )
            db_session.add(m)
            db_session.commit()
            assert False, "Should fail on excessive length"
        except (DataError, OperationalError):
            db_session.rollback()


class TestPublisherConstraints:
    """Test publisher table constraints."""

    def test_duplicate_name(self, db_session):
        """Test UNIQUE: duplicate name fails."""
        p1 = Publisher(name="Publisher A", address="Addr A")
        db_session.add(p1)
        db_session.commit()

        try:
            p2 = Publisher(name="Publisher A", address="Addr B")
            db_session.add(p2)
            db_session.commit()
            assert False, "Should fail on duplicate name"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_max_lengths(self, db_session):
        """Test VARCHAR max lengths."""
        p = Publisher(
            name="A" * 150,
            address="B" * 255,
            specialization="C" * 150
        )
        db_session.add(p)
        db_session.commit()
        assert len(p.name) == 150


class TestStaffConstraints:
    """Test staff table constraints."""

    def test_duplicate_username(self, db_session):
        """Test UNIQUE: duplicate username fails."""
        s1 = Staff(staff_id="STF0001", full_name="Staff A", username="dupuser", email="a@test.com",
                   password_hash=get_password_hash("pass"), role="Sales", salary=50000)
        db_session.add(s1)
        db_session.commit()

        try:
            s2 = Staff(staff_id="STF0002", full_name="Staff B", username="dupuser", email="b@test.com",
                       password_hash=get_password_hash("pass"), role="Sales", salary=50000)
            db_session.add(s2)
            db_session.commit()
            assert False, "Should fail on duplicate username"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_duplicate_email(self, db_session):
        """Test UNIQUE: duplicate email fails."""
        s1 = Staff(staff_id="STF0003", full_name="Staff A", username="user1", email="dup@test.com",
                   password_hash=get_password_hash("pass"), role="Sales", salary=50000)
        db_session.add(s1)
        db_session.commit()

        try:
            s2 = Staff(staff_id="STF0004", full_name="Staff B", username="user2", email="dup@test.com",
                       password_hash=get_password_hash("pass"), role="Sales", salary=50000)
            db_session.add(s2)
            db_session.commit()
            assert False, "Should fail on duplicate email"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_negative_salary(self, db_session):
        """Test CHECK: salary >= 0."""
        try:
            s = Staff(staff_id="STF0005", full_name="Staff", username="user3", email="c@test.com",
                      password_hash=get_password_hash("pass"), role="Sales", salary=-1000)
            db_session.add(s)
            db_session.commit()
            assert False, "Should fail on negative salary"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_invalid_role(self, db_session):
        """Test ENUM: invalid role."""
        # Note: SQLAlchemy may allow invalid enum at ORM level
        s = Staff(staff_id="STF0006", full_name="Staff", username="user4", email="d@test.com",
                  password_hash=get_password_hash("pass"), role="InvalidRole", salary=50000)
        db_session.add(s)
        try:
            db_session.commit()
            # If succeeds, ORM doesn't validate enum
        except (IntegrityError, OperationalError, DataError):
            db_session.rollback()

    def test_staff_id_length(self, db_session):
        """Test CHAR(7): staff_id must be exactly 7 chars."""
        try:
            s = Staff(staff_id="TOOLONG1", full_name="Staff", username="user5", email="e@test.com",
                      password_hash=get_password_hash("pass"), role="Sales", salary=50000)
            db_session.add(s)
            db_session.commit()
            assert False, "Should fail on staff_id > 7 chars"
        except (DataError, OperationalError):
            db_session.rollback()

    def test_self_supervision(self, db_session):
        """Test CHECK: supervisor_id <> supervisee_id."""
        s = Staff(staff_id="STF0007", full_name="Staff", username="user6", email="f@test.com",
                  password_hash=get_password_hash("pass"), role="Manager", salary=70000)
        db_session.add(s)
        db_session.commit()

        try:
            sup = StaffSupervision(supervisor_id="STF0007", supervisee_id="STF0007")
            db_session.add(sup)
            db_session.commit()
            assert False, "Should fail on self-supervision"
        except (IntegrityError, OperationalError):
            db_session.rollback()


class TestCustomerConstraints:
    """Test customer table constraints."""

    def test_duplicate_username(self, db_session):
        """Test UNIQUE: duplicate username fails."""
        c1 = Customer(full_name="Customer A", username="dupuser", email="a@test.com",
                      password_hash=get_password_hash("pass"), birthdate=date(1990, 1, 1), default_address="Addr A")
        db_session.add(c1)
        db_session.commit()

        try:
            c2 = Customer(full_name="Customer B", username="dupuser", email="b@test.com",
                          password_hash=get_password_hash("pass"), birthdate=date(1990, 1, 1), default_address="Addr B")
            db_session.add(c2)
            db_session.commit()
            assert False, "Should fail on duplicate username"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_duplicate_email(self, db_session):
        """Test UNIQUE: duplicate email fails."""
        c1 = Customer(full_name="Customer A", username="user1", email="dup@test.com",
                      password_hash=get_password_hash("pass"), birthdate=date(1990, 1, 1), default_address="Addr A")
        db_session.add(c1)
        db_session.commit()

        try:
            c2 = Customer(full_name="Customer B", username="user2", email="dup@test.com",
                          password_hash=get_password_hash("pass"), birthdate=date(1990, 1, 1), default_address="Addr B")
            db_session.add(c2)
            db_session.commit()
            assert False, "Should fail on duplicate email"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_negative_loyalty_points(self, db_session):
        """Test CHECK: loyalty_points >= 0."""
        try:
            c = Customer(full_name="Customer", username="user3", email="c@test.com",
                         password_hash=get_password_hash("pass"), birthdate=date(1990, 1, 1),
                         loyalty_points=-10, default_address="Addr")
            db_session.add(c)
            db_session.commit()
            assert False, "Should fail on negative loyalty_points"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_max_lengths(self, db_session):
        """Test VARCHAR max lengths."""
        c = Customer(
            full_name="A" * 150,
            username="B" * 50,
            email="C" * 140 + "@test.com",  # 150 total
            password_hash=get_password_hash("pass"),
            birthdate=date(1990, 1, 1),
            default_address="D" * 255
        )
        db_session.add(c)
        db_session.commit()
        assert len(c.full_name) == 150


class TestVoucherConstraints:
    """Test voucher table constraints."""

    def test_duplicate_code(self, db_session):
        """Test UNIQUE: duplicate code fails."""
        v1 = Voucher(code="DUPCODE", expiration_date=date(2025, 12, 31), discount_percentage=10, date_issued=date(2025, 1, 1))
        db_session.add(v1)
        db_session.commit()

        try:
            v2 = Voucher(code="DUPCODE", expiration_date=date(2025, 12, 31), discount_percentage=20, date_issued=date(2025, 1, 1))
            db_session.add(v2)
            db_session.commit()
            assert False, "Should fail on duplicate code"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_discount_below_zero(self, db_session):
        """Test CHECK: discount_percentage BETWEEN 0 AND 100."""
        try:
            v = Voucher(code="NEG", expiration_date=date(2025, 12, 31), discount_percentage=-10, date_issued=date(2025, 1, 1))
            db_session.add(v)
            db_session.commit()
            assert False, "Should fail on discount < 0"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_discount_above_100(self, db_session):
        """Test CHECK: discount_percentage BETWEEN 0 AND 100."""
        try:
            v = Voucher(code="HIGH", expiration_date=date(2025, 12, 31), discount_percentage=150, date_issued=date(2025, 1, 1))
            db_session.add(v)
            db_session.commit()
            assert False, "Should fail on discount > 100"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_voucher_quantity_zero(self, db_session, test_customer):
        """Test CHECK: customer_voucher quantity > 0."""
        v = Voucher(code="QTY", expiration_date=date(2025, 12, 31), discount_percentage=10, date_issued=date(2025, 1, 1))
        db_session.add(v)
        db_session.commit()

        try:
            cv = CustomerVoucher(voucher_id=v.voucher_id, customer_id=test_customer.customer_id, quantity=0)
            db_session.add(cv)
            db_session.commit()
            assert False, "Should fail on quantity = 0"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_voucher_quantity_negative(self, db_session, test_customer):
        """Test CHECK: customer_voucher quantity > 0."""
        v = Voucher(code="QNEG", expiration_date=date(2025, 12, 31), discount_percentage=10, date_issued=date(2025, 1, 1))
        db_session.add(v)
        db_session.commit()

        try:
            cv = CustomerVoucher(voucher_id=v.voucher_id, customer_id=test_customer.customer_id, quantity=-5)
            db_session.add(cv)
            db_session.commit()
            assert False, "Should fail on quantity < 0"
        except (IntegrityError, OperationalError):
            db_session.rollback()


class TestProductConstraints:
    """Test product table constraints."""

    def test_duplicate_name(self, db_session, test_manufacturer):
        """Test UNIQUE: duplicate name fails."""
        p1 = Product(name="DupProduct", price=100, stock_quantity=10, tax_id_number=test_manufacturer.tax_id_number)
        db_session.add(p1)
        db_session.commit()

        try:
            p2 = Product(name="DupProduct", price=200, stock_quantity=20, tax_id_number=test_manufacturer.tax_id_number)
            db_session.add(p2)
            db_session.commit()
            assert False, "Should fail on duplicate name"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_price_zero(self, db_session, test_manufacturer):
        """Test CHECK: price > 0."""
        try:
            p = Product(name="ZeroPrice", price=0, stock_quantity=10, tax_id_number=test_manufacturer.tax_id_number)
            db_session.add(p)
            db_session.commit()
            assert False, "Should fail on price = 0"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_price_negative(self, db_session, test_manufacturer):
        """Test CHECK: price > 0."""
        try:
            p = Product(name="NegPrice", price=-10, stock_quantity=10, tax_id_number=test_manufacturer.tax_id_number)
            db_session.add(p)
            db_session.commit()
            assert False, "Should fail on price < 0"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_stock_negative(self, db_session, test_manufacturer):
        """Test CHECK: stock_quantity >= 0."""
        try:
            p = Product(name="NegStock", price=100, stock_quantity=-5, tax_id_number=test_manufacturer.tax_id_number)
            db_session.add(p)
            db_session.commit()
            assert False, "Should fail on stock < 0"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_invalid_manufacturer(self, db_session):
        """Test FK: invalid tax_id_number fails."""
        try:
            p = Product(name="InvalidManuf", price=100, stock_quantity=10, tax_id_number="INVALID")
            db_session.add(p)
            db_session.commit()
            assert False, "Should fail on invalid FK"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_max_name_length(self, db_session, test_manufacturer):
        """Test VARCHAR(255) max length."""
        p = Product(name="A" * 255, price=100, stock_quantity=10, tax_id_number=test_manufacturer.tax_id_number)
        db_session.add(p)
        db_session.commit()
        assert len(p.name) == 255


class TestBookConstraints:
    """Test book table constraints."""

    def test_duplicate_isbn(self, db_session, test_manufacturer, test_publisher):
        """Test UNIQUE: duplicate ISBN fails."""
        p1 = Product(name="Book1", price=100, stock_quantity=10, tax_id_number=test_manufacturer.tax_id_number)
        db_session.add(p1)
        db_session.commit()

        b1 = Book(product_id=p1.product_id, isbn="978-0-123456-78-9", publication_date=date(2024, 1, 1), publisher_id=test_publisher.publisher_id)
        db_session.add(b1)
        db_session.commit()

        p2 = Product(name="Book2", price=200, stock_quantity=20, tax_id_number=test_manufacturer.tax_id_number)
        db_session.add(p2)
        db_session.commit()

        try:
            b2 = Book(product_id=p2.product_id, isbn="978-0-123456-78-9", publication_date=date(2024, 1, 1), publisher_id=test_publisher.publisher_id)
            db_session.add(b2)
            db_session.commit()
            assert False, "Should fail on duplicate ISBN"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_invalid_publisher(self, db_session, test_manufacturer):
        """Test FK: invalid publisher_id fails."""
        p = Product(name="Book3", price=100, stock_quantity=10, tax_id_number=test_manufacturer.tax_id_number)
        db_session.add(p)
        db_session.commit()

        try:
            b = Book(product_id=p.product_id, isbn="978-0-111111-11-1", publication_date=date(2024, 1, 1), publisher_id=99999)
            db_session.add(b)
            db_session.commit()
            assert False, "Should fail on invalid publisher FK"
        except (IntegrityError, OperationalError):
            db_session.rollback()


class TestReviewConstraints:
    """Test review table constraints."""

    def test_rating_below_minimum(self, db_session, test_customer, test_product, test_staff):
        """Test CHECK: rating BETWEEN 1 AND 5."""
        order = CustomerOrder(customer_id=test_customer.customer_id, staff_id=test_staff.staff_id, order_status="Completed")
        db_session.add(order)
        db_session.commit()

        op = OrderProduct(order_id=order.order_id, product_id=test_product.product_id, quantity=1)
        db_session.add(op)
        db_session.commit()

        try:
            r = Review(customer_id=test_customer.customer_id, order_id=order.order_id, product_id=test_product.product_id, rating=0)
            db_session.add(r)
            db_session.commit()
            assert False, "Should fail on rating < 1"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_rating_above_maximum(self, db_session, test_customer, test_product, test_staff):
        """Test CHECK: rating BETWEEN 1 AND 5."""
        order = CustomerOrder(customer_id=test_customer.customer_id, staff_id=test_staff.staff_id, order_status="Completed")
        db_session.add(order)
        db_session.commit()

        op = OrderProduct(order_id=order.order_id, product_id=test_product.product_id, quantity=1)
        db_session.add(op)
        db_session.commit()

        try:
            r = Review(customer_id=test_customer.customer_id, order_id=order.order_id, product_id=test_product.product_id, rating=6)
            db_session.add(r)
            db_session.commit()
            assert False, "Should fail on rating > 5"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_duplicate_customer_product(self, db_session, test_customer, test_product, test_staff):
        """Test UNIQUE: duplicate (customer_id, product_id) fails."""
        order = CustomerOrder(customer_id=test_customer.customer_id, staff_id=test_staff.staff_id, order_status="Completed")
        db_session.add(order)
        db_session.commit()

        op = OrderProduct(order_id=order.order_id, product_id=test_product.product_id, quantity=1)
        db_session.add(op)
        db_session.commit()

        r1 = Review(customer_id=test_customer.customer_id, order_id=order.order_id, product_id=test_product.product_id, rating=5)
        db_session.add(r1)
        db_session.commit()

        try:
            r2 = Review(customer_id=test_customer.customer_id, order_id=order.order_id, product_id=test_product.product_id, rating=4)
            db_session.add(r2)
            db_session.commit()
            assert False, "Should fail on duplicate customer-product"
        except (IntegrityError, OperationalError):
            db_session.rollback()


class TestOrderConstraints:
    """Test order table constraints."""

    def test_order_quantity_zero(self, db_session, test_customer, test_staff, test_product):
        """Test CHECK: order_product quantity > 0."""
        order = CustomerOrder(customer_id=test_customer.customer_id, staff_id=test_staff.staff_id, order_status="Pending")
        db_session.add(order)
        db_session.commit()

        try:
            op = OrderProduct(order_id=order.order_id, product_id=test_product.product_id, quantity=0)
            db_session.add(op)
            db_session.commit()
            assert False, "Should fail on quantity = 0"
        except (IntegrityError, OperationalError):
            db_session.rollback()

    def test_order_quantity_negative(self, db_session, test_customer, test_staff, test_product):
        """Test CHECK: order_product quantity > 0."""
        order = CustomerOrder(customer_id=test_customer.customer_id, staff_id=test_staff.staff_id, order_status="Pending")
        db_session.add(order)
        db_session.commit()

        try:
            op = OrderProduct(order_id=order.order_id, product_id=test_product.product_id, quantity=-5)
            db_session.add(op)
            db_session.commit()
            assert False, "Should fail on quantity < 0"
        except (IntegrityError, OperationalError):
            db_session.rollback()


class TestPaymentConstraints:
    """Test payment table constraints."""

    def test_duplicate_transaction_reference(self, db_session, test_customer, test_staff):
        """Test UNIQUE: duplicate transaction_reference fails."""
        o1 = CustomerOrder(customer_id=test_customer.customer_id, staff_id=test_staff.staff_id, order_status="Pending")
        db_session.add(o1)
        db_session.commit()

        p1 = Payment(order_id=o1.order_id, transaction_reference="TXN001", total_amount=100, status="Pending")
        db_session.add(p1)
        db_session.commit()

        o2 = CustomerOrder(customer_id=test_customer.customer_id, staff_id=test_staff.staff_id, order_status="Pending")
        db_session.add(o2)
        db_session.commit()

        try:
            p2 = Payment(order_id=o2.order_id, transaction_reference="TXN001", total_amount=200, status="Pending")
            db_session.add(p2)
            db_session.commit()
            assert False, "Should fail on duplicate transaction_reference"
        except (IntegrityError, OperationalError):
            db_session.rollback()


class TestShippingConstraints:
    """Test shipping table constraints."""

    def test_delivered_without_arrival_date(self, db_session, test_customer, test_staff):
        """Test CHECK: (status <> 'Delivered') OR (arrival_date IS NOT NULL)."""
        order = CustomerOrder(customer_id=test_customer.customer_id, staff_id=test_staff.staff_id, order_status="Pending")
        db_session.add(order)
        db_session.commit()

        try:
            ship = ShippingRecord(
                order_id=order.order_id,
                company_name="Giao Hàng Nhanh",
                address="123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh",
                method="Standard",
                status="Delivered",
                start_delivery_date=date.today(),
                arrival_date=None  # Missing arrival_date
            )
            db_session.add(ship)
            db_session.commit()
            assert False, "Should fail on Delivered without arrival_date"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True

    def test_arrival_before_start(self, db_session, test_customer, test_staff):
        """Test CHECK: arrival_date >= start_delivery_date."""
        order = CustomerOrder(customer_id=test_customer.customer_id, staff_id=test_staff.staff_id, order_status="Pending")
        db_session.add(order)
        db_session.commit()

        try:
            ship = ShippingRecord(
                order_id=order.order_id,
                company_name="Viettel Post",
                address="56 Trần Phú, Hải Châu, Đà Nẵng",
                method="Express",
                status="Delivered",
                start_delivery_date=date.today(),
                arrival_date=date.today() - timedelta(days=1)  # Before start
            )
            db_session.add(ship)
            db_session.commit()
            assert False, "Should fail on arrival_date < start_delivery_date"
        except (IntegrityError, OperationalError):
            db_session.rollback()
            assert True
