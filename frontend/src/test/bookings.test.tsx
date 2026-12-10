import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { BookingItem } from '../types/booking.types';
import type { EventItem } from '../types/event.types';
import { mockJsonResponse, renderAppAt } from './test-utils';

const futureIso = new Date(Date.now() + 86400000 * 20).toISOString();
const pastIso = new Date(Date.now() - 86400000 * 5).toISOString();

const activeEvent: EventItem = {
  id: '22222222-2222-2222-2222-222222222222',
  eventCode: 'EVT-2089',
  name: 'CloudScale Summit 2027',
  venue: 'Moscone Center West, San Francisco',
  category: 'CONFERENCE',
  description: 'Distributed systems summit.',
  eventDate: futureIso,
  ticketPrice: 249,
  totalSeats: 300,
  availableSeats: 5,
  imageUrl: '/images/events/conference-cloudscale.jpg',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const sampleBooking: BookingItem = {
  id: '33333333-3333-3333-3333-333333333333',
  bookingReference: 'SP-84920',
  userId: 'user-1',
  eventId: activeEvent.id,
  tickets: 2,
  ticketPriceAtBooking: 249,
  totalPrice: 498,
  status: 'CONFIRMED',
  bookedAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  event: {
    id: activeEvent.id,
    eventCode: activeEvent.eventCode,
    name: activeEvent.name,
    venue: activeEvent.venue,
    category: activeEvent.category,
    eventDate: activeEvent.eventDate,
    imageUrl: activeEvent.imageUrl,
    availableSeats: 3,
    totalSeats: 300,
  },
};

function setupAuthenticatedUser() {
  window.localStorage.setItem('stagepass_access_token', 'valid-user-token');
}

describe('Ticket Booking & My Bookings UI', () => {
  it('validates booking quantity, confirms booking, and displays confirmation card', async () => {
    const user = userEvent.setup();
    setupAuthenticatedUser();

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/auth/me')) {
        return mockJsonResponse({
          id: 'user-1',
          name: 'Aarav Mehta',
          email: 'aarav@example.com',
          role: 'USER',
        });
      }
      if (target.endsWith(`/events/${activeEvent.id}`)) {
        return mockJsonResponse(activeEvent);
      }
      if (target.endsWith(`/events/${activeEvent.id}/book`)) {
        return mockJsonResponse(sampleBooking, 201);
      }
      return mockJsonResponse([]);
    });

    renderAppAt(`/events/${activeEvent.id}`);

    expect(
      await screen.findByRole('heading', { name: 'CloudScale Summit 2027' }),
    ).toBeInTheDocument();

    const qtyInput = screen.getByLabelText('Quantity');
    await user.clear(qtyInput);
    await user.type(qtyInput, '9');
    expect(
      await screen.findByText('Only 5 seat(s) available.'),
    ).toBeInTheDocument();

    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: 'Confirm Booking' }));

    expect(
      await screen.findByText('Booking Confirmed — #SP-84920'),
    ).toBeInTheDocument();
  });

  it('displays booking failure alert when backend rejects reservation', async () => {
    const user = userEvent.setup();
    setupAuthenticatedUser();

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/auth/me')) {
        return mockJsonResponse({
          id: 'user-1',
          name: 'Aarav Mehta',
          email: 'aarav@example.com',
          role: 'USER',
        });
      }
      if (target.endsWith(`/events/${activeEvent.id}`)) {
        return mockJsonResponse(activeEvent);
      }
      if (target.endsWith(`/events/${activeEvent.id}/book`)) {
        return mockJsonResponse(
          {
            success: false,
            statusCode: 409,
            message: 'Only 1 seat(s) remaining for this event.',
            error: 'Conflict',
            timestamp: new Date().toISOString(),
            path: `/api/events/${activeEvent.id}/book`,
          },
          409,
        );
      }
      return mockJsonResponse([]);
    });

    renderAppAt(`/events/${activeEvent.id}`);

    await user.click(
      await screen.findByRole('button', { name: 'Confirm Booking' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Only 1 seat(s) remaining for this event.',
    );
  });

  it('disables booking button for sold-out and past events', async () => {
    setupAuthenticatedUser();

    const soldOutEvent: EventItem = {
      ...activeEvent,
      id: 'sold-out-id',
      availableSeats: 0,
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/auth/me')) {
        return mockJsonResponse({
          id: 'user-1',
          name: 'Aarav Mehta',
          email: 'aarav@example.com',
          role: 'USER',
        });
      }
      if (target.endsWith('/events/sold-out-id')) {
        return mockJsonResponse(soldOutEvent);
      }
      if (target.endsWith('/events/past-id')) {
        return mockJsonResponse({
          ...activeEvent,
          id: 'past-id',
          eventDate: pastIso,
        });
      }
      return mockJsonResponse([]);
    });

    const soldOutRender = renderAppAt('/events/sold-out-id');
    const soldOutButton = await screen.findByRole('button', {
      name: 'Sold Out',
    });
    expect(soldOutButton).toBeDisabled();
    soldOutRender.unmount();

    renderAppAt('/events/past-id');
    const pastButton = await screen.findByRole('button', {
      name: 'Event Has Ended',
    });
    expect(pastButton).toBeDisabled();
  });

  it('renders My Bookings loading, empty, cancellation confirmation, and cancellation error states', async () => {
    const user = userEvent.setup();
    setupAuthenticatedUser();

    let bookingsList: BookingItem[] = [];
    let failCancel = false;
    let resolveBookings!: (value: Response) => void;
    let delayFirstBookings = true;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/auth/me')) {
        return mockJsonResponse({
          id: 'user-1',
          name: 'Aarav Mehta',
          email: 'aarav@example.com',
          role: 'USER',
        });
      }
      if (target.endsWith('/bookings/me')) {
        if (delayFirstBookings) {
          delayFirstBookings = false;
          return new Promise<Response>((resolve) => {
            resolveBookings = resolve;
          });
        }
        return mockJsonResponse(bookingsList);
      }
      if (target.includes('/cancel')) {
        if (failCancel) {
          return mockJsonResponse(
            {
              success: false,
              statusCode: 409,
              message: 'This booking has already been cancelled.',
              error: 'Conflict',
              timestamp: new Date().toISOString(),
              path: '/api/bookings/cancel',
            },
            409,
          );
        }
        bookingsList = [{ ...sampleBooking, status: 'CANCELLED' }];
        return mockJsonResponse(bookingsList[0]);
      }
      return mockJsonResponse([]);
    });

    renderAppAt('/bookings');

    expect(await screen.findByLabelText('Loading bookings')).toBeInTheDocument();

    resolveBookings(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    expect(
      await screen.findByText('No bookings found in this category'),
    ).toBeInTheDocument();

    bookingsList = [sampleBooking];
    const secondRender = renderAppAt('/bookings');
    await user.click(
      await screen.findByRole('button', { name: 'Cancel Booking' }),
    );
    expect(await screen.findByText('Cancel this booking?')).toBeInTheDocument();

    failCancel = true;
    await user.click(
      screen.getByRole('button', { name: 'Yes, Cancel Booking' }),
    );
    expect(
      (await screen.findAllByText('This booking has already been cancelled.'))
        .length,
    ).toBeGreaterThan(0);

    failCancel = false;
    await user.click(
      screen.getByRole('button', { name: 'Yes, Cancel Booking' }),
    );

    await waitFor(() => {
      expect(
        screen.queryByText('Cancel this booking?'),
      ).not.toBeInTheDocument();
    });
    secondRender.unmount();
  });
});
