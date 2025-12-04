from __future__ import annotations

from datetime import date, datetime
from typing import List, Optional

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..db.base import Base


class Manufacturer(Base):
    __tablename__ = "manufacturer"

    tax_id_number: Mapped[str] = mapped_column(String(20), primary_key=True)
    company_name: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    website: Mapped[Optional[str]] = mapped_column(String(255))
    phone_no: Mapped[str] = mapped_column(String(25), nullable=False)

    products: Mapped[List["Product"]] = relationship("Product", back_populates="manufacturer")


class Publisher(Base):
    __tablename__ = "publisher"

    publisher_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    website: Mapped[Optional[str]] = mapped_column(String(255))
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    specialization: Mapped[Optional[str]] = mapped_column(String(150))

    books: Mapped[List["Book"]] = relationship("Book", back_populates="publisher")


class Product(Base):
    __tablename__ = "product"
    __table_args__ = (
        CheckConstraint("stock_quantity >= 0", name="chk_product_stock"),
        CheckConstraint("price >= 0", name="chk_product_price"),
    )

    product_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    stock_quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    tax_id_number: Mapped[Optional[str]] = mapped_column(
        String(20),
        ForeignKey("manufacturer.tax_id_number", onupdate="CASCADE", ondelete="SET NULL"),
    )

    manufacturer: Mapped[Optional[Manufacturer]] = relationship("Manufacturer", back_populates="products")
    book: Mapped[Optional["Book"]] = relationship("Book", back_populates="product", uselist=False)
    non_book: Mapped[Optional["NonBook"]] = relationship("NonBook", back_populates="product", uselist=False)
    categories: Mapped[List["ProductCategory"]] = relationship(
        "ProductCategory", back_populates="product", cascade="all, delete-orphan"
    )
    order_items: Mapped[List["OrderProduct"]] = relationship("OrderProduct", back_populates="product")
    reviews: Mapped[List["Review"]] = relationship("Review", back_populates="product")


class Book(Base):
    __tablename__ = "book"

    product_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("product.product_id", ondelete="CASCADE"),
        primary_key=True,
    )
    isbn: Mapped[Optional[str]] = mapped_column(String(20), unique=True)
    publication_date: Mapped[date] = mapped_column(Date, nullable=False)
    edition: Mapped[Optional[str]] = mapped_column(String(50))
    publisher_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("publisher.publisher_id", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )

    product: Mapped[Product] = relationship("Product", back_populates="book", passive_deletes=True)
    publisher: Mapped[Publisher] = relationship("Publisher", back_populates="books")
    hardcopy: Mapped[Optional["Hardcopy"]] = relationship("Hardcopy", back_populates="book", uselist=False)
    softcopy: Mapped[Optional["Softcopy"]] = relationship("Softcopy", back_populates="book", uselist=False)
    authors: Mapped[List["BookAuthor"]] = relationship(
        "BookAuthor", back_populates="book", cascade="all, delete-orphan"
    )


class Hardcopy(Base):
    __tablename__ = "hardcopy"

    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("book.product_id", ondelete="CASCADE"), primary_key=True
    )
    print_edition: Mapped[Optional[str]] = mapped_column(String(100))
    size: Mapped[Optional[str]] = mapped_column(String(50))
    binding_type: Mapped[Optional[str]] = mapped_column(String(50))

    book: Mapped[Book] = relationship("Book", back_populates="hardcopy")


class Softcopy(Base):
    __tablename__ = "softcopy"

    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("book.product_id", ondelete="CASCADE"), primary_key=True
    )
    license_key: Mapped[Optional[str]] = mapped_column(String(100))
    file_format: Mapped[str] = mapped_column(String(50), nullable=False)

    book: Mapped[Book] = relationship("Book", back_populates="softcopy")


class NonBook(Base):
    __tablename__ = "non_book"

    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("product.product_id", ondelete="CASCADE"), primary_key=True
    )
    item_type: Mapped[Optional[str]] = mapped_column(String(100))
    material: Mapped[Optional[str]] = mapped_column(String(100))
    brand: Mapped[Optional[str]] = mapped_column(String(100))

    product: Mapped[Product] = relationship("Product", back_populates="non_book")


class Author(Base):
    __tablename__ = "authors"

    author_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    biography: Mapped[Optional[str]] = mapped_column(Text)
    genre: Mapped[Optional[str]] = mapped_column(String(150))

    books: Mapped[List["BookAuthor"]] = relationship(
        "BookAuthor", back_populates="author", cascade="all, delete-orphan"
    )


class BookAuthor(Base):
    __tablename__ = "book_author"

    author_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("authors.author_id", ondelete="CASCADE"), primary_key=True
    )
    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("book.product_id", ondelete="CASCADE"), primary_key=True
    )

    author: Mapped[Author] = relationship("Author", back_populates="books")
    book: Mapped[Book] = relationship("Book", back_populates="authors")


class ProductCategory(Base):
    __tablename__ = "product_category"

    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("product.product_id", ondelete="CASCADE"), primary_key=True
    )
    category: Mapped[str] = mapped_column(String(100), primary_key=True)

    product: Mapped[Product] = relationship("Product", back_populates="categories")


class Customer(Base):
    __tablename__ = "customer"
    __table_args__ = (CheckConstraint("loyalty_points >= 0", name="chk_customer_loyalty"),)

    customer_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    birthdate: Mapped[date] = mapped_column(Date, nullable=False)
    loyalty_points: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    default_address: Mapped[str] = mapped_column(String(255), nullable=False)

    phones: Mapped[List["CustomerPhone"]] = relationship(
        "CustomerPhone", back_populates="customer", cascade="all, delete-orphan"
    )
    orders: Mapped[List["CustomerOrder"]] = relationship("CustomerOrder", back_populates="customer")
    reviews: Mapped[List["Review"]] = relationship("Review", back_populates="customer")
    vouchers: Mapped[List["CustomerVoucher"]] = relationship(
        "CustomerVoucher", back_populates="customer", cascade="all, delete-orphan"
    )


class CustomerPhone(Base):
    __tablename__ = "customer_phone"

    customer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer.customer_id", ondelete="CASCADE"), primary_key=True
    )
    phone_number: Mapped[str] = mapped_column(String(20), primary_key=True)

    customer: Mapped[Customer] = relationship("Customer", back_populates="phones")


class Voucher(Base):
    __tablename__ = "voucher"

    voucher_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    expiration_date: Mapped[date] = mapped_column(Date, nullable=False)
    discount_percentage: Mapped[float] = mapped_column(Numeric(5, 2), nullable=False)
    date_issued: Mapped[date] = mapped_column(Date, nullable=False, default=date.today)

    uses: Mapped[List["CustomerVoucher"]] = relationship(
        "CustomerVoucher", back_populates="voucher", cascade="all, delete-orphan"
    )


class CustomerVoucher(Base):
    __tablename__ = "customer_voucher"
    __table_args__ = (CheckConstraint("quantity > 0", name="chk_customer_voucher_qty"),)

    voucher_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("voucher.voucher_id", ondelete="CASCADE"), primary_key=True
    )
    customer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer.customer_id", ondelete="CASCADE"), primary_key=True
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    voucher: Mapped[Voucher] = relationship("Voucher", back_populates="uses")
    customer: Mapped[Customer] = relationship("Customer", back_populates="vouchers")


class Staff(Base):
    __tablename__ = "staff"
    __table_args__ = (CheckConstraint("salary >= 0", name="chk_staff_salary"),)

    staff_id: Mapped[str] = mapped_column(String(7), primary_key=True)
    full_name: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    salary: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)

    supervised_orders: Mapped[List["CustomerOrder"]] = relationship("CustomerOrder", back_populates="staff")
    supervision_as_supervisor: Mapped[List["StaffSupervision"]] = relationship(
        "StaffSupervision",
        back_populates="supervisor",
        foreign_keys="StaffSupervision.supervisor_id",
        cascade="all, delete-orphan",
    )
    supervision_as_supervisee: Mapped[Optional["StaffSupervision"]] = relationship(
        "StaffSupervision",
        back_populates="supervisee",
        foreign_keys="StaffSupervision.supervisee_id",
        uselist=False,
        cascade="all, delete-orphan",
    )


class StaffSupervision(Base):
    __tablename__ = "staff_supervision"
    __table_args__ = (CheckConstraint("supervisor_id <> supervisee_id", name="chk_supervision_pair"),)

    supervisor_id: Mapped[str] = mapped_column(
        String(7), ForeignKey("staff.staff_id", ondelete="CASCADE"), primary_key=True
    )
    supervisee_id: Mapped[str] = mapped_column(
        String(7), ForeignKey("staff.staff_id", ondelete="CASCADE"), primary_key=True
    )

    supervisor: Mapped[Staff] = relationship(
        "Staff", foreign_keys=[supervisor_id], back_populates="supervision_as_supervisor"
    )
    supervisee: Mapped[Staff] = relationship(
        "Staff", foreign_keys=[supervisee_id], back_populates="supervision_as_supervisee"
    )


class CustomerOrder(Base):
    __tablename__ = "customer_order"

    order_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    customer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer.customer_id", ondelete="CASCADE"), nullable=False
    )
    staff_id: Mapped[str] = mapped_column(String(7), ForeignKey("staff.staff_id", ondelete="CASCADE"), nullable=False)
    voucher_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("voucher.voucher_id"))
    order_status: Mapped[str] = mapped_column(String(20), nullable=False, default="Pending")
    order_date: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)

    customer: Mapped[Customer] = relationship("Customer", back_populates="orders")
    staff: Mapped[Staff] = relationship("Staff", back_populates="supervised_orders")
    voucher: Mapped[Optional[Voucher]] = relationship("Voucher")
    items: Mapped[List["OrderProduct"]] = relationship(
        "OrderProduct", back_populates="order", cascade="all, delete-orphan"
    )
    shipping_records: Mapped[List["ShippingRecord"]] = relationship(
        "ShippingRecord", back_populates="order", cascade="all, delete-orphan"
    )
    payments: Mapped[List["Payment"]] = relationship(
        "Payment", back_populates="order", cascade="all, delete-orphan"
    )


class OrderProduct(Base):
    __tablename__ = "order_product"
    __table_args__ = (CheckConstraint("quantity > 0", name="chk_order_product_qty"),)

    order_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer_order.order_id", ondelete="CASCADE"), primary_key=True
    )
    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("product.product_id", ondelete="RESTRICT"), primary_key=True
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)

    order: Mapped[CustomerOrder] = relationship("CustomerOrder", back_populates="items")
    product: Mapped[Product] = relationship("Product", back_populates="order_items")


class ShippingRecord(Base):
    __tablename__ = "shipping_record"

    shipping_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    method: Mapped[str] = mapped_column(String(20), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False)
    start_delivery_date: Mapped[date] = mapped_column(Date, nullable=False)
    arrival_date: Mapped[Optional[date]] = mapped_column(Date)
    order_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer_order.order_id", ondelete="CASCADE"), nullable=False
    )

    order: Mapped[CustomerOrder] = relationship("CustomerOrder", back_populates="shipping_records")


class Payment(Base):
    __tablename__ = "payment"

    payment_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="Pending")
    transaction_reference: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    total_amount: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    order_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer_order.order_id", ondelete="CASCADE"), nullable=False, unique=True
    )

    order: Mapped[CustomerOrder] = relationship("CustomerOrder", back_populates="payments")
    online_payment: Mapped[Optional["OnlinePayment"]] = relationship(
        "OnlinePayment", back_populates="payment", uselist=False, cascade="all, delete-orphan"
    )
    in_person_payment: Mapped[Optional["InPersonPayment"]] = relationship(
        "InPersonPayment", back_populates="payment", uselist=False, cascade="all, delete-orphan"
    )


class OnlinePayment(Base):
    __tablename__ = "online_payment"

    payment_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("payment.payment_id", ondelete="CASCADE"), primary_key=True
    )
    provider: Mapped[str] = mapped_column(String(100), nullable=False)
    timestamp: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)

    payment: Mapped[Payment] = relationship("Payment", back_populates="online_payment")


class InPersonPayment(Base):
    __tablename__ = "in_person_payment"

    payment_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("payment.payment_id", ondelete="CASCADE"), primary_key=True
    )
    physical_address: Mapped[Optional[str]] = mapped_column(String(255))
    invoice_id: Mapped[Optional[str]] = mapped_column(String(50), unique=True)

    payment: Mapped[Payment] = relationship("Payment", back_populates="in_person_payment")


class Review(Base):
    __tablename__ = "review"
    __table_args__ = (
        UniqueConstraint("customer_id", "product_id", name="uq_review_customer_product"),
        CheckConstraint("rating BETWEEN 1 AND 5", name="chk_review_rating"),
    )

    review_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    customer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer.customer_id", ondelete="CASCADE"), nullable=False
    )
    order_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer_order.order_id", ondelete="CASCADE"), nullable=False
    )
    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("product.product_id", ondelete="CASCADE"), nullable=False
    )
    rating: Mapped[int] = mapped_column()
    review_date: Mapped[date] = mapped_column(Date, nullable=False, default=date.today)
    content: Mapped[Optional[str]] = mapped_column(Text)

    customer: Mapped[Customer] = relationship("Customer", back_populates="reviews")
    product: Mapped[Product] = relationship("Product", back_populates="reviews")
    order: Mapped[CustomerOrder] = relationship("CustomerOrder")
