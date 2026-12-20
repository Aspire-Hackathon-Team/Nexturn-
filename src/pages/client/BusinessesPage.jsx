import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useBusinesses, useCategories, useNeighborhoods } from '../../api/customer.ts';
import { useDebounce } from '../../hooks/useDebounce';
import { PK_CITIES } from '../../utils/constants';
import { BusinessCard } from '../../components/client/BusinessCard';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { Button } from '../../components/ui/Button';

const PAGE_SIZE = 12;

/** The filters live in the address, so a search can be shared and the back button works. */
export function BusinessesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const get = (name) => searchParams.get(name) ?? '';
  const category = get('category');
  const page = Number(get('page')) || 1;
  const sortBy = get('ordering') || 'rating';

  const set = (changes) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete('page');
        for (const [name, value] of Object.entries(changes)) {
          if (value) next.set(name, value);
          else next.delete(name);
        }
        return next;
      },
      { replace: true }
    );

  const [query, setQuery] = useState(get('q'));
  const search = useDebounce(query, 300);
  useEffect(() => {
    if (search.trim() !== get('q')) set({ q: search.trim() });
    // Only typing should start a search.
  }, [search]);

  const categories = useCategories();
  const areas = useNeighborhoods(category);
  const serviceTypes = (categories.data ?? [])
    .filter((item) => !category || item.slug === category)
    .flatMap((item) => item.service_types);
  const businesses = useBusinesses({
    search: get('q'),
    category,
    city: get('city'),
    neighborhood: get('area'),
    service_type: get('service_type'),
    ordering: sortBy,
    page,
    page_size: PAGE_SIZE,
  });

  const resetFilters = () => {
    setQuery('');
    setSearchParams({});
  };
  const hasActiveFilters = ['q', 'category', 'city', 'area', 'service_type'].some(get);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">Explore businesses</h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600">
          Compare live waiting times and book open slots at clinics, hospitals, salons and beauty parlours.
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
              onClick={() => set({ category: '', area: '', service_type: '' })}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
                !category ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Categories
            </button>
            {categories.data?.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => set({ category: cat.slug, area: '', service_type: '' })}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
                  category === cat.slug ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.name}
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
            value={get('city')}
            onChange={(e) => set({ city: e.target.value })}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:border-slate-300 transition-colors"
          >
            <option value="">All cities</option>
            {PK_CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            aria-label="Filter by area"
            value={get('area')}
            onChange={(e) => set({ area: e.target.value })}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:border-slate-300 transition-colors"
          >
            <option value="">All areas</option>
            {areas.data?.map((loc) => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>

          <select
            aria-label="Filter by service type"
            value={get('service_type')}
            onChange={(e) => set({ service_type: e.target.value })}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:border-slate-300 transition-colors"
          >
            <option value="">All service types</option>
            {serviceTypes.map((type) => (
              <option key={type.id} value={type.id}>{type.name}</option>
            ))}
          </select>

          <select
            aria-label="Sort businesses"
            value={sortBy}
            onChange={(e) => set({ ordering: e.target.value })}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 sm:ml-auto hover:border-slate-300 transition-colors"
          >
            <option value="rating">Sort: Highest rated</option>
            <option value="waiting">Sort: Fewest waiting</option>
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

      <QueryState query={businesses}>
        {(data) =>
          data.count === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200">
              <EmptyState
                title="No matching businesses found"
                description="Try removing a filter, or search with a broader word."
                action={<Button variant="secondary" onClick={resetFilters}>Reset all filters</Button>}
              />
            </div>
          ) : (
            <div className="space-y-6">
              <p className="text-xs font-medium text-slate-500 tabular-nums">
                {data.count} {data.count === 1 ? 'business' : 'businesses'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.results.map((business) => <BusinessCard key={business.slug} business={business} />)}
              </div>
              <Pagination
                page={page}
                totalPages={Math.ceil(data.count / PAGE_SIZE)}
                totalItems={data.count}
                pageSize={PAGE_SIZE}
                onPageChange={(next) => { set({ page: String(next) }); window.scrollTo(0, 0); }}
              />
            </div>
          )
        }
      </QueryState>
    </div>
  );
}
