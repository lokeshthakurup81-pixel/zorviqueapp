const MAX_RECENT = 6;

function storageKey(viewerId: string): string {
  return `zorvique:recent-searches:${viewerId}`;
}

export function readRecentSearches(viewerId: string): string[] {
  try {
    const raw = window.localStorage.getItem(storageKey(viewerId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

export function addRecentSearch(viewerId: string, term: string): string[] {
  const next = [term, ...readRecentSearches(viewerId).filter((item) => item !== term)].slice(0, MAX_RECENT);
  window.localStorage.setItem(storageKey(viewerId), JSON.stringify(next));
  return next;
}

export function removeRecentSearch(viewerId: string, term: string): string[] {
  const next = readRecentSearches(viewerId).filter((item) => item !== term);
  window.localStorage.setItem(storageKey(viewerId), JSON.stringify(next));
  return next;
}

export function clearRecentSearches(viewerId: string): void {
  window.localStorage.removeItem(storageKey(viewerId));
}
