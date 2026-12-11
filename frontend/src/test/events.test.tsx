import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { EventItem } from '../types/event.types';
import { mockJsonResponse, renderAppAt } from './test-utils';

const sampleUpcomingEvent: EventItem = {
  id: '11111111-1111-1111-1111-111111111111',
  eventCode: 'EVT-1042',
  name: 'Midnight Echoes World Tour',
  venue: 'Madison Square Garden, New York',
  category: 'CONCERT',
  description: 'Arena concert with spatial audio.',
  eventDate: new Date(Date.now() + 86400000 * 30).toISOString(),
  ticketPrice: 89,
  totalSeats: 300,
  availableSeats: 42,
  imageUrl: '/images/events/concert-midnight-echoes.jpg',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('Event Discovery, Search & Filtering UI', () => {
  it('shows loading state then renders event cards', async () => {
    let resolveFetch!: (value: Response) => void;
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    renderAppAt('/');

    expect(screen.getByLabelText('Loading events')).toBeInTheDocument();

    resolveFetch(
      new Response(
        JSON.stringify({
          data: [sampleUpcomingEvent],
          meta: { total: 1, page: 1, limit: 9, totalPages: 1 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    expect(
      await screen.findByText('Midnight Echoes World Tour'),
    ).toBeInTheDocument();
    expect(screen.getByText('42 seats left')).toBeInTheDocument();
  });

  it('shows empty state and allows resetting filters', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      mockJsonResponse({
        data: [],
        meta: { total: 0, page: 1, limit: 9, totalPages: 1 },
      }),
    );

    renderAppAt('/');

    expect(
      await screen.findByText('No matching events found'),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText('Search Events or Venues'),
      'Nonexistent',
    );
    await user.click(screen.getByRole('button', { name: 'Reset All Filters' }));

    expect(screen.getByLabelText('Search Events or Venues')).toHaveValue('');
  });

  it('shows API error banner and retries successfully', async () => {
    const user = userEvent.setup();
    let callCount = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      callCount += 1;
      if (callCount === 1) {
        return mockJsonResponse(
          {
            success: false,
            statusCode: 503,
            message: 'Database warming up',
            error: 'Service Unavailable',
            timestamp: new Date().toISOString(),
            path: '/api/events',
          },
          503,
        );
      }
      return mockJsonResponse({
        data: [sampleUpcomingEvent],
        meta: { total: 1, page: 1, limit: 9, totalPages: 1 },
      });
    });

    renderAppAt('/');

    expect(
      await screen.findByText('Unable to load upcoming events'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByText('Midnight Echoes World Tour'),
    ).toBeInTheDocument();
  });

  it('triggers search and category filter requests', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      mockJsonResponse({
        data: [sampleUpcomingEvent],
        meta: { total: 1, page: 1, limit: 9, totalPages: 1 },
      }),
    );

    renderAppAt('/');
    await screen.findByText('Midnight Echoes World Tour');

    await user.click(screen.getByRole('button', { name: 'Concerts' }));
    await user.type(screen.getByLabelText('Search Events or Venues'), 'Madison');

    await waitFor(() => {
      const urls = fetchSpy.mock.calls.map((c) => String(c[0]));
      expect(
        urls.some(
          (u) =>
            u.includes('/events/search') &&
            u.includes('category=CONCERT') &&
            u.includes('q=Madison'),
        ),
      ).toBe(true);
    });
  });

  it('displays inline validation alert when minimum price exceeds maximum price', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      mockJsonResponse({
        data: [sampleUpcomingEvent],
        meta: { total: 1, page: 1, limit: 9, totalPages: 1 },
      }),
    );

    renderAppAt('/');
    await screen.findByText('Midnight Echoes World Tour');

    await user.type(screen.getByLabelText('Min Price ($)'), '200');
    await user.type(screen.getByLabelText('Max Price ($)'), '50');

    expect(
      await screen.findByText('Minimum price cannot exceed maximum price.'),
    ).toBeInTheDocument();
  });

  it('rejects negative search prices inline without calling the search API', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      mockJsonResponse({
        data: [sampleUpcomingEvent],
        meta: { total: 1, page: 1, limit: 9, totalPages: 1 },
      }),
    );

    renderAppAt('/');
    await screen.findByText('Midnight Echoes World Tour');

    const minInput = screen.getByLabelText('Min Price ($)');
    await user.type(minInput, '-10');

    expect(
      await screen.findByText('Price filters cannot be negative.'),
    ).toBeInTheDocument();

    const searchCalls = fetchSpy.mock.calls.filter((call) =>
      String(call[0]).includes('/events/search'),
    );
    expect(searchCalls).toHaveLength(0);
  });
});
