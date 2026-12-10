import { zodResolver } from '@hookform/resolvers/zod';
import { Armchair } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  addSeatsSchema,
  type AddSeatsFormValues,
} from '../../schemas/event.schema';
import type { EventItem } from '../../types/event.types';

interface AddSeatsModalProps {
  event: EventItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (eventId: string, seats: number) => Promise<void> | void;
}

export function AddSeatsModal({
  event,
  isSubmitting,
  onClose,
  onConfirm,
}: AddSeatsModalProps) {
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<AddSeatsFormValues>({
    resolver: zodResolver(addSeatsSchema),
    defaultValues: { seats: 25 },
  });

  if (!event) {
    return null;
  }

  const rawSeats = Number(watch('seats'));
  const added =
    Number.isInteger(rawSeats) && rawSeats > 0 ? rawSeats : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4"
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 pb-4 mb-4 border-b border-outline-variant">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Capacity Adjustment
            </span>
            <h3
              id="add-seats-modal-title"
              className="text-lg font-headline font-bold text-on-surface mt-0.5"
            >
              Add Seats to {event.name}
            </h3>
          </div>
          <Armchair
            className="w-5 h-5 text-on-surface-variant shrink-0"
            aria-hidden="true"
          />
        </div>

        <form
          onSubmit={handleSubmit((values) => onConfirm(event.id, values.seats))}
          noValidate
          className="space-y-4"
        >
          <div className="flex items-center justify-between p-3.5 rounded-lg bg-surface-container-low">
            <span className="text-xs font-medium text-on-surface-variant">
              Current Available
            </span>
            <span className="text-sm font-headline font-bold text-on-surface tabular-nums">
              {event.availableSeats} / {event.totalSeats}
            </span>
          </div>

          <div>
            <label
              htmlFor="add-seats-input"
              className="block text-xs font-semibold text-on-surface mb-1.5"
            >
              Additional Seats to Release
            </label>
            <input
              id="add-seats-input"
              type="number"
              min="1"
              step="1"
              {...register('seats')}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm font-semibold text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
            />
            {errors.seats && (
              <p className="mt-1 text-xs text-error">{errors.seats.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-lg bg-primary-fixed/40 border border-primary-fixed">
            <span className="text-xs font-semibold text-on-primary-fixed">
              Updated Total Preview
            </span>
            <span className="text-sm font-headline font-extrabold text-primary tabular-nums">
              {event.availableSeats + added} / {event.totalSeats + added} seats
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary-container text-on-primary hover:bg-primary disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? 'Updating...' : 'Confirm Seat Addition'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
