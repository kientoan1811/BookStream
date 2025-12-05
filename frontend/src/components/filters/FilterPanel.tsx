interface FilterPanelProps {
  filters: {
    categories: string[];
    priceRange: [number, number];
    publishers: string[];
    minRating: number;
    query: string;
  };
  searchDraft: string;
  availableCategories: string[];
  availablePublishers: string[];
  priceRangeLimit: [number, number];
  onChange: (filters: FilterPanelProps['filters']) => void;
  onSearchDraftChange: (value: string) => void;
  onSubmitSearch: () => void;
  onSubmitPriceRange: () => void;
}

const ratingOptions = [5, 4, 3, 0];

const FilterPanel = ({
  filters,
  searchDraft,
  availableCategories,
  availablePublishers,
  priceRangeLimit,
  onChange,
  onSearchDraftChange,
  onSubmitSearch,
  onSubmitPriceRange,
}: FilterPanelProps) => {
  const toggleCategory = (value: string) => {
    const selected = filters.categories.includes(value)
      ? filters.categories.filter((item) => item !== value)
      : [...filters.categories, value];
    onChange({ ...filters, categories: selected });
  };

  const togglePublisher = (value: string) => {
    const selected = filters.publishers.includes(value)
      ? filters.publishers.filter((item) => item !== value)
      : [...filters.publishers, value];
    onChange({ ...filters, publishers: selected });
  };

  return (
    <aside className="filter-panel">
      <h3 className="filter-panel-title">Filters</h3>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmitSearch();
        }}
        className="filter-search-form"
      >
        <label>
          <span className="filter-search-label">Search</span>
          <input
            className="filter-search-input"
            value={searchDraft}
            onChange={(event) => onSearchDraftChange(event.target.value)}
            placeholder="Type then press Enter"
          />
        </label>
        <button type="submit" className="filter-search-btn">
          Search
        </button>
      </form>

      <div className="filter-section">
        <h4 className="filter-section-title">Categories</h4>
        <div className="filter-options">
          {availableCategories.map((category) => (
            <label key={category} className="filter-option">
              <input
                type="checkbox"
                checked={filters.categories.includes(category)}
                onChange={() => toggleCategory(category)}
              />
              {category}
            </label>
          ))}
        </div>
      </div>

      <div className="filter-section">
        <h4 className="filter-section-title">Price Range</h4>
        <div className="filter-price-inputs">
          <input
            type="number"
            className="filter-price-input"
            value={filters.priceRange[0]}
            min={priceRangeLimit[0]}
            max={priceRangeLimit[1]}
            onChange={(event) => onChange({ ...filters, priceRange: [Number(event.target.value), filters.priceRange[1]] })}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                onSubmitPriceRange();
              }
            }}
          />
          <span style={{ color: '#94a3b8' }}>–</span>
          <input
            type="number"
            className="filter-price-input"
            value={filters.priceRange[1]}
            min={priceRangeLimit[0]}
            max={priceRangeLimit[1]}
            onChange={(event) => onChange({ ...filters, priceRange: [filters.priceRange[0], Number(event.target.value)] })}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                onSubmitPriceRange();
              }
            }}
          />
        </div>
        <p className="filter-price-hint">
          Min: {priceRangeLimit[0].toLocaleString()} – Max: {priceRangeLimit[1].toLocaleString()} (Press Enter to apply)
        </p>
      </div>

      <div className="filter-section">
        <h4 className="filter-section-title">Publishers</h4>
        <div className="filter-options">
          {availablePublishers.map((publisher) => (
            <label key={publisher} className="filter-option">
              <input
                type="checkbox"
                checked={filters.publishers.includes(publisher)}
                onChange={() => togglePublisher(publisher)}
              />
              {publisher}
            </label>
          ))}
        </div>
      </div>

      <div className="filter-section">
        <h4 className="filter-section-title">Customer Rating</h4>
        <div className="filter-options">
          {ratingOptions.map((rating) => (
            <label key={rating} className="filter-option">
              <input
                type="radio"
                checked={filters.minRating === rating}
                onChange={() => onChange({ ...filters, minRating: rating })}
              />
              {rating ? `${rating}+ stars` : 'All ratings'}
            </label>
          ))}
        </div>
      </div>
    </aside>
  );
};

export default FilterPanel;
