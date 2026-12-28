import Constants from 'expo-constants';

const PRODUCTION_API_BASE_URL = 'https://v2-boutique-api.onrender.com/api';

const extraApiUrl = (
  Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined
)?.apiBaseUrl;

const candidateUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
  extraApiUrl?.trim() ||
  PRODUCTION_API_BASE_URL;

// Never allow accidental localhost or loopback URLs in mobile builds.
const isLocalUrl =
  /localhost|127\.0\.0\.1|10\.0\.2\.2/i.test(candidateUrl);

const rawBaseUrl = isLocalUrl ? PRODUCTION_API_BASE_URL : candidateUrl;

const normalizedBaseUrl = rawBaseUrl.replace(/\/+$/, '');
const apiV1BaseUrl = normalizedBaseUrl.endsWith('/v1')
  ? normalizedBaseUrl
  : `${normalizedBaseUrl}/v1`;
const assetBaseUrl = normalizedBaseUrl.replace(/\/api(\/v1)?$/, '');

export const API_CONFIG = {
  baseUrl: normalizedBaseUrl,
  v1BaseUrl: apiV1BaseUrl,
  assetBaseUrl,
  timeoutMs: 60000,
} as const;

/**
 * Resolves relative backend asset paths (e.g. /storage/...) to full URLs.
 */
export function resolveImageUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    /^data:image\//i.test(trimmed)
  ) {
    return trimmed;
  }
  const leadingSlash = trimmed.startsWith('/') ? '' : '/';
  return `${API_CONFIG.assetBaseUrl}${leadingSlash}${trimmed}`;
}
