import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useDebounce } from '../../hooks/useDebounce';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import { BusinessCard } from '../../components/client/BusinessCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';

export function BusinessesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, getQueueSummary } = useNexTurn();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [city, setCity] = useState('all');
  const [location, setLocation] = useState('all');
  const [serviceQuery, setServiceQuery] = useState('all');
  const [sortBy, setSortBy] = useState('rating');

  const debouncedQuery = useDebounce(query, 180);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) setCategory(paramCat);
    const paramQ = searchParams.get('q');
    if (paramQ !== null) setQuery(paramQ);
  }, [searchParams]);

  const cities = useMemo(
    () => Array.from(new Set(state.businesses.map((b) => b.city))).sort(),
    [state.businesses]
  );

  const locations = useMemo(
    () =>
      Array.from(
        new Set(
          state.businesses
            .filter((b) => city === 'all' || b.city === city)
            .map((b) => b.location)
        )
      ).sort(),
    [state.businesses, city]
  );

  const serviceCategories = useMemo(
    () => Array.from(new Set(state.services.map((s) => s.category))).sort(),
    [state.services]
  );

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return state.businesses
      .filter((biz) => {
        if (category !== 'all' && biz.category !== category) return false;
        if (city !== 'all' && biz.city !== city) return false;
        if (location !== 'all' && biz.location !== location) return false;
        if (serviceQuery !== 'all') {
          const hasSvc = state.services.some((s) => s.businessId === biz.id && s.category === serviceQuery && s.active);
          if (!hasSvc) return false;
        }
        if (q) {
          const bizServices = state.services
            .filter((s) => s.businessId === biz.id)
            .map((s) => s.name.toLowerCase())
            .join(' ');
          const haystack = `${biz.name} ${biz.subcategory} ${biz.location} ${biz.city} ${bizServices}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'wait') {
          return getQueueSummary(a.id).nextWaitRange.min - getQueueSummary(b.id).nextWaitRange.min;
        }
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return b.rating - a.rating;
      });
  }, [state.businesses, state.services, category, city, location, serviceQuery, debouncedQuery, sortBy, getQueueSummary]);

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setCity('all');
    setLocation('all');
    setServiceQuery('all');
    setSortBy('rating');
    setSearchParams({});
  };

  const hasActiveFilters = query || category !== 'all' || city !== 'all' || location !== 'all' || serviceQuery !== 'all';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">Explore businesses</h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600">
          Compare live PKT queue wait estimates, PKR pricing, and book open slots across clinics, hospitals, salons, and beauty parlours.
        </p>
      </div>

      {/* Category Segmented Bar + Filters */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 mb-8 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by business name, specialty, or service..."
              aria-label="Search businesses"
              className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 text-sm focus:border-[#1E3A8A] focus:ring-3 focus:ring-[#1E3A8A]/10 outline-none transition-all"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
                category === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Categories
            </button>
            {BUSINESS_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
                  category === cat.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filter by
          </span>

          <select
            aria-label="Filter by city"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setLocation('all');
            }}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:border-slate-300 transition-colors"
          >
            <option value="all">All cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            aria-label="Filter by area"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:border-slate-300 transition-colors"
          >
            <option value="all">All areas</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>

          <select
            aria-label="Filter by service type"
            value={serviceQuery}
            onChange={(e) => setServiceQuery(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:border-slate-300 transition-colors"
          >
            <option value="all">All service types</option>
            {serviceCategories.map((svcCat) => (
              <option key={svcCat} value={svcCat}>{svcCat}</option>
            ))}
          </select>

          <select
            aria-label="Sort businesses"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 sm:ml-auto hover:border-slate-300 transition-colors"
          >
            <option value="rating">Sort: Highest rated</option>
            <option value="wait">Sort: Shortest est. wait</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      <p className="text-xs font-medium text-slate-500 mb-5 tabular-nums">
        Showing {filtered.length} {filtered.length === 1 ? 'business' : 'businesses'}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200">
          <EmptyState
            title="No matching businesses found"
            description="Try removing a neighborhood or service filter, or search with a broader keyword."
            action={<Button variant="secondary" onClick={resetFilters}>Reset all filters</Button>}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((biz) => (
            <BusinessCard key={biz.id} business={biz} />
          ))}
        </div>
      )}
    </div>
  );
}
