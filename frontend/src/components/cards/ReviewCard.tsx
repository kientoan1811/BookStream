import type { Review } from '../../types';
import RatingStars from '../common/RatingStars';

const ReviewCard = ({ review }: { review: Review }) => (
  <div className="review-card">
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: '50%',
          background: '#e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 600,
        }}
      >
        {review.customerName.slice(0, 1).toUpperCase()}
      </div>
      <div>
        <strong>{review.customerName}</strong>
        <p style={{ margin: 0, color: '#94a3b8' }}>{new Date(review.reviewDate).toLocaleDateString()}</p>
      </div>
    </div>
    <div style={{ marginTop: 14 }}>
      <RatingStars value={review.rating} />
    </div>
    <p style={{ color: '#475569', lineHeight: 1.6 }}>{review.content ?? 'No comment.'}</p>
  </div>
);

export default ReviewCard;
