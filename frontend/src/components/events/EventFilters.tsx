import { Search } from 'lucide-react';
import type { EventCategory, EventSearchParams } from '../../types/event.types';

interface EventFiltersProps {
  filters: EventSearchParams;
  totalCount: number;
  isFetching: boolean;
  onChange: (next: Partial<EventSearchParams>) => void;
  onClear: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: EventCategory | ''; label: string }> = [
  { value: '', label: 'All Events' },
  { value: 'CONCERT', label: 'Concerts' },
  { value: 'CONFERENCE', label: 'Tech Conferences' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'THEATRE', label: 'Theatre' },
];

export function EventFilters({
  filters,
  totalCount,
  isFetching,
  onChange,
  onClear,
}: EventFiltersProps) {
  const activeCategory = filters.category ?? '';

  return (
    <div className="mt-8 bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
        <div className="lg:col-span-4">
          <label
            htmlFor="search-events-input"
            className="block text-xs font-semibold text-on-surface-variant mb-1.5"
          >
            Search Events or Venues
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="search-events-input"
              type="text"
              value={filters.q ?? ''}
              onChange={(e) => onChange({ q: e.target.value, page: 1 })}
              placeholder="e.g. Midnight Echoes, Madison Square Garden..."
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-surface border border-outline-variant rounded-lg text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
            />
          </div>
        </div>

        <div className="lg:col-span-4 grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="filter-date-from"
              className="block text-xs font-semibold text-on-surface-variant mb-1.5"
            >
              From Date
            </label>
            <input
              id="filter-date-from"
              type="date"
              value={filters.dateFrom ?? ''}
              onChange={(e) => onChange({ dateFrom: e.target.value, page: 1 })}
              className="w-full px-3 py-2.5 text-sm bg-surface border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
            />
          </div>
          <div>
            <label
              htmlFor="filter-date-to"
              className="block text-xs font-semibold text-on-surface-variant mb-1.5"
            >
              To Date
            </label>
            <input
              id="filter-date-to"
              type="date"
              value={filters.dateTo ?? ''}
              onChange={(e) => onChange({ dateTo: e.target.value, page: 1 })}
              className="w-full px-3 py-2.5 text-sm bg-surface border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
            />
          </div>
        </div>

        <div className="lg:col-span-3 grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="filter-price-min"
              className="block text-xs font-semibold text-on-surface-variant mb-1.5"
            >
              Min Price ($)
            </label>
            <input
              id="filter-price-min"
              type="number"
              min="0"
              value={filters.minPrice ?? ''}
              onChange={(e) => onChange({ minPrice: e.target.value, page: 1 })}
              placeholder="0"
              className="w-full px-3 py-2.5 text-sm bg-surface border border-outline-variant rounded-lg text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
            />
          </div>
          <div>
            <label
              htmlFor="filter-price-max"
              className="block text-xs font-semibold text-on-surface-variant mb-1.5"
            >
              Max Price ($)
            </label>
            <input
              id="filter-price-max"
              type="number"
              min="0"
              value={filters.maxPrice ?? ''}
              onChange={(e) => onChange({ maxPrice: e.target.value, page: 1 })}
              placeholder="500"
              className="w-full px-3 py-2.5 text-sm bg-surface border border-outline-variant rounded-lg text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
            />
          </div>
        </div>

        <div className="lg:col-span-1 flex justify-end">
          <button
            type="button"
            onClick={onClear}
            className="w-full lg:w-auto px-3 py-2.5 text-xs font-semibold text-on-surface-variant hover:text-primary border border-outline-variant rounded-lg hover:bg-surface-container-low transition-colors whitespace-nowrap"
          >
            Clear Filters
          </button>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-outline-variant flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter by category"
          className="flex flex-wrap items-center gap-2"
        >
          {CATEGORY_OPTIONS.map((option) => {
            const selected = activeCategory === option.value;
            return (
              <button
                key={option.label}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange({ category: option.value, page: 1 })}
                className={
                  selected
                    ? 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-primary-container text-on-primary transition-colors'
                    : 'px-3.5 py-1.5 rounded-full text-xs font-medium bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors'
                }
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs font-medium text-on-surface-variant">
          {isFetching ? (
            <span>Updating results...</span>
          ) : (
            <>
              Showing{' '}
              <span className="font-semibold text-on-surface">
                {totalCount}
              </span>{' '}
              upcoming {totalCount === 1 ? 'event' : 'events'}
            </>
          )}
        </p>
      </div>
    </div>
  );
}
