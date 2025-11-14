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
    address: Mapped[Optional[str]] = mapped_column(Text)
    website: Mapped[Optional[str]] = mapped_column(Text)
    phone_no: Mapped[Optional[str]] = mapped_column(String(20))

    products: Mapped[List["Product"]] = relationship("Product", back_populates="manufacturer")


class Publisher(Base):
    __tablename__ = "publisher"

    name: Mapped[str] = mapped_column(String(255), primary_key=True)
    website: Mapped[Optional[str]] = mapped_column(Text)
    address: Mapped[Optional[str]] = mapped_column(Text)
    specialization: Mapped[Optional[str]] = mapped_column(Text)

    books: Mapped[List["Book"]] = relationship("Book", back_populates="publisher")


class Product(Base):
    __tablename__ = "product"
    __table_args__ = (
        CheckConstraint("stock_quantity >= 0", name="chk_product_stock"),
        CheckConstraint("price >= 0", name="chk_product_price"),
    )

    product_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    stock_quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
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
    order_items: Mapped[List["OrderItem"]] = relationship("OrderItem", back_populates="product")
    reviews: Mapped[List["Review"]] = relationship("Review", back_populates="product")


class Book(Base):
    __tablename__ = "book"

    product_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("product.product_id", ondelete="CASCADE"),
        primary_key=True,
    )
    isbn: Mapped[Optional[str]] = mapped_column(String(20), unique=True)
    publication_date: Mapped[Optional[date]] = mapped_column(Date)
    edition: Mapped[Optional[str]] = mapped_column(String(50))
    publisher_name: Mapped[str] = mapped_column(
        String(255),
        ForeignKey("publisher.name", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )

    product: Mapped[Product] = relationship("Product", back_populates="book")
    publisher: Mapped[Publisher] = relationship("Publisher", back_populates="books")
    hardcopy: Mapped[Optional["Hardcopy"]] = relationship("Hardcopy", back_populates="book", uselist=False)
    softcopy: Mapped[Optional["Softcopy"]] = relationship("Softcopy", back_populates="book", uselist=False)
    authors: Mapped[List["AuthorBook"]] = relationship(
        "AuthorBook", back_populates="book", cascade="all, delete-orphan"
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
    license: Mapped[Optional[str]] = mapped_column(Text)
    file_format: Mapped[Optional[str]] = mapped_column(String(50))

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

    author_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    biography: Mapped[Optional[str]] = mapped_column(Text)
    genres: Mapped[Optional[str]] = mapped_column(String(200))

    books: Mapped[List["AuthorBook"]] = relationship(
        "AuthorBook", back_populates="author", cascade="all, delete-orphan"
    )


class AuthorBook(Base):
    __tablename__ = "author_book"

    author_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("authors.author_id", ondelete="CASCADE"), primary_key=True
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
    address: Mapped[Optional[str]] = mapped_column(Text)
    birthdate: Mapped[Optional[date]] = mapped_column(Date)
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    password: Mapped[str] = mapped_column(Text, nullable=False)
    loyalty_points: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    phones: Mapped[List["CustomerPhone"]] = relationship(
        "CustomerPhone", back_populates="customer", cascade="all, delete-orphan"
    )
    orders: Mapped[List["CustomerOrder"]] = relationship("CustomerOrder", back_populates="customer")
    reviews: Mapped[List["Review"]] = relationship("Review", back_populates="customer")
    vouchers: Mapped[List["VoucherUse"]] = relationship(
        "VoucherUse", back_populates="customer", cascade="all, delete-orphan"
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

    voucher_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    expiration_date: Mapped[Optional[date]] = mapped_column(Date)
    discount_percentage: Mapped[Optional[float]] = mapped_column(Numeric(5, 2))
    date_issued: Mapped[Optional[date]] = mapped_column(Date)

    uses: Mapped[List["VoucherUse"]] = relationship(
        "VoucherUse", back_populates="voucher", cascade="all, delete-orphan"
    )


class VoucherUse(Base):
    __tablename__ = "voucher_use"

    voucher_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("voucher.voucher_id", ondelete="CASCADE"), primary_key=True
    )
    customer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer.customer_id", ondelete="CASCADE"), primary_key=True
    )

    voucher: Mapped[Voucher] = relationship("Voucher", back_populates="uses")
    customer: Mapped[Customer] = relationship("Customer", back_populates="vouchers")


class Staff(Base):
    __tablename__ = "staff"

    staff_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(255), unique=True)
    password: Mapped[str] = mapped_column(Text, nullable=False)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(String(50), nullable=False)

    supervised_orders: Mapped[List["CustomerOrder"]] = relationship("CustomerOrder", back_populates="staff")
    supervisee_record: Mapped[Optional["Supervises"]] = relationship(
        "Supervises",
        back_populates="supervisee",
        foreign_keys="Supervises.supervisee_id",
        uselist=False,
        cascade="all, delete-orphan",
    )
    supervisor_record: Mapped[List["Supervises"]] = relationship(
        "Supervises",
        back_populates="supervisor",
        foreign_keys="Supervises.supervisor_id",
    )


class Supervises(Base):
    __tablename__ = "supervises"

    supervisee_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("staff.staff_id", ondelete="CASCADE"), primary_key=True
    )
    supervisor_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("staff.staff_id", ondelete="RESTRICT"), nullable=False
    )

    supervisee: Mapped[Staff] = relationship(
        "Staff", foreign_keys=[supervisee_id], back_populates="supervisee_record"
    )
    supervisor: Mapped[Staff] = relationship(
        "Staff", foreign_keys=[supervisor_id], back_populates="supervisor_record"
    )


class CustomerOrder(Base):
    __tablename__ = "customer_order"

    order_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    customer_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer.customer_id", ondelete="CASCADE"), nullable=False
    )
    order_status: Mapped[str] = mapped_column(String(50), nullable=False)
    order_date: Mapped[date] = mapped_column(Date, nullable=False)
    staff_id: Mapped[Optional[int]] = mapped_column(
        BigInteger, ForeignKey("staff.staff_id", ondelete="SET NULL")
    )

    customer: Mapped[Customer] = relationship("Customer", back_populates="orders")
    staff: Mapped[Optional[Staff]] = relationship("Staff", back_populates="supervised_orders")
    items: Mapped[List["OrderItem"]] = relationship(
        "OrderItem", back_populates="order", cascade="all, delete-orphan"
    )
    shipping_records: Mapped[List["ShippingRecord"]] = relationship(
        "ShippingRecord", back_populates="order", cascade="all, delete-orphan"
    )
    payments: Mapped[List["Payment"]] = relationship(
        "Payment", back_populates="order", cascade="all, delete-orphan"
    )


class OrderItem(Base):
    __tablename__ = "order_item"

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

    delivery_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    method: Mapped[Optional[str]] = mapped_column(String(50))
    status: Mapped[Optional[str]] = mapped_column(String(50))
    start_delivery_date: Mapped[Optional[date]] = mapped_column(Date)
    arrival_date: Mapped[Optional[date]] = mapped_column(Date)
    order_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer_order.order_id", ondelete="CASCADE"), nullable=False
    )

    order: Mapped[CustomerOrder] = relationship("CustomerOrder", back_populates="shipping_records")


class Payment(Base):
    __tablename__ = "payment"

    payment_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    status: Mapped[Optional[str]] = mapped_column(String(50))
    transaction_reference: Mapped[Optional[str]] = mapped_column(String(100), unique=True)
    order_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("customer_order.order_id", ondelete="CASCADE"), nullable=False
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
    provider: Mapped[Optional[str]] = mapped_column(String(100))
    paid_at: Mapped[Optional[datetime]] = mapped_column(DateTime)

    payment: Mapped[Payment] = relationship("Payment", back_populates="online_payment")


class InPersonPayment(Base):
    __tablename__ = "in_person_payment"

    payment_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("payment.payment_id", ondelete="CASCADE"), primary_key=True
    )
    physical_address: Mapped[Optional[str]] = mapped_column(Text)
    invoice_id: Mapped[Optional[str]] = mapped_column(String(100))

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
    product_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("product.product_id", ondelete="CASCADE"), nullable=False
    )
    rating: Mapped[int] = mapped_column()
    review_date: Mapped[date] = mapped_column(Date, nullable=False)
    content: Mapped[Optional[str]] = mapped_column(Text)

    customer: Mapped[Customer] = relationship("Customer", back_populates="reviews")
    product: Mapped[Product] = relationship("Product", back_populates="reviews")
