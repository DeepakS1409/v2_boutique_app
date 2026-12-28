import * as SecureStore from 'expo-secure-store';

const RECENT_SEARCHES_KEY = 'v2_boutique_recent_searches';
const MAX_RECENT = 6;

export async function getRecentSearches(): Promise<string[]> {
  try {
    const raw = await SecureStore.getItemAsync(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export async function saveRecentSearch(term: string): Promise<string[]> {
  const trimmed = term.trim();
  if (!trimmed) return getRecentSearches();

  const existing = await getRecentSearches();
  const next = [
    trimmed,
    ...existing.filter((item) => item.toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, MAX_RECENT);

  try {
    await SecureStore.setItemAsync(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors for non-critical search history.
  }

  return next;
}

export async function clearRecentSearches(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(RECENT_SEARCHES_KEY);
  } catch {
    // Ignore storage errors.
  }
}
