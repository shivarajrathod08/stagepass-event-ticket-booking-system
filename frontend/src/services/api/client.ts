import { ApiClientError, type ApiErrorBody } from '../../types/api.types';

const TOKEN_STORAGE_KEY = 'stagepass_access_token';
const DEFAULT_TIMEOUT_MS = 25000;

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void): () => void {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (!configured) {
    throw new Error('VITE_API_BASE_URL environment variable is not configured.');
  }
  return configured.replace(/\/+$/, '');
}

export function getStoredToken(): string | null {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  requiresAuth?: boolean;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    body,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    requiresAuth = false,
    headers: customHeaders,
    ...fetchOptions
  } = options;

  const controller = new AbortController();
  const timeoutHandle = window.setTimeout(() => controller.abort(), timeoutMs);

  const headers = new Headers(customHeaders);
  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getStoredToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (requiresAuth) {
    window.clearTimeout(timeoutHandle);
    throw new ApiClientError({
      message: 'Please sign in to continue.',
      statusCode: 401,
    });
  }

  try {
    const response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
      ...fetchOptions,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const parsed = isJson ? ((await response.json()) as unknown) : null;

    if (!response.ok) {
      if (response.status === 401 && requiresAuth) {
        clearStoredToken();
        unauthorizedHandler?.();
      }
      const errorBody = parsed as Partial<ApiErrorBody> | null;
      throw new ApiClientError({
        message:
          errorBody?.message ??
          `Request failed with status ${response.status}.`,
        statusCode: response.status,
      });
    }

    return parsed as T;
  } catch (error: unknown) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiClientError({
        message:
          'The server is taking longer than expected to respond. Please try again in a moment.',
        statusCode: 504,
        isTimeout: true,
        isNetworkError: true,
      });
    }

    throw new ApiClientError({
      message:
        'Unable to reach StagePass services. Check your connection and retry.',
      statusCode: 0,
      isNetworkError: true,
    });
  } finally {
    window.clearTimeout(timeoutHandle);
  }
}
