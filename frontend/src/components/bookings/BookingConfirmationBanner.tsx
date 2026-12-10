import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { BookingItem } from '../../types/booking.types';
import { formatCurrency } from '../../utils/format';

export function BookingConfirmationBanner({
  booking,
}: {
  booking: BookingItem;
}) {
  return (
    <div
      role="status"
      className="bg-tertiary-fixed/40 border border-tertiary-fixed-dim rounded-xl p-5 flex items-start gap-3.5"
    >
      <CheckCircle2
        className="w-5 h-5 text-tertiary shrink-0 mt-0.5"
        aria-hidden="true"
      />
      <div className="space-y-1.5">
        <p className="text-sm font-headline font-bold text-on-tertiary-fixed">
          Booking Confirmed — #{booking.bookingReference}
        </p>
        <p className="text-xs text-on-tertiary-fixed-variant font-medium">
          {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} for{' '}
          {booking.event.name} · {formatCurrency(booking.totalPrice)}
        </p>
        <Link
          to="/bookings"
          className="inline-flex items-center gap-1 text-xs font-semibold text-tertiary hover:underline pt-1"
        >
          <span>View My Bookings</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
