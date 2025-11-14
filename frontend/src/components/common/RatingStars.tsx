interface RatingStarsProps {
  value: number;
  reviewCount?: number;
}

const RatingStars = ({ value, reviewCount }: RatingStarsProps) => {
  const filled = '\u2605'.repeat(Math.round(value));
  const empty = '\u2606'.repeat(5 - Math.round(value));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ color: '#f9ab00', fontSize: 18 }}>
        <span>{filled}</span>
        <span style={{ color: '#e2e8f0', marginLeft: 4 }}>{empty}</span>
      </div>
      <span style={{ color: '#64748b', fontSize: 14 }}>
        {value.toFixed(1)}
        {reviewCount ? ` - ${reviewCount} reviews` : ''}
      </span>
    </div>
  );
};

export default RatingStars;

