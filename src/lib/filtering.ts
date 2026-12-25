/** Which listings count as recent, and which are left out. Kept framework-free for testing. */

import type { AppRecord } from '../shared/types.ts';
import { shownDate } from './format.ts';

/** Days within which a detected update counts as "recent". */
export const RECENT_DAYS = 7;

/**
 * Whether the listing's current release came out in the last `days` days
 * (the date its card shows). When the store gives no release date, the time
 * AppWatch found the update stands in for it. A date without a time can still
 * be a few hours away.
 */
export function isRecentlyUpdated(
  app: Pick<AppRecord, 'lastUpdatedAt' | 'releaseDate'>,
  now: Date = new Date(),
  days: number = RECENT_DAYS,
): boolean {
  const date = shownDate(app.releaseDate ?? app.lastUpdatedAt);
  if (!date) return false;
  const age = (now.getTime() - date.getTime()) / 86_400_000;
  return age > -1 && age <= days;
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
