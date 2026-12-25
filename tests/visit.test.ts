import { describe, expect, it } from 'vitest';
import type { Listing } from '../src/lib/groups.ts';
import type { TimelineEvent } from '../src/lib/timeline.ts';
import {
  continueVisit,
  isNewEvent,
  isNewSince,
  parseVisit,
  VISIT_GAP_MS,
} from '../src/lib/visit.ts';

const at = (hour: number) => Date.parse('2026-11-20T00:00:00.000Z') + hour * 3_600_000;
const check = (hour: number) => new Date(at(hour)).toISOString();

describe('a visit', () => {
  it('has nothing to compare with the first time', () => {
    expect(continueVisit(null, check(1), at(2)).since).toBeNull();
  });

  it('compares with the check seen on the one before', () => {
    const first = continueVisit(null, check(1), at(2));
    // The check of 3:00 was not published yet at 3:10.
    const looked = continueVisit(first, check(1), at(2.9));
    const next = continueVisit(looked, check(9), at(10));
    expect(next).toEqual({ since: check(1), before: at(2.9), seen: check(9), at: at(10) });
  });

  it('goes on while someone keeps looking, also after a reload', () => {
    let visit = continueVisit(continueVisit(null, check(1), at(2)), check(9), at(10));
    for (let hour = 10.5; hour < 16; hour += 0.5) visit = continueVisit(visit, check(12), at(hour));
    expect(visit.since).toBe(check(1));
    expect(visit.seen).toBe(check(12));
    visit = continueVisit(visit, check(12), visit.at + VISIT_GAP_MS + 1);
    expect(visit.since).toBe(check(12));
  });

  it('never goes back to an older check', () => {
    const visit = continueVisit(continueVisit(null, check(9), at(10)), check(1), at(10.1));
    expect(visit.seen).toBe(check(9));
  });

  it('ignores what it cannot read', () => {
    for (const bad of [null, 'x', {}, { seen: 'x', at: 1 }, { seen: check(1), at: '1' }]) {
      expect(parseVisit(bad)).toBeNull();
    }
    const visit = continueVisit(continueVisit(null, check(1), at(2)), check(9), at(10));
    expect(parseVisit(JSON.parse(JSON.stringify(visit)))).toEqual(visit);
  });
});

describe('what is new since a check', () => {
  const listing = (lastUpdatedAt: string | null, source: 'tracked' | 'local' = 'tracked') =>
    ({ lastUpdatedAt, source, firstTrackedAt: check(0) }) as Listing;

  it('is what a later one found', () => {
    expect(isNewSince(listing(check(5)), check(4))).toBe(true);
    expect(isNewSince(listing(check(4)), check(4))).toBe(false);
    expect(isNewSince(listing(null), check(4))).toBe(false);
    expect(isNewSince(listing(check(5)), null)).toBe(false);
    expect(isNewSince(listing(check(5), 'local'), check(4))).toBe(false);
  });

  it('leaves out old versions that were only filled in', () => {
    const event = (found: number, out: number) =>
      ({ listing: listing(null), detectedAt: check(found), time: at(out) }) as TimelineEvent;
    expect(isNewEvent(event(5, 3), check(4))).toBe(true);
    expect(isNewEvent(event(3, 3), check(4))).toBe(false);
    expect(isNewEvent(event(5, 5 - 40 * 24), check(4))).toBe(false);
    // The first versions of an app that is newly tracked.
    expect(isNewEvent(event(0, 0), check(-5))).toBe(false);
  });
});
