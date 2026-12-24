/**
 * Personal watchlist, persisted in localStorage only. Nothing is synced or
 * sent anywhere — the list lives entirely in the visitor's browser. Falls back
 * to in-memory state when storage is unavailable (private browsing, disabled
 * cookies/storage, embedded webviews).
 */

export const WATCHLIST_KEY = 'appwatch:watchlist:v1';

export interface Watchlist {
  /** False when localStorage is unavailable and the list won't survive a reload. */
  readonly persistent: boolean;
  has(id: string): boolean;
  toggle(id: string): boolean;
  /** Watch or unwatch several listings at once (an app on both stores). */
  setMany(ids: readonly string[], watched: boolean): void;
  ids(): ReadonlySet<string>;
  /** Take over what another tab has changed. */
  reload(): void;
}

function detectStorage(candidate: Storage | null): Storage | null {
  if (!candidate) return null;
  try {
    const probe = 'appwatch:probe';
    candidate.setItem(probe, '1');
    candidate.removeItem(probe);
    return candidate;
  } catch {
    return null;
  }
}

function defaultStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function createWatchlist(storageCandidate: Storage | null = defaultStorage()): Watchlist {
  const storage = detectStorage(storageCandidate);
  let ids = new Set<string>();
  /** Whether the list here has changes that couldn't be saved. */
  let unsaved = false;

  // Also before every change, so that a list which is open in two tabs doesn't
  // lose what was added in the other one.
  function reload(): void {
    if (!storage || unsaved) return;
    try {
      const parsed: unknown = JSON.parse(storage.getItem(WATCHLIST_KEY) ?? '[]');
      ids = new Set(
        Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [],
      );
    } catch {
      ids = new Set();
    }
  }
  reload();

  function persist(): void {
    if (!storage) return;
    try {
      storage.setItem(WATCHLIST_KEY, JSON.stringify([...ids]));
      unsaved = false;
    } catch {
      unsaved = true;
      // Quota exceeded or storage revoked mid-session: keep the in-memory list.
    }
  }

  return {
    persistent: storage !== null,
    has: (id) => ids.has(id),
    reload,
    setMany(many, watched) {
      reload();
      for (const id of many) {
        if (watched) ids.add(id);
        else ids.delete(id);
      }
      persist();
    },
    toggle(id) {
      reload();
      if (ids.has(id)) {
        ids.delete(id);
      } else {
        ids.add(id);
      }
      persist();
      return ids.has(id);
    },
    ids: () => new Set(ids),
  };
}
