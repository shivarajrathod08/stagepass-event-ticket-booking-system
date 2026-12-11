import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { addSeatsSchema, eventFormSchema } from '../schemas/event.schema';
import type { EventItem } from '../types/event.types';
import { mockJsonResponse, renderAppAt } from './test-utils';

const sampleEvent: EventItem = {
  id: '44444444-4444-4444-4444-444444444444',
  eventCode: 'EVT-3114',
  name: 'National Premier Finals',
  venue: 'MetLife Arena, East Rutherford',
  category: 'SPORTS',
  description: 'Championship finals.',
  eventDate: new Date(Date.now() + 86400000 * 40).toISOString(),
  ticketPrice: 145,
  totalSeats: 500,
  availableSeats: 8,
  imageUrl: '/images/events/sports-premier-finals.jpg',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('Admin Portal & Form Validation UI', () => {
  it('blocks non-admin users from accessing admin routes', async () => {
    window.localStorage.setItem('stagepass_access_token', 'regular-user-token');

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/auth/me')) {
        return mockJsonResponse({
          id: 'user-1',
          name: 'Regular User',
          email: 'user@example.com',
          role: 'USER',
        });
      }
      return mockJsonResponse({});
    });

    renderAppAt('/admin');

    expect(
      await screen.findByText('Administrator Access Required'),
    ).toBeInTheDocument();
  });

  it('validates create event form and allows admin to create event and add seats', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('stagepass_access_token', 'admin-token');

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/auth/me')) {
        return mockJsonResponse({
          id: 'admin-1',
          name: 'StagePass Admin',
          email: 'admin@stagepass.local',
          role: 'ADMIN',
        });
      }
      if (target.includes('/events/admin/all')) {
        return mockJsonResponse({
          data: [sampleEvent],
          meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
        });
      }
      if (target.endsWith('/events')) {
        return mockJsonResponse(
          {
            ...sampleEvent,
            id: '55555555-5555-5555-5555-555555555555',
            eventCode: 'EVT-9001',
            name: 'New Tech Gala',
          },
          201,
        );
      }
      if (target.endsWith('/add-seats')) {
        return mockJsonResponse({
          ...sampleEvent,
          totalSeats: 550,
          availableSeats: 58,
        });
      }
      return mockJsonResponse({});
    });

    const createRender = renderAppAt('/admin/events/new');

    await user.click(await screen.findByRole('button', { name: 'Create Event' }));
    expect(
      await screen.findByText('Event code must be at least 2 characters.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Event name must be at least 2 characters.'),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText('Event Code'), 'EVT-9001');
    await user.type(screen.getByLabelText('Event Name'), 'New Tech Gala');
    await user.type(screen.getByLabelText('Venue'), 'Moscone West');
    await user.type(screen.getByLabelText('Date & Time'), '2027-06-15T18:00');
    await user.clear(screen.getByLabelText('Ticket Price ($)'));
    await user.type(screen.getByLabelText('Ticket Price ($)'), '120');
    await user.clear(screen.getByLabelText('Total Seats'));
    await user.type(screen.getByLabelText('Total Seats'), '200');
    await user.type(
      screen.getByLabelText('Description'),
      'Annual engineering gala event.',
    );
    await user.click(screen.getByRole('button', { name: 'Create Event' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'http://localhost:3000/api/events',
        expect.objectContaining({ method: 'POST' }),
      );
    });
    createRender.unmount();

    renderAppAt('/admin');
    await user.click(await screen.findByRole('button', { name: 'Add Seats' }));
    expect(
      await screen.findByText('Add Seats to National Premier Finals'),
    ).toBeInTheDocument();

    const seatsInput = screen.getByLabelText('Additional Seats to Release');
    await user.clear(seatsInput);
    await user.type(seatsInput, '50');
    await user.click(
      screen.getByRole('button', { name: 'Confirm Seat Addition' }),
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        `http://localhost:3000/api/events/${sampleEvent.id}/add-seats`,
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });

  it('rejects invalid event dates and out-of-range prices and seat counts matching backend limits', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('stagepass_access_token', 'admin-token');

    const invalidDateResult = eventFormSchema.safeParse({
      eventCode: 'EVT-9002',
      name: 'Invalid Date Showcase',
      venue: 'Symphony Hall',
      category: 'CONCERT',
      eventDate: 'not-a-valid-date',
      ticketPrice: 50,
      totalSeats: 100,
      imageUrl: '/images/events/concert-midnight-echoes.jpg',
      description: 'Validates invalid date strings.',
    });
    expect(invalidDateResult.success).toBe(false);
    if (!invalidDateResult.success) {
      expect(invalidDateResult.error.issues[0]?.message).toBe(
        'Enter a valid event date and time.',
      );
    }

    const oversizedSeatsResult = addSeatsSchema.safeParse({ seats: 1000001 });
    expect(oversizedSeatsResult.success).toBe(false);
    if (!oversizedSeatsResult.success) {
      expect(oversizedSeatsResult.error.issues[0]?.message).toBe(
        'Cannot add more than 1,000,000 seats at once.',
      );
    }

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/auth/me')) {
        return mockJsonResponse({
          id: 'admin-1',
          name: 'StagePass Admin',
          email: 'admin@stagepass.local',
          role: 'ADMIN',
        });
      }
      return mockJsonResponse({});
    });

    renderAppAt('/admin/events/new');

    await user.type(await screen.findByLabelText('Event Code'), 'EVT-9002');
    await user.type(screen.getByLabelText('Event Name'), 'Range Limit Test');
    await user.type(screen.getByLabelText('Venue'), 'Civic Center');
    await user.type(screen.getByLabelText('Date & Time'), '2027-07-01T18:00');
    await user.clear(screen.getByLabelText('Ticket Price ($)'));
    await user.type(screen.getByLabelText('Ticket Price ($)'), '100000000');
    await user.clear(screen.getByLabelText('Total Seats'));
    await user.type(screen.getByLabelText('Total Seats'), '1000001');
    await user.type(
      screen.getByLabelText('Description'),
      'Testing maximum numeric bounds.',
    );

    await user.click(screen.getByRole('button', { name: 'Create Event' }));

    expect(
      await screen.findByText('Ticket price must not exceed 99,999,999.99.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Total seats must not exceed 1,000,000.'),
    ).toBeInTheDocument();

    expect(
      fetchSpy.mock.calls.some((call) => String(call[0]).endsWith('/events')),
    ).toBe(false);
  });
});
