import { Plus, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { AddSeatsModal } from '../components/forms/AddSeatsModal';
import { DeleteEventModal } from '../components/forms/DeleteEventModal';
import {
  useAddSeatsMutation,
  useDeleteEventMutation,
} from '../hooks/useEventMutations';
import { useAdminEventsList } from '../hooks/useEvents';
import type { EventItem } from '../types/event.types';
import {
  formatCurrency,
  formatEventDate,
  handleEventImageError,
  isPastDate,
} from '../utils/format';

export function AdminDashboardPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminEventsList({
      page,
      limit: 20,
      sortBy: 'eventDate',
      sortOrder: 'asc',
    });

  const addSeatsMutation = useAddSeatsMutation();
  const deleteEventMutation = useDeleteEventMutation();

  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const events = data?.data ?? [];
  const meta = data?.meta ?? { total: 0, page: 1, limit: 20, totalPages: 1 };

  const handleAddSeats = async (eventId: string, seats: number) => {
    try {
      const updated = await addSeatsMutation.mutateAsync({ eventId, seats });
      setSeatsTarget(null);
      toast.success(
        `Added ${seats} seats to ${updated.name} (${updated.availableSeats} / ${updated.totalSeats} available).`,
      );
    } catch (mutationError: unknown) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : 'Failed to add seats.';
      toast.error(message);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      await deleteEventMutation.mutateAsync(eventId);
      setDeleteTarget(null);
      toast.success('Event deleted successfully.');
    } catch (mutationError: unknown) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : 'Could not delete event.';
      toast.error(message);
    }
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-headline font-extrabold text-on-surface tracking-tight">
            Event Inventory Management
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Create events, update details, manage seat capacity, and protect
            booking integrity.
          </p>
        </div>

        <Link
          to="/admin/events/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold text-sm hover:bg-primary transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create Event</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-4 animate-pulse">
          <div className="h-6 w-48 bg-surface-container rounded" />
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-14 w-full bg-surface-container-low rounded-lg"
            />
          ))}
        </div>
      ) : isError ? (
        <ErrorBanner
          title="Unable to load event inventory"
          error={error}
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      ) : events.length === 0 ? (
        <EmptyState
          title="No events configured yet"
          description="Create your first event to start selling tickets on StagePass."
          action={
            <Link
              to="/admin/events/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Create First Event</span>
            </Link>
          }
        />
      ) : (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-outline-variant flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-headline font-bold text-on-surface">
                Managed Events
              </h2>
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-surface-container text-on-surface-variant">
                {meta.total} Events
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-on-surface-variant">
              <ShieldCheck
                className="w-4 h-4 text-tertiary"
                aria-hidden="true"
              />
              <span>Transactional seat lock protection enabled</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  <th className="py-3.5 pl-6 pr-3">Event</th>
                  <th className="py-3.5 px-3">Category</th>
                  <th className="py-3.5 px-3">Date &amp; Time</th>
                  <th className="py-3.5 px-3">Venue</th>
                  <th className="py-3.5 px-3">Price</th>
                  <th className="py-3.5 px-3 min-w-[170px]">Availability</th>
                  <th className="py-3.5 pl-3 pr-6 text-right">Row Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60 text-sm">
                {events.map((event) => {
                  const availabilityPercent =
                    event.totalSeats > 0
                      ? Math.round(
                          (event.availableSeats / event.totalSeats) * 100,
                        )
                      : 0;
                  const ended = isPastDate(event.eventDate);
                  const soldOut = event.availableSeats === 0;

                  return (
                    <tr
                      key={event.id}
                      className="hover:bg-surface-container-low/40 transition-colors"
                    >
                      <td className="py-4 pl-6 pr-3">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={event.imageUrl}
                            alt={event.name}
                            onError={(e) => handleEventImageError(e, event.category)}
                            className="w-12 h-12 rounded-lg object-cover border border-outline-variant shrink-0"
                          />
                          <div>
                            <div className="font-headline font-bold text-on-surface">
                              {event.name}
                            </div>
                            <div className="text-xs font-mono text-on-surface-variant mt-0.5">
                              {event.eventCode}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-fixed text-on-primary-fixed">
                          {event.category}
                        </span>
                      </td>

                      <td className="py-4 px-3 text-on-surface whitespace-nowrap">
                        <div className="font-medium">
                          {formatEventDate(event.eventDate)}
                        </div>
                        {ended && (
                          <span className="text-xs text-on-surface-variant">
                            Past event
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-3 text-on-surface-variant">
                        {event.venue}
                      </td>

                      <td className="py-4 px-3 font-semibold text-on-surface tabular-nums">
                        {formatCurrency(event.ticketPrice)}
                      </td>

                      <td className="py-4 px-3">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span
                            className={`font-semibold tabular-nums ${
                              soldOut ? 'text-error' : 'text-on-surface'
                            }`}
                          >
                            {event.availableSeats} / {event.totalSeats} seats
                          </span>
                          <span
                            className={`font-medium ${
                              soldOut
                                ? 'text-error'
                                : event.availableSeats <= 15
                                  ? 'text-amber-700'
                                  : 'text-tertiary'
                            }`}
                          >
                            {soldOut
                              ? 'Sold Out'
                              : event.availableSeats <= 15
                                ? 'Low Stock'
                                : 'Available'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              soldOut
                                ? 'bg-error'
                                : 'bg-tertiary-container'
                            }`}
                            style={{ width: `${availabilityPercent}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-4 pl-3 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSeatsTarget(event)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-primary-fixed text-on-primary-fixed hover:bg-primary-fixed-dim transition-colors"
                          >
                            Add Seats
                          </button>
                          <Link
                            to={`/admin/events/${event.id}/edit`}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(event)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-error hover:bg-error-container/60 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="px-6 py-4 border-t border-outline-variant flex items-center justify-between text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-outline-variant disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-on-surface-variant">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-outline-variant disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </section>
      )}

      <AddSeatsModal
        key={seatsTarget?.id ?? 'none'}
        event={seatsTarget}
        isSubmitting={addSeatsMutation.isPending}
        onClose={() => setSeatsTarget(null)}
        onConfirm={handleAddSeats}
      />

      <DeleteEventModal
        event={deleteTarget}
        isSubmitting={deleteEventMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={(id) => void handleDeleteEvent(id)}
      />
    </div>
  );
}
