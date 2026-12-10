import { AlertTriangle } from 'lucide-react';
import type { EventItem } from '../../types/event.types';

interface DeleteEventModalProps {
  event: EventItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (eventId: string) => void;
}

export function DeleteEventModal({
  event,
  isSubmitting,
  onClose,
  onConfirm,
}: DeleteEventModalProps) {
  if (!event) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-event-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4"
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-start gap-3.5 mb-5">
          <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3
              id="delete-event-title"
              className="font-headline text-lg font-bold text-on-surface"
            >
              Delete event {event.eventCode}?
            </h3>
            <p className="text-sm text-on-surface-variant mt-1">
              You are about to permanently remove{' '}
              <span className="font-semibold text-on-surface">
                {event.name}
              </span>
              . Events with existing bookings cannot be deleted to preserve
              booking history.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-sm font-semibold border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(event.id)}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-error text-on-error hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {isSubmitting ? 'Deleting...' : 'Yes, Delete Event'}
          </button>
        </div>
      </div>
    </div>
  );
}
