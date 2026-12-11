import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { EventForm } from '../components/forms/EventForm';
import { useUpdateEventMutation } from '../hooks/useEventMutations';
import { useEventDetails } from '../hooks/useEvents';
import type { EventFormValues } from '../schemas/event.schema';
import { toDatetimeLocalInput } from '../utils/format';

export function EditEventPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const {
    data: event,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useEventDetails(id);

  const updateMutation = useUpdateEventMutation(id);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (values: EventFormValues) => {
    setServerError(null);
    const parsedDate = new Date(values.eventDate);
    if (Number.isNaN(parsedDate.getTime())) {
      setServerError('Enter a valid event date and time.');
      return;
    }

    try {
      const updated = await updateMutation.mutateAsync({
        ...values,
        eventCode: values.eventCode.trim().toUpperCase(),
        eventDate: parsedDate.toISOString(),
      });
      toast.success(`Updated ${updated.name}`);
      navigate('/admin');
    } catch (mutationError: unknown) {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : 'Failed to update event.';
      setServerError(message);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-primary"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Admin Portal</span>
      </Link>

      <div>
        <h1 className="text-2xl sm:text-3xl font-headline font-extrabold text-on-surface tracking-tight">
          Edit Event
        </h1>
        <p className="mt-1 text-sm text-on-surface-variant">
          Update event details or adjust total capacity safely.
        </p>
      </div>

      {isLoading ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-4 animate-pulse">
          <div className="h-10 bg-surface-container rounded" />
          <div className="h-10 bg-surface-container rounded" />
          <div className="h-28 bg-surface-container-low rounded" />
        </div>
      ) : isError || !event ? (
        <ErrorBanner
          title="Unable to load event for editing"
          error={error}
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      ) : (
        <EventForm
          key={event.id}
          defaultValues={{
            eventCode: event.eventCode,
            name: event.name,
            venue: event.venue,
            category: event.category,
            eventDate: toDatetimeLocalInput(event.eventDate),
            ticketPrice: event.ticketPrice,
            totalSeats: event.totalSeats,
            imageUrl: event.imageUrl,
            description: event.description,
          }}
          submitLabel="Save Changes"
          isSubmitting={updateMutation.isPending}
          serverError={serverError}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/admin')}
        />
      )}
    </div>
  );
}
