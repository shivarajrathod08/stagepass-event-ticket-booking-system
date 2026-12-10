import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockJsonResponse, renderAppAt } from './test-utils';

describe('Authentication UI', () => {
  it('validates registration fields and submits valid registration', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/auth/register')) {
        return mockJsonResponse(
          {
            accessToken: 'jwt-token-123',
            user: {
              id: 'user-1',
              name: 'Aarav Mehta',
              email: 'aarav@example.com',
              role: 'USER',
            },
          },
          201,
        );
      }
      return mockJsonResponse({
        data: [],
        meta: { total: 0, page: 1, limit: 9, totalPages: 1 },
      });
    });

    renderAppAt('/register');

    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(
      await screen.findByText('Full name must be at least 2 characters.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Please enter a valid email address.'),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText('Full Name'), 'Aarav Mehta');
    await user.type(screen.getByLabelText('Email Address'), 'aarav@example.com');
    await user.type(screen.getByLabelText('Password'), 'StrongPass1!');
    await user.type(screen.getByLabelText('Confirm Password'), 'Mismatch1!');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(
      await screen.findByText('Passwords do not match.'),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Confirm Password'));
    await user.type(screen.getByLabelText('Confirm Password'), 'StrongPass1!');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'http://localhost:3000/api/auth/register',
        expect.objectContaining({ method: 'POST' }),
      );
    });
    expect(await screen.findByText('Aarav Mehta')).toBeInTheDocument();
  });

  it('validates login fields and displays invalid credentials server error', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/auth/login')) {
        return mockJsonResponse(
          {
            success: false,
            statusCode: 401,
            message: 'Invalid email or password.',
            error: 'Unauthorized',
            timestamp: new Date().toISOString(),
            path: '/api/auth/login',
          },
          401,
        );
      }
      return mockJsonResponse({
        data: [],
        meta: { total: 0, page: 1, limit: 9, totalPages: 1 },
      });
    });

    renderAppAt('/login');

    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(
      await screen.findByText('Please enter a valid email address.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Email Address'), 'aarav@example.com');
    await user.type(screen.getByLabelText('Password'), 'WrongPass1!');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(
      await screen.findByText('Invalid email or password.'),
    ).toBeInTheDocument();
  });
});
