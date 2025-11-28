import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import BookCard from '../components/cards/BookCard';
import FilterPanel from '../components/filters/FilterPanel';
import { apiClient } from '../services/ApiClient';
import { useAsyncData } from '../hooks/useAsyncData';

const defaultFilters = {
  categories: [] as string[],
  priceRange: [0, 500000] as [number, number],
  publishers: [] as string[],
  minRating: 0,
  query: '',
};

const sortOptions = [
  { label: 'Popularity', value: 'popularity' },
  { label: 'Newest', value: 'newest' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
];

const CategoriesPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const searchParam = new URLSearchParams(location.search).get('search') ?? '';

  const [filters, setFilters] = useState({ ...defaultFilters, query: searchParam });
  const [searchDraft, setSearchDraft] = useState(searchParam);
  const [sort, setSort] = useState(sortOptions[0].value);
  const [page, setPage] = useState(1);
  const filtersState = useAsyncData(() => apiClient.getCatalogFilters(), []);

  useEffect(() => {
    setFilters((prev) => ({ ...prev, query: searchParam }));
    setSearchDraft(searchParam);
    setPage(1);
  }, [searchParam]);

  useEffect(() => {
    if (!filtersState.data) return;
    setFilters((prev) => ({
      ...prev,
      priceRange: [filtersState.data?.minPrice ?? prev.priceRange[0], filtersState.data?.maxPrice ?? prev.priceRange[1]],
    }));
  }, [filtersState.data]);

  const booksState = useAsyncData(
    () =>
      apiClient.getBooks({
        categories: filters.categories,
        publisher: filters.publishers[0],
        minPrice: filters.priceRange[0],
        maxPrice: filters.priceRange[1],
        minRating: filters.minRating || undefined,
        search: filters.query || undefined,
        sort,
        page,
        pageSize: 12,
      }),
    [filters, sort, page]
  );

  if (booksState.loading || !booksState.data) return <p>Loading books...</p>;
  if (booksState.error) return <p>{booksState.error}</p>;

  const pageSize = Math.max(1, booksState.data.pageSize || 12);
  const totalPages = Math.max(1, Math.ceil(booksState.data.total / pageSize));
  const availablePublishers = filtersState.data?.publishers ?? [];
  const availableCategories = filtersState.data?.categories ?? [];
  const minPrice = filtersState.data?.minPrice ?? defaultFilters.priceRange[0];
  const maxPrice = filtersState.data?.maxPrice ?? defaultFilters.priceRange[1];

  return (
    <div style={{ display: 'flex', gap: 40 }}>
      <FilterPanel
        filters={filters}
        searchDraft={searchDraft}
        availableCategories={availableCategories}
        availablePublishers={availablePublishers}
        priceRangeLimit={[minPrice, maxPrice]}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        onSearchDraftChange={setSearchDraft}
        onSubmitSearch={() => {
          setFilters((prev) => ({ ...prev, query: searchDraft }));
          setPage(1);
          const params = new URLSearchParams(location.search);
          if (searchDraft) {
            params.set('search', searchDraft);
          } else {
            params.delete('search');
          }
          navigate(`/categories${params.toString() ? `?${params.toString()}` : ''}`, { replace: true });
        }}
      />
      <section style={{ flex: 1 }}>
        <div className="section-header">
          <div>
            <h2>All Books ({booksState.data.total})</h2>
            <p style={{ color: '#94a3b8', margin: 0 }}>Filter and sort the full catalog in real time.</p>
          </div>
          <select value={sort} onChange={(event) => setSort(event.target.value)} style={{ padding: '10px 16px', borderRadius: 999, border: '1px solid var(--border-color)' }}>
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="card-grid">
          {booksState.data.items.map((book) => (
            <BookCard key={book.productId} book={book} />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 24 }}>
          <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage((prev) => Math.max(1, prev - 1))}>
            Previous
          </button>
          <span>
            Page {page} / {totalPages}
          </span>
          <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}>
            Next
          </button>
        </div>
      </section>
    </div>
  );
};

export default CategoriesPage;
