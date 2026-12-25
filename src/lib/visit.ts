/**
 * What changed since the last visit. The browser remembers which check it saw
 * last; an update that a later check found is new. This never leaves the
 * browser. (Going by the time of the visit would miss updates that were found
 * but not published yet when someone looked.)
 */

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Listing } from './groups.ts';
import { readJsonPref, writeJsonPref } from './prefs.ts';
import type { TimelineEvent } from './timeline.ts';

export const VISIT_KEY = 'appwatch:visit:v1';
/** Away for this long, and coming back is a new visit. */
export const VISIT_GAP_MS = 60 * 60_000;
/** Releases this much older than the check that found them were filled in, not new. */
const FILLED_IN_MS = 30 * 86_400_000;

export interface Visit {
  /** The last check seen on the visit before this one. Null when there is nothing to compare with. */
  since: string | null;
  /** When that visit ended. */
  before: number | null;
  /** The latest check seen so far. */
  seen: string;
  /** When someone last looked. */
  at: number;
}

const isTime = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));

export function parseVisit(value: unknown): Visit | null {
  const { since, before, seen, at } = (value ?? {}) as Partial<Record<keyof Visit, unknown>>;
  if (!isTime(seen) || typeof at !== 'number' || !Number.isFinite(at)) return null;
  return {
    since: isTime(since) ? since : null,
    before: typeof before === 'number' && Number.isFinite(before) ? before : null,
    seen,
    at,
  };
}

/** Someone looks at the page, which shows the given check. */
export function continueVisit(visit: Visit | null, check: string, now: number): Visit {
  if (!visit) return { since: null, before: null, seen: check, at: now };
  const seen = Date.parse(check) > Date.parse(visit.seen) ? check : visit.seen;
  if (now - visit.at > VISIT_GAP_MS) {
    return { since: visit.seen, before: visit.at, seen, at: now };
  }
  return { ...visit, seen, at: now };
}

/** Whether AppWatch found an update of the listing after the given check. */
export function isNewSince(listing: Listing, since: string | null): boolean {
  if (since === null || listing.source !== 'tracked' || !listing.lastUpdatedAt) return false;
  return Date.parse(listing.lastUpdatedAt) > Date.parse(since);
}

/** The same for one release in the timeline. */
export function isNewEvent(event: TimelineEvent, since: string | null): boolean {
  if (since === null) return false;
  const found = Date.parse(event.detectedAt);
  return (
    found > Date.parse(since) &&
    // The versions that a newly tracked app starts with.
    event.detectedAt !== event.listing.firstTrackedAt &&
    found - event.time < FILLED_IN_MS
  );
}

/**
 * This visit, for as long as the page is open: coming back to a tab from
 * yesterday is a new visit as well. `check` is the time of the check on show.
 */
export function useVisit(check: string | null, everyMs: number) {
  const [visit, setVisit] = useState<Visit | null>(() => parseVisit(readJsonPref(VISIT_KEY)));
  const latest = useRef(visit);

  const update = useCallback((change: (visit: Visit | null) => Visit) => {
    // Another tab may have moved it on. Without storage, this page's own has to do.
    const next = change(parseVisit(readJsonPref(VISIT_KEY)) ?? latest.current);
    latest.current = next;
    writeJsonPref(VISIT_KEY, next);
    setVisit((shown) =>
      shown?.since === next.since && shown?.before === next.before ? shown : next,
    );
  }, []);

  // Before it is painted, so nothing from the visit before shows up for a moment.
  useLayoutEffect(() => {
    if (check === null) return;
    const look = () => update((before) => continueVisit(before, check, Date.now()));
    const lookIfOpen = () => {
      if (document.visibilityState === 'visible') look();
    };
    lookIfOpen();
    const interval = setInterval(lookIfOpen, everyMs);
    // On the way out too: that is when the visit ends.
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', look);
    };
  }, [check, everyMs, update]);

  /** Seen it all: nothing is new until the next visit. */
  const dismiss = useCallback(() => {
    if (check === null) return;
    update((before) => ({
      ...continueVisit(before, check, Date.now()),
      since: null,
      before: null,
    }));
  }, [check, update]);

  // Until this visit has begun, what is stored belongs to the one before it.
  return useMemo(
    () => ({
      since: check === null ? null : (visit?.since ?? null),
      before: visit?.before ?? null,
      dismiss,
    }),
    [check, visit, dismiss],
  );
}
