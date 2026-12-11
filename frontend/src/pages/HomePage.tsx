import { ChevronLeft, ChevronRight, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { EventCardGridSkeleton } from '../components/common/LoadingSkeleton';
import { EventCard } from '../components/events/EventCard';
import { EventFilters } from '../components/events/EventFilters';
import { useEventsList } from '../hooks/useEvents';
import type { EventSearchParams } from '../types/event.types';

const INITIAL_FILTERS: EventSearchParams = {
  q: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
  page: 1,
  limit: 9,
  sortBy: 'eventDate',
  sortOrder: 'asc',
};

export function HomePage() {
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(filters.q ?? '');
    }, 250);
    return () => window.clearTimeout(timer);
  }, [filters.q]);

  const queryParams: EventSearchParams = {
    ...filters,
    q: debouncedQuery,
  };

  const minPriceValue =
    filters.minPrice !== '' ? Number(filters.minPrice) : null;
  const maxPriceValue =
    filters.maxPrice !== '' ? Number(filters.maxPrice) : null;

  const hasNegativePrice =
    (minPriceValue !== null &&
      (Number.isNaN(minPriceValue) || minPriceValue < 0)) ||
    (maxPriceValue !== null &&
      (Number.isNaN(maxPriceValue) || maxPriceValue < 0));

  const hasInvalidPriceRange =
    !hasNegativePrice &&
    minPriceValue !== null &&
    maxPriceValue !== null &&
    minPriceValue > maxPriceValue;

  const hasInvalidDateRange =
    Boolean(filters.dateFrom) &&
    Boolean(filters.dateTo) &&
    String(filters.dateFrom) > String(filters.dateTo);

  const filterValidationError = hasNegativePrice
    ? 'Price filters cannot be negative.'
    : hasInvalidDateRange
      ? 'Start date cannot be after end date.'
      : hasInvalidPriceRange
        ? 'Minimum price cannot exceed maximum price.'
        : null;

  const { data, isLoading, isFetching, isError, error, refetch } =
    useEventsList(queryParams, !filterValidationError);

  const handleFilterChange = (next: Partial<EventSearchParams>) => {
    setFilters((prev) => ({ ...prev, ...next }));
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setDebouncedQuery('');
  };

  const events = data?.data ?? [];
  const meta = data?.meta ?? { total: 0, page: 1, limit: 9, totalPages: 1 };

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary-fixed text-on-primary-fixed-variant mb-4">
            <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Live Events &amp; Experiences</span>
          </span>
          <h1 className="font-headline font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-on-surface leading-tight">
            Discover unforgettable live experiences
          </h1>
          <p className="mt-3 text-base sm:text-lg text-on-surface-variant max-w-2xl">
            Browse concerts, technology conferences, premier sporting finals,
            and acclaimed theatre performances with real-time seat availability.
          </p>
        </div>

        <EventFilters
          filters={filters}
          totalCount={meta.total}
          isFetching={isFetching && !isLoading}
          onChange={handleFilterChange}
          onClear={handleClearFilters}
        />

        {filterValidationError && (
          <div
            role="alert"
            className="mt-4 rounded-lg bg-error-container/70 border border-error/30 px-4 py-2.5 text-sm font-medium text-on-error-container"
          >
            {filterValidationError}
          </div>
        )}
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {isLoading ? (
          <EventCardGridSkeleton />
        ) : isError ? (
          <ErrorBanner
            title="Unable to load upcoming events"
            error={error}
            onRetry={() => void refetch()}
            isRetrying={isFetching}
          />
        ) : events.length === 0 ? (
          <EmptyState
            title="No matching events found"
            description="Try adjusting your search query, category, date range, or price filters."
            action={
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary-container text-on-primary hover:bg-primary transition-colors"
              >
                Reset All Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {meta.totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-10 flex items-center justify-between border-t border-outline-variant pt-6"
              >
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() =>
                    handleFilterChange({ page: Math.max(1, meta.page - 1) })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Previous</span>
                </button>

                <span className="text-sm font-medium text-on-surface-variant">
                  Page{' '}
                  <span className="font-semibold text-on-surface">
                    {meta.page}
                  </span>{' '}
                  of{' '}
                  <span className="font-semibold text-on-surface">
                    {meta.totalPages}
                  </span>
                </span>

                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() =>
                    handleFilterChange({
                      page: Math.min(meta.totalPages, meta.page + 1),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
