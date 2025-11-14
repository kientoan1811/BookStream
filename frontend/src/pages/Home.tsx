import BookCard from '../components/cards/BookCard';
import CategoryCard from '../components/cards/CategoryCard';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';

const HomePage = () => {
  const { data, loading, error } = useAsyncData(() => apiClient.getHome(), []);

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
          <span className="badge">Powered by MySQL insights</span>
          <h1>{hero ? hero.title : 'Discover Vietnamese Literature'}</h1>
          <p className="hero-subtitle">
            {hero
              ? `Top rated pick • ${hero.reviewCount} verified reviews`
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
    </div>
  );
};

export default HomePage;
