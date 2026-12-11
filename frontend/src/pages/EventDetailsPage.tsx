import {
  ArrowLeft,
  Calendar,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  TicketCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BookingConfirmationBanner } from '../components/bookings/BookingConfirmationBanner';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { useAuth } from '../hooks/useAuth';
import { useBookTicketsMutation } from '../hooks/useBookings';
import { useEventDetails } from '../hooks/useEvents';
import { createBookingSchema } from '../schemas/booking.schema';
import { ApiClientError } from '../types/api.types';
import type { BookingItem } from '../types/booking.types';
import {
  calculateTotalAmount,
  formatCurrency,
  formatEventDate,
  handleEventImageError,
  isPastDate,
} from '../utils/format';

export function EventDetailsPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const {
    data: event,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useEventDetails(id);

  const bookMutation = useBookTicketsMutation(id);

  const [tickets, setTickets] = useState<number>(1);
  const [quantityError, setQuantityError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(
    null,
  );
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    crypto.randomUUID(),
  );

  useEffect(() => {
    setTickets(1);
    setQuantityError(null);
    setConfirmedBooking(null);
    setIdempotencyKey(crypto.randomUUID());
  }, [id]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="animate-pulse space-y-6">
          <div className="h-5 w-48 bg-surface-container rounded" />
          <div className="flex flex-col lg:flex-row gap-8">
            <div className="w-full lg:w-[65%] space-y-6">
              <div className="aspect-video bg-surface-container rounded-xl" />
              <div className="h-10 w-2/3 bg-surface-container rounded" />
              <div className="h-32 bg-surface-container-low rounded-xl" />
            </div>
            <div className="w-full lg:w-[35%] h-80 bg-surface-container-lowest border border-outline-variant rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !event) {
    const isNotFound =
      error instanceof ApiClientError && error.statusCode === 404;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-primary"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Discover Events</span>
        </Link>

        {isNotFound ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center">
            <h1 className="font-headline text-2xl font-bold text-on-surface">
              Event Not Found
            </h1>
            <p className="mt-2 text-sm text-on-surface-variant">
              The event you are looking for does not exist or may have been
              removed.
            </p>
            <Link
              to="/"
              className="mt-5 inline-flex px-5 py-2.5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary"
            >
              Browse Upcoming Events
            </Link>
          </div>
        ) : (
          <ErrorBanner
            title="Unable to load event details"
            error={error}
            onRetry={() => void refetch()}
            isRetrying={isFetching}
          />
        )}
      </div>
    );
  }

  const pastEvent = isPastDate(event.eventDate);
  const soldOut = event.availableSeats <= 0;
  const claimedPercent =
    event.totalSeats > 0
      ? Math.min(
          100,
          Math.round(
            ((event.totalSeats - event.availableSeats) / event.totalSeats) *
              100,
          ),
        )
      : 100;

  const isBookingDisabled =
    pastEvent || soldOut || !isAuthenticated || bookMutation.isPending;

  const disabledReason = pastEvent
    ? 'This event has already started or ended. Bookings are closed.'
    : soldOut
      ? 'All seats for this event have been claimed.'
      : !isAuthenticated
        ? 'Sign in to reserve tickets for this event.'
        : null;

  const validateQuantity = (qty: number): boolean => {
    const result = createBookingSchema(event.availableSeats).safeParse({
      tickets: qty,
    });
    if (!result.success) {
      setQuantityError(
        result.error.errors[0]?.message ?? 'Invalid ticket quantity.',
      );
      return false;
    }
    setQuantityError(null);
    return true;
  };

  const handleQuantityChange = (nextQty: number) => {
    setTickets(nextQty);
    if (!Number.isNaN(nextQty)) {
      validateQuantity(nextQty);
    }
  };

  const handleConfirmBooking = async () => {
    if (isBookingDisabled) {
      return;
    }
    if (!validateQuantity(tickets)) {
      return;
    }

    try {
      const booking = await bookMutation.mutateAsync({
        tickets,
        idempotencyKey,
      });
      setConfirmedBooking(booking);
      setTickets(1);
      setQuantityError(null);
      setIdempotencyKey(crypto.randomUUID());
      toast.success(
        `Booking confirmed! Reference #${booking.bookingReference}`,
      );
    } catch (mutationError: unknown) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : 'Could not complete booking.';
      toast.error(message);
    }
  };

  const safeQty = Number.isInteger(tickets) && tickets > 0 ? tickets : 0;
  const estimatedTotal = calculateTotalAmount(event.ticketPrice, safeQty);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex items-center gap-2 text-sm text-on-surface-variant">
          <li>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 font-medium text-on-surface-variant hover:text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Discover Events</span>
            </Link>
          </li>
          <li aria-hidden="true" className="text-outline">
            /
          </li>
          <li className="font-medium text-on-surface truncate">{event.name}</li>
        </ol>
      </nav>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        <div className="w-full lg:w-[65%] space-y-8">
          <div className="aspect-video w-full overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
            <img
              src={event.imageUrl}
              alt={event.name}
              onError={(e) => handleEventImageError(e, event.category)}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-primary-fixed text-on-primary-fixed tracking-wide">
                {event.category}
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-mono font-medium bg-surface-container-low text-on-surface-variant border border-outline-variant">
                {event.eventCode}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-headline font-extrabold tracking-tight text-on-surface">
              {event.name}
            </h1>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-on-surface-variant pt-1">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" aria-hidden="true" />
                <span className="font-medium text-on-surface">
                  {formatEventDate(event.eventDate)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
                <span className="font-medium text-on-surface">
                  {event.venue}
                </span>
              </div>
            </div>
          </div>

          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-3">
              <h2 className="text-xl font-headline font-bold text-on-surface">
                About This Event
              </h2>
              <p className="text-on-surface-variant leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>

            <div className="border-t border-outline-variant pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <TicketCheck
                  className="w-5 h-5 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-on-surface">
                    Instant Digital Reference
                  </p>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Your booking reference is issued immediately and accessible
                    anytime from My Bookings.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="w-5 h-5 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-on-surface">
                    Flexible Pre-Event Cancellation
                  </p>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Cancel confirmed reservations anytime before the event start
                    time to release your seats.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="w-full lg:w-[35%] lg:sticky lg:top-24 space-y-5">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-2xl font-headline font-extrabold text-on-surface tabular-nums">
                  {formatCurrency(event.ticketPrice)}
                </span>{' '}
                <span className="text-sm text-on-surface-variant">
                  per ticket
                </span>
              </div>

              {pastEvent ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-secondary-container text-on-secondary-container">
                  Event Ended
                </span>
              ) : soldOut ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-error-container text-on-error-container">
                  Sold Out
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-tertiary-fixed text-on-tertiary-fixed">
                  <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                  Available
                </span>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium">
                <span
                  className={`font-semibold ${
                    soldOut ? 'text-error' : 'text-tertiary'
                  }`}
                >
                  {event.availableSeats} of {event.totalSeats} seats remaining
                </span>
                <span className="text-on-surface-variant">
                  {claimedPercent}% claimed
                </span>
              </div>
              <div className="w-full h-2 bg-surface-container-low rounded-full overflow-hidden border border-outline-variant/60">
                <div
                  className={`h-full rounded-full ${
                    soldOut ? 'bg-error' : 'bg-tertiary-container'
                  }`}
                  style={{ width: `${claimedPercent}%` }}
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="ticket-quantity-input"
                  className="text-sm font-semibold text-on-surface"
                >
                  Quantity
                </label>
                <span className="text-xs text-on-surface-variant">
                  {event.availableSeats > 0
                    ? `Up to ${event.availableSeats} available`
                    : 'No seats available'}
                </span>
              </div>

              <div className="flex items-center justify-between border border-outline-variant rounded-lg p-1.5 bg-surface-container-lowest">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={tickets <= 1 || pastEvent || soldOut}
                  onClick={() => handleQuantityChange(Math.max(1, tickets - 1))}
                  className="w-10 h-10 flex items-center justify-center rounded-md text-on-surface hover:bg-surface-container-low disabled:opacity-40 transition-colors"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>

                <input
                  id="ticket-quantity-input"
                  type="number"
                  min={1}
                  max={Math.max(1, event.availableSeats)}
                  step={1}
                  disabled={pastEvent || soldOut}
                  value={Number.isNaN(tickets) ? '' : tickets}
                  onChange={(e) =>
                    handleQuantityChange(
                      e.target.value === '' ? 0 : Number(e.target.value),
                    )
                  }
                  className="w-20 text-center border-0 bg-transparent text-base font-headline font-bold text-on-surface tabular-nums focus:ring-0"
                />

                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={
                    pastEvent || soldOut || tickets >= event.availableSeats
                  }
                  onClick={() =>
                    handleQuantityChange(
                      Math.min(event.availableSeats, tickets + 1),
                    )
                  }
                  className="w-10 h-10 flex items-center justify-center rounded-md text-on-surface hover:bg-surface-container-low disabled:opacity-40 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {quantityError && (
                <p role="alert" className="text-xs font-medium text-error">
                  {quantityError}
                </p>
              )}
            </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-lg p-4 flex items-center justify-between">
              <span className="text-sm font-medium text-on-surface-variant">
                {safeQty} × {formatCurrency(event.ticketPrice)}
              </span>
              <span className="text-lg font-headline font-extrabold text-on-surface tabular-nums">
                {formatCurrency(estimatedTotal)}
              </span>
            </div>

            {bookMutation.isError && (
              <div
                role="alert"
                className="rounded-lg bg-error-container/70 border border-error/30 px-3.5 py-2.5 text-xs font-medium text-on-error-container"
              >
                {bookMutation.error instanceof Error
                  ? bookMutation.error.message
                  : 'Booking failed. Please review availability and try again.'}
              </div>
            )}

            <button
              type="button"
              disabled={isBookingDisabled}
              onClick={() => void handleConfirmBooking()}
              className="w-full bg-primary-container hover:bg-primary disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed text-on-primary font-semibold py-3 px-4 rounded-lg transition-colors"
            >
              {bookMutation.isPending
                ? 'Confirming Reservation...'
                : pastEvent
                  ? 'Event Has Ended'
                  : soldOut
                    ? 'Sold Out'
                    : 'Confirm Booking'}
            </button>

            {disabledReason && (
              <div className="text-xs text-center text-on-surface-variant space-y-1.5">
                <p>{disabledReason}</p>
                {!isAuthenticated && !pastEvent && !soldOut && (
                  <Link
                    to="/login"
                    state={{ from: location.pathname }}
                    className="inline-block font-semibold text-primary hover:underline"
                  >
                    Sign in to book tickets
                  </Link>
                )}
              </div>
            )}

            {!disabledReason && (
              <p className="text-xs text-center text-on-surface-variant flex items-center justify-center gap-1.5">
                <ShieldCheck
                  className="w-4 h-4 text-tertiary shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Instant confirmation · Free cancellation before event starts
                </span>
              </p>
            )}
          </div>

          {confirmedBooking && (
            <BookingConfirmationBanner booking={confirmedBooking} />
          )}
        </aside>
      </div>
    </div>
  );
}
