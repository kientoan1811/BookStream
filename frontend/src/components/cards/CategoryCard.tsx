import type { CategorySummary } from '../../types';

const CategoryCard = ({ category }: { category: CategorySummary }) => (
  <div className="category-card" style={{ textAlign: 'center', padding: 20 }}>
    <div
      style={{
        borderRadius: 20,
        padding: 24,
        background: '#e0f2fe',
        color: '#0f172a',
        marginBottom: 16,
      }}
    >
      <strong style={{ fontSize: 32 }}>{category.name.slice(0, 1)}</strong>
    </div>
    <h3 style={{ margin: '0 0 6px' }}>{category.name}</h3>
    <p style={{ color: '#64748b', margin: 0 }}>{category.productCount} titles</p>
  </div>
);

export default CategoryCard;
