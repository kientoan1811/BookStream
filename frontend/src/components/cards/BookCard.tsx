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
      <Link to={`/books/${book.productId}`} className="book-card-link">
        <div className={`book-card-image${compact ? ' compact' : ''}`}>
          <img src={getBookArtwork(book)} alt={book.title} />
        </div>
        <div className="book-card-content">
          <p className="book-card-author">{book.authors.join(', ') || 'Uncredited Author'}</p>
          <h3 className="book-card-title">{book.title}</h3>
          <div className="book-card-rating">
            <RatingStars value={book.rating} reviewCount={book.reviewCount} />
          </div>
        </div>
      </Link>
      <div className="book-card-footer">
        <span className="book-card-price">{formatCurrency(book.price)}</span>
        <Link to={`/books/${book.productId}`} className="book-card-btn">
          View Details
        </Link>
      </div>
    </div>
  );
};

export default BookCard;
