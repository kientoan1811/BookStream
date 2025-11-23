import BookCard from '../components/cards/BookCard';
import CategoryCard from '../components/cards/CategoryCard';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';
import type { NonBookSummary } from '../types';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/format';

const HomePage = () => {
  const { data, loading, error } = useAsyncData(() => apiClient.getHome(), []);
  const { addToCart } = useCart();

  if (loading || !data) {
    return <p>Loading homepage...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  const hero = data.hero;

  return (
    <div>
      <section className="hero">
        <div className="hero-content">
          <span className="badge">Curated picks for readers</span>
          <h1>{hero ? hero.title : 'Discover Vietnamese Literature'}</h1>
          <p className="hero-subtitle">
            {hero
              ? `Top rated pick - ${hero.reviewCount} verified reviews`
              : 'Browse authentic catalog entries directly from the database.'}
          </p>
          {hero && <p style={{ color: '#475569' }}>Authors: {hero.authors.join(', ') || 'Uncredited Author'}</p>}
          <div style={{ display: 'flex', gap: 16 }}>
            <button className="btn btn-primary">Browse Featured Books</button>
            <button className="btn btn-secondary">Explore Catalog</button>
          </div>
        </div>
        {hero && (
          <div>
            <img
              src={`https://api.dicebear.com/7.x/rings/svg?seed=${encodeURIComponent(hero.title)}`}
              alt={hero.title}
              style={{ borderRadius: 24, width: '100%' }}
            />
          </div>
        )}
      </section>

      <section className="page-section">
        <div className="section-header">
          <h2>Featured Books</h2>
        </div>
        <div className="card-grid">
          {data.featuredBooks.map((book) => (
            <BookCard key={book.productId} book={book} />
          ))}
        </div>
      </section>

      <section className="page-section">
        <div className="section-header">
          <h2>Explore Top Categories</h2>
        </div>
        <div className="card-grid">
          {data.topCategories.map((category) => (
            <CategoryCard key={category.name} category={category} />
          ))}
        </div>
      </section>

      <section className="page-section">
        <div className="section-header">
          <h2>Best Sellers</h2>
        </div>
        <div className="card-grid">
          {data.bestSellers.map((book) => (
            <BookCard key={book.productId} book={book} compact />
          ))}
        </div>
      </section>

      <section className="page-section">
        <div className="section-header">
          <h2>Fresh Off the Press</h2>
        </div>
        <div className="card-grid">
          {data.freshPress.map((book) => (
            <BookCard key={book.productId} book={book} compact />
          ))}
        </div>
      </section>

      <section className="page-section">
        <div className="section-header">
          <h2>Non-Book Finds</h2>
          <p style={{ color: '#64748b', margin: 0 }}>Accessories, merch, and extras from our catalog.</p>
        </div>
        <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          {data.nonBooks.map((item: NonBookSummary) => {
            const img = `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(item.name)}`;
            return (
              <div
                key={item.productId}
                className="book-card"
                style={{ border: '1px solid var(--border-color)', borderRadius: 14, padding: 14, display: 'grid', gap: 10 }}
              >
                <a href={`/non-books/${item.productId}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div
                    style={{
                      borderRadius: 16,
                      overflow: 'hidden',
                      background: '#f8fafc',
                      marginBottom: 10,
                      height: 180,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <img src={img} alt={item.name} style={{ width: '70%', height: '70%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ fontWeight: 700 }}>{item.name}</div>
                  <div style={{ color: '#475569', fontSize: 12 }}>
                    {item.itemType || 'Accessory'} {item.brand ? `• ${item.brand}` : ''}
                  </div>
                </a>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                  <strong>{formatCurrency(item.price)}</strong>
                  <button
                    className="btn btn-secondary"
                    disabled={item.stockQuantity === 0}
                    onClick={() => addToCart(item.productId)}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            );
          })}
          {data.nonBooks.length === 0 && <p style={{ color: '#94a3b8' }}>No non-book items found.</p>}
        </div>
      </section>
    </div>
  );
};

export default HomePage;

