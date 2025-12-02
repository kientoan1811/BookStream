"""Entity-specific Hypothesis strategies for property-based testing."""
from __future__ import annotations

from hypothesis import strategies as st

from .basic_strategies import (
    birthdate,
    book_genre,
    discount_percentage,
    future_date,
    loyalty_points,
    material,
    order_quantity,
    order_status,
    past_date,
    payment_method,
    positive_price,
    positive_salary,
    product_category,
    publication_date,
    rating,
    shipping_method,
    staff_role,
    stock_quantity,
    valid_address,
    valid_email,
    valid_isbn,
    valid_name,
    valid_phone,
    valid_text,
    valid_url,
    valid_username,
    valid_voucher_code,
)


# Product strategies
@st.composite
def product_data(draw):
    """Generate valid product data."""
    return {
        'name': draw(st.text(min_size=1, max_size=255)),
        'description': draw(valid_text),
        'price': float(draw(positive_price)),
        'stock_quantity': draw(stock_quantity),
        'categories': draw(st.lists(product_category, min_size=1, max_size=5, unique=True)),
    }


@st.composite
def book_data(draw):
    """Generate valid book data."""
    return {
        'isbn': draw(valid_isbn),
        'publication_date': draw(publication_date),
        'edition': draw(st.sampled_from(['1st', '2nd', '3rd', 'Revised', 'Special'])),
        'is_hardcopy': draw(st.booleans()),
        'has_softcopy': draw(st.booleans()),
    }


@st.composite
def non_book_data(draw):
    """Generate valid non-book data."""
    return {
        'item_type': draw(st.sampled_from(['Pen', 'Notebook', 'Folder', 'Stapler', 'Calculator', 'Eraser'])),
        'material': draw(material),
        'brand': draw(st.text(min_size=1, max_size=100)),
    }


# Customer strategies
@st.composite
def customer_data(draw):
    """Generate valid customer data."""
    return {
        'full_name': draw(valid_name),
        'username': draw(valid_username),
        'email': draw(valid_email),
        'birthdate': draw(birthdate),
        'loyalty_points': draw(loyalty_points),
        'default_address': draw(valid_address),
        'phone_numbers': draw(st.lists(valid_phone, min_size=1, max_size=3, unique=True)),
    }


# Staff strategies
@st.composite
def staff_data(draw):
    """Generate valid staff data."""
    return {
        'staff_id': draw(st.from_regex(r'STF\d{4}', fullmatch=True)),
        'full_name': draw(valid_name),
        'username': draw(valid_username),
        'email': draw(valid_email),
        'role': draw(staff_role),
        'salary': float(draw(positive_salary)),
    }


# Voucher strategies
@st.composite
def voucher_data(draw):
    """Generate valid voucher data."""
    return {
        'code': draw(valid_voucher_code),
        'expiration_date': draw(future_date),
        'discount_percentage': float(draw(discount_percentage)),
        'date_issued': draw(past_date),
    }


# Order strategies
@st.composite
def order_item_data(draw):
    """Generate valid order item data."""
    return {
        'quantity': draw(order_quantity),
    }


# Review strategies
@st.composite
def review_data(draw):
    """Generate valid review data."""
    return {
        'rating': draw(rating),
        'content': draw(valid_text),
    }


# Author strategies
@st.composite
def author_data(draw):
    """Generate valid author data."""
    return {
        'full_name': draw(valid_name),
        'biography': draw(valid_text),
        'genre': draw(book_genre),
    }


# Manufacturer strategies
@st.composite
def manufacturer_data(draw):
    """Generate valid manufacturer data."""
    return {
        'tax_id_number': draw(st.from_regex(r'TAX-\d{8}', fullmatch=True)),
        'company_name': draw(st.text(min_size=1, max_size=150)),
        'address': draw(valid_address),
        'website': draw(valid_url),
        'phone_no': draw(valid_phone),
    }


# Publisher strategies
@st.composite
def publisher_data(draw):
    """Generate valid publisher data."""
    return {
        'name': draw(st.text(min_size=1, max_size=150)),
        'website': draw(valid_url),
        'address': draw(valid_address),
        'specialization': draw(st.sampled_from(['Fiction', 'Non-Fiction', 'Academic', "Children's Books", 'Technical'])),
    }


# Invalid data strategies for testing error handling
@st.composite
def invalid_product_data(draw):
    """Generate invalid product data (missing required fields)."""
    field_to_omit = draw(st.sampled_from(['name', 'price', 'stock_quantity', 'tax_id_number']))
    data = {
        'name': draw(st.text(min_size=1, max_size=255)),
        'price': float(draw(positive_price)),
        'stock_quantity': draw(stock_quantity),
        'tax_id_number': 'TAX-12345678',
    }
    del data[field_to_omit]
    return data


@st.composite
def invalid_customer_data(draw):
    """Generate invalid customer data (missing required fields)."""
    field_to_omit = draw(st.sampled_from(['username', 'email', 'birthdate', 'default_address']))
    data = {
        'full_name': draw(valid_name),
        'username': draw(valid_username),
        'email': draw(valid_email),
        'birthdate': draw(birthdate),
        'default_address': draw(valid_address),
    }
    del data[field_to_omit]
    return data
