import { Link } from 'react-router-dom';
import type { BookSummary } from '../../types';
import RatingStars from '../common/RatingStars';
import { formatCurrency } from '../../utils/format';

interface Props {
  book: BookSummary;
  compact?: boolean;
}

const getBookArtwork = (book: BookSummary) => `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(book.title)}`;

const BookCard = ({ book, compact }: Props) => {
  return (
    <div className="book-card">
      <Link to={`/books/${book.productId}`} style={{ textDecoration: 'none', color: 'inherit' }}>
        <div
          style={{
            borderRadius: 16,
            overflow: 'hidden',
            background: '#f8fafc',
            marginBottom: 16,
            height: compact ? 180 : 220,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src={getBookArtwork(book)}
            alt={book.title}
            style={{ width: '80%', height: '80%', objectFit: 'cover' }}
          />
        </div>
        <p style={{ color: '#94a3b8', margin: '0 0 4px' }}>{book.authors.join(', ') || 'Uncredited Author'}</p>
        <h3 style={{ margin: '0 0 8px', fontSize: 18 }}>{book.title}</h3>
      </Link>
      <RatingStars value={book.rating} reviewCount={book.reviewCount} />
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 12,
        }}
      >
        <strong>{formatCurrency(book.price)}</strong>
        <Link to={`/books/${book.productId}`} className="btn btn-secondary">
          View Details
        </Link>
      </div>
    </div>
  );
};

export default BookCard;
