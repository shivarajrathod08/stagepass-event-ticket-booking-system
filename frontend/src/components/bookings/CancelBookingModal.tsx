import { AlertTriangle, Info } from 'lucide-react';
import type { BookingItem } from '../../types/booking.types';
import { formatEventDate } from '../../utils/format';

interface CancelBookingModalProps {
  booking: BookingItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (bookingId: string) => void;
}

export function CancelBookingModal({
  booking,
  isSubmitting,
  onClose,
  onConfirm,
}: CancelBookingModalProps) {
  if (!booking) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4"
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-start gap-3.5 mb-4">
          <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3
              id="cancel-modal-title"
              className="font-headline text-lg font-bold text-on-surface"
            >
              Cancel this booking?
            </h3>
            <p className="text-sm font-medium text-on-surface-variant mt-1">
              {booking.event.name} · {formatEventDate(booking.event.eventDate)}
            </p>
          </div>
        </div>

        <div className="bg-surface-container-low border border-outline-variant rounded-lg px-4 py-3 mb-6">
          <p className="text-sm text-on-surface flex items-center gap-2">
            <Info className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span>
              {booking.tickets}{' '}
              {booking.tickets === 1 ? 'seat' : 'seats'} will be immediately
              restored to availability
            </span>
          </p>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-sm font-semibold border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors disabled:opacity-50"
          >
            Keep Booking
          </button>
          <button
            type="button"
            onClick={() => onConfirm(booking.id)}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-error text-on-error hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {isSubmitting ? 'Cancelling...' : 'Yes, Cancel Booking'}
          </button>
        </div>
      </div>
    </div>
  );
}
