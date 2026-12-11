import { MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { BookingItem } from '../../types/booking.types';
import {
  formatCurrency,
  formatEventDate,
  formatShortDate,
  handleEventImageError,
  isPastDate,
} from '../../utils/format';

interface BookingCardProps {
  booking: BookingItem;
  onRequestCancel: (booking: BookingItem) => void;
}

export function BookingCard({ booking, onRequestCancel }: BookingCardProps) {
  const eventEnded = isPastDate(booking.event.eventDate);
  const canCancel = booking.status === 'CONFIRMED' && !eventEnded;

  const statusConfig =
    booking.status === 'CANCELLED'
      ? {
          label: 'CANCELLED',
          badgeClass: 'bg-error-container text-on-error-container',
          dotClass: 'bg-error',
        }
      : eventEnded
        ? {
            label: 'ATTENDED',
            badgeClass: 'bg-secondary-container text-on-secondary-container',
            dotClass: 'bg-secondary',
          }
        : {
            label: 'CONFIRMED',
            badgeClass: 'bg-tertiary-fixed text-on-tertiary-fixed',
            dotClass: 'bg-tertiary',
          };

  return (
    <article
      className={`bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col md:flex-row gap-6 transition-colors ${
        booking.status === 'CANCELLED' ? 'opacity-85' : ''
      }`}
    >
      <Link
        to={`/events/${booking.event.id}`}
        className="w-full md:w-64 aspect-video rounded-lg overflow-hidden shrink-0 bg-surface-container"
      >
        <img
          src={booking.event.imageUrl}
          alt={booking.event.name}
          onError={(e) => handleEventImageError(e, booking.event.category)}
          className={`w-full h-full object-cover ${
            booking.status === 'CANCELLED' ? 'grayscale-[30%]' : ''
          }`}
        />
      </Link>

      <div className="flex-1 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide bg-primary-fixed text-on-primary-fixed-variant">
                {booking.event.category}
              </span>
              <span className="text-xs font-mono font-medium text-on-surface-variant">
                Booking ID: {booking.bookingReference}
              </span>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusConfig.badgeClass}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dotClass}`} />
              {statusConfig.label}
            </span>
          </div>

          <Link
            to={`/events/${booking.event.id}`}
            className="font-headline text-xl font-bold text-on-surface hover:text-primary transition-colors inline-block mb-1"
          >
            {booking.event.name}
          </Link>

          <p className="text-sm text-on-surface-variant flex items-center gap-1.5">
            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {booking.event.venue} · {formatEventDate(booking.event.eventDate)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 mt-4 border-t border-outline-variant">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-semibold text-on-surface">
              {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
            </span>
            <span className="text-outline-variant">•</span>
            <span className="font-semibold text-on-surface tabular-nums">
              {formatCurrency(booking.totalPrice)} Total
            </span>
            <span className="text-outline-variant hidden sm:inline">•</span>
            <span className="text-on-surface-variant hidden sm:inline">
              Booked {formatShortDate(booking.bookedAt)}
            </span>
          </div>

          {canCancel && (
            <button
              type="button"
              onClick={() => onRequestCancel(booking)}
              className="px-4 py-2 rounded-lg text-sm font-semibold border border-error text-error hover:bg-error-container/30 transition-colors"
            >
              Cancel Booking
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
