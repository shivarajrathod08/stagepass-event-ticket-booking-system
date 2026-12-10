import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  eventFormSchema,
  type EventFormValues,
} from '../../schemas/event.schema';

interface EventFormProps {
  defaultValues?: Partial<EventFormValues>;
  submitLabel: string;
  isSubmitting: boolean;
  serverError?: string | null;
  onSubmit: (values: EventFormValues) => Promise<void> | void;
  onCancel: () => void;
}

export function EventForm({
  defaultValues,
  submitLabel,
  isSubmitting,
  serverError,
  onSubmit,
  onCancel,
}: EventFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode: defaultValues?.eventCode ?? '',
      name: defaultValues?.name ?? '',
      venue: defaultValues?.venue ?? '',
      category: defaultValues?.category ?? 'CONCERT',
      eventDate: defaultValues?.eventDate ?? '',
      ticketPrice: defaultValues?.ticketPrice ?? 0,
      totalSeats: defaultValues?.totalSeats ?? 100,
      imageUrl:
        defaultValues?.imageUrl ?? '/images/events/concert-midnight-echoes.jpg',
      description: defaultValues?.description ?? '',
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-5"
    >
      {serverError && (
        <div
          role="alert"
          className="rounded-lg bg-error-container/70 border border-error/30 px-4 py-3 text-sm text-on-error-container font-medium"
        >
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="eventCode"
            className="block text-xs font-semibold text-on-surface mb-1.5"
          >
            Event Code
          </label>
          <input
            id="eventCode"
            type="text"
            placeholder="e.g. EVT-1042"
            {...register('eventCode')}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
          />
          {errors.eventCode && (
            <p className="mt-1 text-xs text-error">
              {errors.eventCode.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="category"
            className="block text-xs font-semibold text-on-surface mb-1.5"
          >
            Category
          </label>
          <select
            id="category"
            {...register('category')}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
          >
            <option value="CONCERT">CONCERT</option>
            <option value="CONFERENCE">CONFERENCE</option>
            <option value="SPORTS">SPORTS</option>
            <option value="THEATRE">THEATRE</option>
          </select>
          {errors.category && (
            <p className="mt-1 text-xs text-error">{errors.category.message}</p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="name"
          className="block text-xs font-semibold text-on-surface mb-1.5"
        >
          Event Name
        </label>
        <input
          id="name"
          type="text"
          placeholder="Midnight Echoes World Tour"
          {...register('name')}
          className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
        />
        {errors.name && (
          <p className="mt-1 text-xs text-error">{errors.name.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="venue"
            className="block text-xs font-semibold text-on-surface mb-1.5"
          >
            Venue
          </label>
          <input
            id="venue"
            type="text"
            placeholder="Madison Square Garden, New York"
            {...register('venue')}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
          />
          {errors.venue && (
            <p className="mt-1 text-xs text-error">{errors.venue.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="eventDate"
            className="block text-xs font-semibold text-on-surface mb-1.5"
          >
            Date &amp; Time
          </label>
          <input
            id="eventDate"
            type="datetime-local"
            {...register('eventDate')}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
          />
          {errors.eventDate && (
            <p className="mt-1 text-xs text-error">
              {errors.eventDate.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="ticketPrice"
            className="block text-xs font-semibold text-on-surface mb-1.5"
          >
            Ticket Price ($)
          </label>
          <input
            id="ticketPrice"
            type="number"
            step="0.01"
            min="0"
            {...register('ticketPrice')}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
          />
          {errors.ticketPrice && (
            <p className="mt-1 text-xs text-error">
              {errors.ticketPrice.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="totalSeats"
            className="block text-xs font-semibold text-on-surface mb-1.5"
          >
            Total Seats
          </label>
          <input
            id="totalSeats"
            type="number"
            min="1"
            step="1"
            {...register('totalSeats')}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
          />
          {errors.totalSeats && (
            <p className="mt-1 text-xs text-error">
              {errors.totalSeats.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="imageUrl"
          className="block text-xs font-semibold text-on-surface mb-1.5"
        >
          Image URL
        </label>
        <input
          id="imageUrl"
          type="text"
          placeholder="/images/events/concert-midnight-echoes.jpg"
          {...register('imageUrl')}
          className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
        />
        {errors.imageUrl && (
          <p className="mt-1 text-xs text-error">{errors.imageUrl.message}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-xs font-semibold text-on-surface mb-1.5"
        >
          Description
        </label>
        <textarea
          id="description"
          rows={4}
          placeholder="Describe the event program, doors open time, and venue details..."
          {...register('description')}
          className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20"
        />
        {errors.description && (
          <p className="mt-1 text-xs text-error">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="pt-2 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-4 py-2.5 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface-container-low transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary disabled:opacity-60 transition-colors"
        >
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
