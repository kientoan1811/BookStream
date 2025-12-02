"""Basic Hypothesis strategies for common data types."""
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

from hypothesis import strategies as st


# String strategies
valid_name = st.text(min_size=1, max_size=150, alphabet=st.characters(whitelist_categories=('Lu', 'Ll', 'Nd', 'Zs')))
valid_username = st.text(min_size=3, max_size=50, alphabet=st.characters(whitelist_categories=('Lu', 'Ll', 'Nd', 'Pc')))
valid_email = st.emails()
valid_phone = st.text(min_size=10, max_size=20, alphabet=st.characters(whitelist_categories=('Nd', 'Pd')))
valid_address = st.text(min_size=10, max_size=255)
valid_url = st.from_regex(r'https?://[a-z0-9-]+\.[a-z]{2,}', fullmatch=True)
valid_text = st.text(min_size=0, max_size=1000)
valid_isbn = st.from_regex(r'978-\d{10}', fullmatch=True)
valid_voucher_code = st.from_regex(r'[A-Z0-9]{8,20}', fullmatch=True)

# Numeric strategies
positive_price = st.decimals(min_value=Decimal('0.01'), max_value=Decimal('999999.99'), places=2)
stock_quantity = st.integers(min_value=0, max_value=10000)
rating = st.integers(min_value=1, max_value=5)
discount_percentage = st.decimals(min_value=Decimal('0'), max_value=Decimal('100'), places=2)
loyalty_points = st.integers(min_value=0, max_value=100000)
positive_salary = st.decimals(min_value=Decimal('1000'), max_value=Decimal('999999.99'), places=2)
order_quantity = st.integers(min_value=1, max_value=100)

# Date strategies
past_date = st.dates(min_value=date(1900, 1, 1), max_value=date.today())
future_date = st.dates(min_value=date.today(), max_value=date(2100, 12, 31))
birthdate = st.dates(min_value=date.today() - timedelta(days=365*80), max_value=date.today() - timedelta(days=365*18))
publication_date = st.dates(min_value=date(1800, 1, 1), max_value=date.today())

# Enum strategies
staff_role = st.sampled_from(['Sales', 'Manager', 'Admin'])
order_status = st.sampled_from(['Pending', 'Processing', 'Completed', 'Cancelled'])
payment_status = st.sampled_from(['Pending', 'Completed', 'Failed', 'Refunded'])
shipping_method = st.sampled_from(['Standard', 'Express'])
shipping_status = st.sampled_from(['Preparing', 'Shipped', 'Delivered', 'Failed'])
payment_method = st.sampled_from(['online', 'in_person'])

# Category strategies
product_category = st.sampled_from(['Electronics', 'Books', 'Stationery', 'Gifts', 'Office Supplies', 'Art Supplies'])
book_genre = st.sampled_from(['Fiction', 'Mystery', 'Romance', 'Science Fiction', 'Fantasy', 'Biography', 'History', 'Self-Help'])
file_format = st.sampled_from(['PDF', 'EPUB', 'MOBI', 'AZW3'])
binding_type = st.sampled_from(['Perfect Binding', 'Saddle Stitch', 'Case Binding', 'Spiral'])
book_size = st.sampled_from(['A4', 'A5', 'Letter', 'Pocket', 'Large'])
material = st.sampled_from(['Plastic', 'Metal', 'Paper', 'Wood', 'Leather', 'Fabric'])

# Invalid data strategies (for testing error handling)
negative_number = st.integers(max_value=-1)
empty_string = st.just('')
whitespace_string = st.text(min_size=1, max_size=50, alphabet=' \t\n')
too_long_string = st.text(min_size=256, max_size=1000)
invalid_email = st.text(min_size=1, max_size=50, alphabet=st.characters(blacklist_characters='@'))
out_of_range_rating = st.integers().filter(lambda x: x < 1 or x > 5)
out_of_range_discount = st.decimals().filter(lambda x: x < 0 or x > 100)
