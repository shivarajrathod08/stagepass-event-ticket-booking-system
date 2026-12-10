import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { BookingCard } from '../components/bookings/BookingCard';
import { CancelBookingModal } from '../components/bookings/CancelBookingModal';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { BookingsListSkeleton } from '../components/common/LoadingSkeleton';
import {
  useCancelBookingMutation,
  useMyBookings,
} from '../hooks/useBookings';
import type { BookingItem } from '../types/booking.types';
import { isPastDate } from '../utils/format';

type BookingTab = 'upcoming' | 'past' | 'cancelled';

export function MyBookingsPage() {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useMyBookings(true);
  const cancelMutation = useCancelBookingMutation();

  const [activeTab, setActiveTab] = useState<BookingTab>('upcoming');
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(
    null,
  );

  const categorized = useMemo(() => {
    const all = data ?? [];
    const upcoming: BookingItem[] = [];
    const past: BookingItem[] = [];
    const cancelled: BookingItem[] = [];

    for (const booking of all) {
      if (booking.status === 'CANCELLED') {
        cancelled.push(booking);
      } else if (isPastDate(booking.event.eventDate)) {
        past.push(booking);
      } else {
        upcoming.push(booking);
      }
    }

    return { upcoming, past, cancelled };
  }, [data]);

  const visibleBookings = categorized[activeTab];

  const handleConfirmCancel = async (bookingId: string) => {
    try {
      const cancelled = await cancelMutation.mutateAsync(bookingId);
      setSelectedBooking(null);
      toast.success(
        `Cancelled #${cancelled.bookingReference}. ${cancelled.tickets} seat(s) restored.`,
      );
    } catch (mutationError: unknown) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : 'Failed to cancel booking.';
      toast.error(message);
    }
  };

  const tabs: Array<{ key: BookingTab; label: string; count: number }> = [
    { key: 'upcoming', label: 'Upcoming', count: categorized.upcoming.length },
    { key: 'past', label: 'Past', count: categorized.past.length },
    {
      key: 'cancelled',
      label: 'Cancelled',
      count: categorized.cancelled.length,
    },
  ];

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface">
          My Bookings
        </h1>
        <p className="font-body text-on-surface-variant mt-1.5 text-base">
          Manage your upcoming tickets, review past attendance, and cancel
          eligible reservations.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Booking categories"
        className="flex items-center gap-2 border-b border-outline-variant mb-8"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={
                isActive
                  ? 'px-4 py-3 text-sm font-semibold text-primary border-b-2 border-primary -mb-px transition-colors'
                  : 'px-4 py-3 text-sm font-medium text-on-surface-variant hover:text-on-surface border-b-2 border-transparent -mb-px transition-colors'
              }
            >
              {tab.label} ({tab.count})
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <BookingsListSkeleton />
      ) : isError ? (
        <ErrorBanner
          title="Unable to load your bookings"
          error={error}
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      ) : visibleBookings.length === 0 ? (
        <EmptyState
          title="No bookings found in this category"
          description="When you book tickets for concerts, conferences, sports, or theatre, they will appear here."
          action={
            <Link
              to="/"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors"
            >
              Browse Upcoming Events
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {visibleBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onRequestCancel={(item) => setSelectedBooking(item)}
            />
          ))}
        </div>
      )}

      <CancelBookingModal
        booking={selectedBooking}
        isSubmitting={cancelMutation.isPending}
        onClose={() => setSelectedBooking(null)}
        onConfirm={(bookingId) => void handleConfirmCancel(bookingId)}
      />
    </div>
  );
}
