const rawBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
  'https://v2-boutique-api.onrender.com/api';

const normalizedBaseUrl = rawBaseUrl.replace(/\/+$/, '');
const apiV1BaseUrl = normalizedBaseUrl.endsWith('/v1')
  ? normalizedBaseUrl
  : `${normalizedBaseUrl}/v1`;
const assetBaseUrl = normalizedBaseUrl.replace(/\/api(\/v1)?$/, '');

export const API_CONFIG = {
  baseUrl: normalizedBaseUrl,
  v1BaseUrl: apiV1BaseUrl,
  assetBaseUrl,
  timeoutMs: 25000,
} as const;

/**
 * Resolves relative backend asset paths (e.g. /storage/...) to full URLs.
 */
export function resolveImageUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const leadingSlash = trimmed.startsWith('/') ? '' : '/';
  return `${API_CONFIG.assetBaseUrl}${leadingSlash}${trimmed}`;
}
