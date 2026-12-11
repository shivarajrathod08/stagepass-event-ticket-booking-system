import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { EventForm } from '../components/forms/EventForm';
import { useCreateEventMutation } from '../hooks/useEventMutations';
import type { EventFormValues } from '../schemas/event.schema';

export function CreateEventPage() {
  const navigate = useNavigate();
  const createMutation = useCreateEventMutation();
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (values: EventFormValues) => {
    setServerError(null);
    const parsedDate = new Date(values.eventDate);
    if (Number.isNaN(parsedDate.getTime())) {
      setServerError('Enter a valid event date and time.');
      return;
    }

    try {
      const created = await createMutation.mutateAsync({
        ...values,
        eventCode: values.eventCode.trim().toUpperCase(),
        eventDate: parsedDate.toISOString(),
      });
      toast.success(`Created ${created.name} (${created.eventCode})`);
      navigate('/admin');
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to create event.';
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
          Create New Event
        </h1>
        <p className="mt-1 text-sm text-on-surface-variant">
          Configure event metadata, ticket pricing, and initial seat inventory.
        </p>
      </div>

      <EventForm
        submitLabel="Create Event"
        isSubmitting={createMutation.isPending}
        serverError={serverError}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/admin')}
      />
    </div>
  );
}
