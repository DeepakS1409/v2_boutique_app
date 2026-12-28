import { API_CONFIG } from '@/constants/api';

export class ApiError extends Error {
  status?: number;
  isTimeout: boolean;
  isNetworkError: boolean;

  constructor(
    message: string,
    options?: { status?: number; isTimeout?: boolean; isNetworkError?: boolean }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options?.status;
    this.isTimeout = options?.isTimeout ?? false;
    this.isNetworkError = options?.isNetworkError ?? false;
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  params?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export type ApiGetOptions = Omit<ApiRequestOptions, 'method' | 'body'>;

function buildUrl(path: string, params?: ApiRequestOptions['params']): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_CONFIG.v1BaseUrl}${cleanPath}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed === '') return;
        url.searchParams.set(key, trimmed);
        return;
      }
      if (typeof value === 'boolean') {
        // Laravel 'boolean' query validation accepts '1' / '0', not 'true' / 'false'.
        url.searchParams.set(key, value ? '1' : '0');
        return;
      }
      if (typeof value === 'number' && !Number.isFinite(value)) {
        return;
      }
      url.searchParams.set(key, String(value));
    });
  }

  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const method = options.method ?? 'GET';
  const timeoutMs = options.timeoutMs ?? API_CONFIG.timeoutMs;
  const controller = new AbortController();
  let didTimeout = false;

  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Cache-Control': 'no-cache',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  try {
    const response = await fetch(buildUrl(path, options.params), {
      method,
      headers,
      cache: method === 'GET' ? 'no-store' : undefined,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const json = (await response.json().catch(() => null)) as
      | (T & {
          message?: string;
          success?: boolean;
          errors?: Record<string, string[]>;
        })
      | null;

    if (!response.ok) {
      const firstValidationError = json?.errors
        ? Object.values(json.errors).flat()[0]
        : undefined;
      throw new ApiError(
        firstValidationError ||
          json?.message ||
          `Request failed with status ${response.status}`,
        { status: response.status }
      );
    }

    if (!json) {
      throw new ApiError('Invalid server response.');
    }

    return json;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      if (didTimeout) {
        throw new ApiError(
          'Request timed out. Please check your connection and try again.',
          { isTimeout: true }
        );
      }
      throw error;
    }

    throw new ApiError(
      'Unable to reach V2 BOUTIQUE server. Check your internet connection.',
      { isNetworkError: true }
    );
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
}

export function apiGet<T>(path: string, options?: ApiGetOptions): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'GET' });
}

export function apiPost<T>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'POST', body });
}

export function apiPut<T>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'PUT', body });
}

export function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'PATCH', body });
}

export function apiDelete<T>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, 'method' | 'body'>
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: 'DELETE', body });
}
