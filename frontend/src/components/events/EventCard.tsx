import { Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventItem } from '../../types/event.types';
import {
  formatCurrency,
  formatEventDate,
  getCategoryLabel,
  handleEventImageError,
  isPastDate,
} from '../../utils/format';

function getAvailabilityBadge(availableSeats: number, eventDate: string) {
  if (isPastDate(eventDate)) {
    return {
      label: 'Event Ended',
      className: 'bg-secondary-container text-on-secondary-container',
    };
  }
  if (availableSeats === 0) {
    return {
      label: 'Sold Out',
      className: 'bg-error-container text-on-error-container',
    };
  }
  if (availableSeats <= 15) {
    return {
      label: `${availableSeats} seats left`,
      className: 'bg-amber-100 text-amber-900',
    };
  }
  return {
    label: `${availableSeats} seats left`,
    className: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
  };
}

export function EventCard({ event }: { event: EventItem }) {
  const badge = getAvailabilityBadge(event.availableSeats, event.eventDate);

  return (
    <article className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col hover:border-primary/50 transition-colors duration-150">
      <div className="aspect-video w-full overflow-hidden bg-surface-container">
        <img
          src={event.imageUrl}
          alt={event.name}
          onError={(e) => handleEventImageError(e, event.category)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-primary-fixed text-on-primary-fixed-variant">
            {getCategoryLabel(event.category)}
          </span>
          <span className="text-xs font-mono font-medium text-on-surface-variant">
            {event.eventCode}
          </span>
        </div>

        <h2 className="font-headline font-bold text-lg text-on-surface leading-snug mb-3">
          {event.name}
        </h2>

        <div className="space-y-1.5 text-sm text-on-surface-variant mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-outline shrink-0" aria-hidden="true" />
            <span>{formatEventDate(event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-outline shrink-0" aria-hidden="true" />
            <span>{event.venue}</span>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-outline-variant flex items-center justify-between gap-3">
          <div>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold mb-1 ${badge.className}`}
            >
              {badge.label}
            </span>
            <div className="font-headline font-bold text-lg text-on-surface tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </div>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary-container text-on-primary hover:bg-primary transition-colors"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
