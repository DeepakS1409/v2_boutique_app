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

export interface ApiGetOptions {
  params?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
  timeoutMs?: number;
}

function buildUrl(path: string, params?: ApiGetOptions['params']): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_CONFIG.v1BaseUrl}${cleanPath}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

/**
 * Reusable GET request wrapper with timeout and AbortSignal cancellation.
 */
export async function apiGet<T>(path: string, options?: ApiGetOptions): Promise<T> {
  const timeoutMs = options?.timeoutMs ?? API_CONFIG.timeoutMs;
  const controller = new AbortController();
  let didTimeout = false;

  const onExternalAbort = () => controller.abort();
  if (options?.signal) {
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

  try {
    const response = await fetch(buildUrl(path, options?.params), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    const json = (await response.json().catch(() => null)) as
      | (T & { message?: string; success?: boolean })
      | null;

    if (!response.ok) {
      throw new ApiError(
        json?.message || `Request failed with status ${response.status}`,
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
    options?.signal?.removeEventListener('abort', onExternalAbort);
  }
}
