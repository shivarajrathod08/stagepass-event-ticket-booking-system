import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, vi } from 'vitest';

vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:3000/api');

afterEach(() => {
  toast.dismiss();
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});
