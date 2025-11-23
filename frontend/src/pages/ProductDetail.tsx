import { useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import BookCard from '../components/cards/BookCard';
import ReviewCard from '../components/cards/ReviewCard';
import RatingStars from '../components/common/RatingStars';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/format';

const ProductDetailPage = () => {
  const { productId } = useParams();
  const location = useLocation();
  const id = Number(productId);
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { customerToken } = useAuth();
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');

  const isNonBookRoute = location.pathname.includes('/non-books/');
  const bookState = useAsyncData(() => (isNonBookRoute ? apiClient.getNonBookDetail(id) : apiClient.getBook(id)), [id, isNonBookRoute]);
  const reviewsState = useAsyncData(() => apiClient.getBookReviews(id), [id]);
  const relatedState = useAsyncData(() => apiClient.getRelatedBooks(id), [id]);

  const handleReview = async () => {
    if (!customerToken) {
      alert('Please log in to write a review.');
      return;
    }
    await apiClient.submitReview(id, { rating, content }, customerToken);
    await reviewsState.refresh();
  };

  if (bookState.loading || !bookState.data) {
    return <p>Loading book details...</p>;
  }

  const book = bookState.data;
  const image = `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(book.name)}`;
  const isBook = (book.productType ?? (book.nonBookType ? 'non_book' : 'book')) === 'book';

  return (
    <div>
      <section className="panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 40 }}>
        <div>
          <img src={image} alt={book.name} style={{ width: '100%', borderRadius: 24 }} />
        </div>
        <div>
          {book.authors.length > 0 && <p style={{ color: '#94a3b8' }}>{book.authors.join(', ')}</p>}
          <h1 style={{ marginTop: 0 }}>{book.name}</h1>
          <RatingStars value={book.averageRating} reviewCount={book.reviewCount} />
          <strong style={{ fontSize: 32, display: 'block', margin: '20px 0' }}>{formatCurrency(book.price)}</strong>
          <p style={{ color: '#475569', lineHeight: 1.7 }}>{book.description ?? 'No description provided.'}</p>
          <div style={{ display: 'flex', gap: 16, marginTop: 24 }}>
            <button
              className="btn btn-primary"
              onClick={() =>
                addToCart(book.productId)
                  .then(() => navigate('/cart'))
                  .catch(() => alert('Please log in to add items to your cart.'))
              }
            >
              Add to Cart
            </button>
          </div>
          <div style={{ marginTop: 30 }}>
            <h4>Product Details</h4>
            <ul style={{ listStyle: 'none', padding: 0, color: '#475569', lineHeight: 1.8 }}>
              {isBook ? (
                <>
                  <li>Publisher: {book.publisher ?? 'N/A'}</li>
                  <li>Manufacturer: {book.manufacturer ?? 'N/A'}</li>
                  <li>ISBN: {book.isbn ?? 'N/A'}</li>
                  <li>Publication Date: {book.publicationDate ?? 'Unknown'}</li>
                  <li>Edition: {book.edition ?? 'N/A'}</li>
                  <li>Categories: {book.categories.join(', ') || 'N/A'}</li>
                </>
              ) : (
                <>
                  <li>Type: {book.nonBookType ?? 'N/A'}</li>
                  <li>Brand: {book.nonBookBrand ?? 'N/A'}</li>
                  <li>Material: {book.nonBookMaterial ?? 'N/A'}</li>
                  <li>Categories: {book.categories.join(', ') || 'N/A'}</li>
                </>
              )}
            </ul>
          </div>
        </div>
      </section>

      {isBook && (
        <>
          <section className="page-section">
            <div className="section-header">
              <h2>Customer Reviews</h2>
              <div style={{ display: 'flex', gap: 12 }}>
                <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map((value) => (
                    <option key={value} value={value}>
                      {value} stars
                    </option>
                  ))}
                </select>
                <input value={content} onChange={(e) => setContent(e.target.value)} placeholder="Share your thoughts" />
                <button className="btn btn-secondary" onClick={handleReview}>
                  Submit Review
                </button>
              </div>
            </div>
            <div className="card-grid">
              {reviewsState.data?.map((review) => (
                <ReviewCard key={review.reviewId} review={review} />
              ))}
            </div>
          </section>

          <section className="page-section">
            <div className="section-header">
              <h2>Related Books</h2>
            </div>
            <div className="card-grid">
              {relatedState.data?.map((bookItem) => (
                <BookCard key={bookItem.productId} book={bookItem} compact />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default ProductDetailPage;
