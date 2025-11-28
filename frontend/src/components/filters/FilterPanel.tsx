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
    <aside className="panel" style={{ minWidth: 260 }}>
      <h3>Filters</h3>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmitSearch();
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}
      >
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          Search
          <input
            value={searchDraft}
            onChange={(event) => onSearchDraftChange(event.target.value)}
            placeholder="Type then press Enter"
          />
        </label>
        <button type="submit" className="btn btn-secondary" style={{ alignSelf: 'flex-start' }}>
          Search
        </button>
      </form>

      <div style={{ marginTop: 20 }}>
        <h4>Categories</h4>
        {availableCategories.map((category) => (
          <label key={category} style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
            <input
              type="checkbox"
              checked={filters.categories.includes(category)}
              onChange={() => toggleCategory(category)}
            />
            {category}
          </label>
        ))}
      </div>

      <div style={{ marginTop: 20 }}>
        <h4>Price Range</h4>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            type="number"
            value={filters.priceRange[0]}
            min={priceRangeLimit[0]}
            max={priceRangeLimit[1]}
            onChange={(event) => onChange({ ...filters, priceRange: [Number(event.target.value), filters.priceRange[1]] })}
            style={{ width: '50%' }}
          />
          <input
            type="number"
            value={filters.priceRange[1]}
            min={priceRangeLimit[0]}
            max={priceRangeLimit[1]}
            onChange={(event) => onChange({ ...filters, priceRange: [filters.priceRange[0], Number(event.target.value)] })}
            style={{ width: '50%' }}
          />
        </div>
        <small style={{ color: '#94a3b8' }}>
          Min: {priceRangeLimit[0]} – Max: {priceRangeLimit[1]}
        </small>
      </div>

      <div style={{ marginTop: 20 }}>
        <h4>Publishers</h4>
        {availablePublishers.map((publisher) => (
          <label key={publisher} style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
            <input
              type="checkbox"
              checked={filters.publishers.includes(publisher)}
              onChange={() => togglePublisher(publisher)}
            />
            {publisher}
          </label>
        ))}
      </div>

      <div style={{ marginTop: 20 }}>
        <h4>Customer Rating</h4>
        {ratingOptions.map((rating) => (
          <label key={rating} style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
            <input
              type="radio"
              checked={filters.minRating === rating}
              onChange={() => onChange({ ...filters, minRating: rating })}
            />
            {rating ? `${rating}+ stars` : 'All ratings'}
          </label>
        ))}
      </div>
    </aside>
  );
};

export default FilterPanel;
