/** Which listings count as recent, and which are left out. Kept framework-free for testing. */

import type { AppRecord } from '../shared/types.ts';

/** Days within which a detected update counts as "recent". */
export const RECENT_DAYS = 7;

/**
 * Whether the listing's current release came out in the last `days` days
 * (the date its card shows). When the store gives no release date, the time
 * AppWatch found the update stands in for it.
 */
export function isRecentlyUpdated(
  app: Pick<AppRecord, 'lastUpdatedAt' | 'releaseDate'>,
  now: Date = new Date(),
  days: number = RECENT_DAYS,
): boolean {
  const when = app.releaseDate ?? app.lastUpdatedAt;
  if (!when) return false;
  const time = Date.parse(when);
  if (Number.isNaN(time)) return false;
  const age = now.getTime() - time;
  return age >= 0 && age <= days * 24 * 3600 * 1000;
}

/**
 * A configured app the checker has never managed to resolve (for example a
 * mistyped ID or a listing removed from the store). It has no name, icon or
 * version worth a card, so the dashboard leaves it out.
 */
export function isUnresolved(
  app: Pick<AppRecord, 'checkStatus' | 'lastCheckedAt' | 'currentVersion'>,
): boolean {
  return app.checkStatus === 'error' && app.lastCheckedAt === null && app.currentVersion === null;
}
