import { env } from './env';

/**
 * Normalized API error returned by all service calls (both mock and real HTTP).
 * This lets UI components handle errors consistently regardless of backend.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status = 500, code = 'UNKNOWN_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  timeoutMs?: number;
}

type TokenProvider = () => string | null;

let tokenProvider: TokenProvider = () => null;

/**
 * Register a JWT accessor once your real auth flow is connected.
 * Prefer HttpOnly cookies on the backend for production security where possible.
 */
export function setAuthTokenProvider(provider: TokenProvider) {
  tokenProvider = provider;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  if (!env.apiUrl) {
    throw new ApiError(
      'NEXT_PUBLIC_API_URL is not configured. Keep NEXT_PUBLIC_USE_MOCK_API=true until your backend is ready.',
      500,
      'API_URL_MISSING'
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${env.apiUrl}${normalizedPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

/**
 * Centralized HTTP client for future Node.js/Express backend integration.
 * Automatically handles JSON serialization, query params, timeouts, and ApiError normalization.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, headers, timeoutMs = 15000, ...rest } = options;
  const url = buildUrl(path, query);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const token = tokenProvider();
  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has('Accept')) {
    requestHeaders.set('Accept', 'application/json');
  }
  if (body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (token && !requestHeaders.has('Authorization')) {
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  try {
    const response = await fetch(url, {
      ...rest,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') ?? '';
    const payload = contentType.includes('application/json') ? await response.json() : null;

    if (!response.ok) {
      const errorObj = payload && typeof payload.error === 'object' ? payload.error : null;
      const message =
        (errorObj && typeof errorObj.message === 'string' && errorObj.message) ||
        (payload && typeof payload.message === 'string' && payload.message) ||
        `Request failed with status ${response.status}`;
      const code =
        (errorObj && typeof errorObj.code === 'string' && errorObj.code) ||
        (payload && typeof payload.code === 'string' && payload.code) ||
        'HTTP_ERROR';
      throw new ApiError(message, response.status, code, payload);
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.', 408, 'TIMEOUT');
    }
    throw new ApiError(
      error instanceof Error ? error.message : 'Network error occurred.',
      0,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
};
