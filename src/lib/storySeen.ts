const MAX_TRACKED = 200;

function storageKey(viewerId: string): string {
  return `zorvique:stories-seen:${viewerId}`;
}

export function readSeenStoryIds(viewerId: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(storageKey(viewerId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

export function markStorySeen(viewerId: string, storyId: string): Set<string> {
  const ids = Array.from(readSeenStoryIds(viewerId));
  if (!ids.includes(storyId)) ids.push(storyId);
  const trimmed = ids.slice(-MAX_TRACKED);
  try {
    window.localStorage.setItem(storageKey(viewerId), JSON.stringify(trimmed));
  } catch {
    return new Set(trimmed);
  }
  return new Set(trimmed);
}
