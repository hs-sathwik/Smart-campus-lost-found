import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { fetchCategories, fetchPublicItems } from '../services/itemService.js';
import { useDebounce } from '../hooks/useDebounce.js';
import {
  extractUniqueLocations,
  filterItems,
  sortItems,
} from '../utils/functional.js';
import {
  DATE_RANGE_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
} from '../utils/constants.js';
import ItemCard from '../components/ItemCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

export default function BrowseItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [itemType, setItemType] = useState(searchParams.get('type') || 'all');
  const [categoryId, setCategoryId] = useState('all');
  const [location, setLocation] = useState('all');
  const [dateRange, setDateRange] = useState('all');
  const [status, setStatus] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const debouncedSearch = useDebounce(searchInput, 200);

  useEffect(() => {
    Promise.all([fetchPublicItems({ includeRecovered: true }), fetchCategories()])
      .then(([itemsData, catsData]) => {
        setItems(itemsData || []);
        setCategories(catsData || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const locations = useMemo(() => extractUniqueLocations(items), [items]);

  // Pure functional filtering and sorting pipeline
  const filteredAndSorted = useMemo(() => {
    const filtered = filterItems(items, {
      searchQuery: debouncedSearch,
      categoryId,
      itemType,
      location,
      dateRange,
      status,
    });
    return sortItems(filtered, sortBy);
  }, [items, debouncedSearch, categoryId, itemType, location, dateRange, status, sortBy]);

  const handleResetFilters = () => {
    setSearchInput('');
    setItemType('all');
    setCategoryId('all');
    setLocation('all');
    setDateRange('all');
    setStatus('all');
    setSortBy('newest');
    setSearchParams({});
  };

  const hasActiveFilters =
    searchInput ||
    itemType !== 'all' ||
    categoryId !== 'all' ||
    location !== 'all' ||
    dateRange !== 'all' ||
    status !== 'all';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Browse Campus Lost &amp; Found
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search approved items by name, category, location, date, or status.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/report-lost" className="btn-secondary py-2 text-xs">
            Report Lost
          </Link>
          <Link to="/report-found" className="btn-primary py-2 text-xs">
            Report Found
          </Link>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="card-surface mb-8 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search item name, description, or location..."
              className="input-field pl-10"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={itemType}
              onChange={(e) => setItemType(e.target.value)}
              className="input-field"
              aria-label="Filter by lost or found"
            >
              <option value="all">Lost &amp; Found</option>
              <option value="lost">Lost Only</option>
              <option value="found">Found Only</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="input-field"
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field"
              aria-label="Sort results"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Refine:</span>
          </div>

          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 focus:border-campus-500 focus:outline-none"
            aria-label="Filter by campus location"
          >
            <option value="all">All Campus Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 focus:border-campus-500 focus:outline-none"
            aria-label="Filter by date range"
          >
            {DATE_RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 focus:border-campus-500 focus:outline-none"
            aria-label="Filter by recovery status"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="ml-auto flex items-center gap-3">
            <span className="text-xs font-medium text-slate-500">
              Showing {filteredAndSorted.length} {filteredAndSorted.length === 1 ? 'item' : 'items'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-campus-600 hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <LoadingSpinner label="Searching campus inventory..." />
      ) : filteredAndSorted.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAndSorted.map((item) => (
            <ItemCard key={item.id} item={item} showStatus />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Filter}
          title="No matching campus items found"
          description="Try broadening your search keywords or clearing location and date filters."
          action={
            hasActiveFilters ? (
              <button type="button" onClick={handleResetFilters} className="btn-secondary">
                Clear All Filters
              </button>
            ) : (
              <Link to="/report-lost" className="btn-primary">
                Report Missing Item
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
