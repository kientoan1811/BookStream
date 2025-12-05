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

  // Draft state (what user is editing, not yet applied)
  const [filters, setFilters] = useState({ ...defaultFilters, query: searchParam });
  const [searchDraft, setSearchDraft] = useState(searchParam);
  
  // Applied price range (only updated when user presses Enter)
  const [appliedPriceRange, setAppliedPriceRange] = useState<[number, number]>([0, 500000]);
  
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
    const newRange: [number, number] = [
      filtersState.data?.minPrice ?? 0,
      filtersState.data?.maxPrice ?? 500000,
    ];
    setFilters((prev) => ({ ...prev, priceRange: newRange }));
    setAppliedPriceRange(newRange);
  }, [filtersState.data]);

  // Build query params for API - use appliedPriceRange instead of filters.priceRange
  const booksState = useAsyncData(
    () => {
      // Debug log to help trace publisher filter issues in the browser console
      // (temporary - can be removed after verification)
      // eslint-disable-next-line no-console
      console.debug('[Categories] Fetching books with params:', {
        categories: filters.categories,
        publishers: filters.publishers,
        minPrice: appliedPriceRange[0],
        maxPrice: appliedPriceRange[1],
        minRating: filters.minRating,
        search: filters.query,
        sort,
        page,
      });

      return apiClient.getBooks({
        categories: filters.categories.length > 0 ? filters.categories : undefined,
        publishers: filters.publishers.length > 0 ? filters.publishers : undefined,
        minPrice: appliedPriceRange[0],
        maxPrice: appliedPriceRange[1],
        minRating: filters.minRating || undefined,
        search: filters.query || undefined,
        sort,
        page,
        pageSize: 12,
      });
    },
    [filters.categories, filters.publishers, filters.minRating, filters.query, appliedPriceRange, sort, page]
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
    <div className="category-layout">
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
        onSubmitPriceRange={() => {
          setAppliedPriceRange(filters.priceRange);
          setPage(1);
        }}
      />
      <section className="category-main">
        <div className="category-header">
          <div className="category-header-info">
            <h2>All Books ({booksState.data.total})</h2>
          </div>
          <select className="category-sort-select" value={sort} onChange={(event) => setSort(event.target.value)}>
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
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage((prev) => Math.max(1, prev - 1))}>
            Previous
          </button>
          <span className="pagination-info">
            Page {page} of {totalPages}
          </span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}>
            Next
          </button>
        </div>
      </section>
    </div>
  );
};

export default CategoriesPage;
