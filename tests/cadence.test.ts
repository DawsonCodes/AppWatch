import { describe, expect, it } from 'vitest';
import type { NextRelease } from '../src/lib/cadence.ts';
import {
  cadenceOf,
  chanceWithin,
  describeDays,
  describeRange,
  isComing,
  nextSortTime,
  relativeDay,
  roughDate,
  soonLabel,
  soonWord,
  whenLabel,
} from '../src/lib/cadence.ts';
import { DEFAULT_MODEL } from '../src/shared/forecast.ts';
import type { ForecastModelFile, VersionHistoryEntry } from '../src/shared/types.ts';

const DAY = 86_400_000;
/** A Monday, around noon wherever the tests run. */
const BASE = new Date(2026, 7, 3, 11, 20).getTime();
const at = (days: number) => new Date(BASE + days * DAY);

/** Releases on the given days after BASE, newest first like history.json. */
function entries(...days: number[]): VersionHistoryEntry[] {
  return days
    .map((d, i) => ({
      version: `1.${i}`,
      releaseDate: at(d).toISOString(),
      releaseNotes: null,
      detectedAt: at(d + 0.04).toISOString(),
    }))
    .reverse();
}

const range = (count: number, every: number, from = 0) =>
  Array.from({ length: count }, (_, i) => from + i * every);
const MAC = 'mac:homebrew:app';
const cadence = (list: VersionHistoryEntry[], now: Date, id = MAC) =>
  cadenceOf(id, { [id]: list }, now);
/** The start of a day, `days` after BASE, for the reader. */
const midnight = (days: number) => at(days).setHours(0, 0, 0, 0);

const WEEKLY = entries(...range(15, 7)); // Mondays, the last one on day 98

describe('cadenceOf', () => {
  it('needs two days with a release', () => {
    expect(cadence([], at(1))).toMatchObject({ state: 'insufficient', next: null, last: null });
    const one = cadence(entries(0, 0.01), at(1));
    expect(one).toMatchObject({ state: 'insufficient', next: null });
    expect(one.releases).toHaveLength(2);
    expect(cadence(entries(0, 7), at(8)).next).not.toBeNull();
  });

  it('forecasts a weekly rhythm to the day', () => {
    const c = cadence(WEEKLY, at(100));
    expect(c.state).toBe('expected');
    expect(c.typicalDays).toBeCloseTo(7, 5);
    expect(c.rangeDays!.map(Math.round)).toEqual([7, 7]);
    expect(c.next!.likely).toBe(midnight(105));
    expect(c.next!.chance).toBeGreaterThanOrEqual(2 / 3);
    expect(c.next!.from).toBeGreaterThanOrEqual(c.next!.days[0]!.start);
    expect(c.weekdays).toEqual([at(0).getDay()]);
  });

  it("starts with today, one entry per day of the reader's calendar", () => {
    const { days, later } = cadence(WEEKLY, at(100)).next!;
    days.forEach(({ start }, i) => expect(start).toBe(midnight(100 + i)));
    expect(days.reduce((sum, { chance }) => sum + chance, 0) + later).toBeCloseTo(1, 9);
    for (const { chance } of days) expect(chance).toBeGreaterThanOrEqual(0);
  });

  it('keeps the forecast ahead of now while waiting, then says it is late', () => {
    for (const day of [104, 105, 106, 110, 125]) {
      const { next } = cadence(WEEKLY, at(day));
      expect(next!.days[0]!.start).toBe(midnight(day));
      expect(next!.likely).toBeGreaterThanOrEqual(midnight(day));
    }
    expect(cadence(WEEKLY, at(109)).state).toBe('late');
  });

  it('says when a listing has gone quiet, and still gives its chances', () => {
    const c = cadence(WEEKLY, at(420));
    expect(c.state).toBe('quiet');
    expect(c.typicalDays).toBeCloseTo(7, 5);
    expect(chanceWithin(c.next!, 30)).toBeLessThan(0.5);
    expect(chanceWithin(c.next!, 30)).toBeGreaterThan(0.02);
  });

  it('follows a change of rhythm', () => {
    const c = cadence(entries(...range(10, 30), ...range(9, 7, 277)), at(335));
    expect(c.typicalDays).toBeCloseTo(7, 5);
    expect(c.next!.likely).toBeLessThan(at(335 + 14).getTime());
  });

  it('counts several releases on one day as one, and lists them all', () => {
    const c = cadence(entries(0, 7, 14, 14.01, 14.02, 21), at(22));
    expect(c.releases).toHaveLength(6);
    expect(c.gaps.map((gap) => gap.days)).toEqual([7, 7, 7]);
  });

  it('names the usual weekdays only when they are clear', () => {
    const local = (...days: number[]) => days.map((d) => at(d).getDay());
    expect(cadence(entries(...range(12, 3)), at(40)).weekdays).toBeNull();
    // Mondays and Tuesdays in turn.
    const two = cadence(entries(...range(12, 7).map((d, i) => d + (i % 2))), at(80)).weekdays;
    expect(two).toEqual(local(0, 1));
    expect(cadence(entries(0, 7, 14), at(15)).weekdays).toBeNull();
  });

  it('says so when Christmas slows things down', () => {
    // Every five days until December 21, and the same seven weeks earlier.
    const c = cadence(entries(...range(30, 5, -5)), at(141));
    expect(c.reason).toEqual({ kind: 'quiet', spell: 'christmas' });
    const fall = cadence(entries(...range(30, 5, -54)), at(92));
    expect(fall.reason).toBeNull();
    expect(chanceWithin(c.next!, 6)).toBeLessThan(chanceWithin(fall.next!, 6) * 0.7);
  });

  it('says so when the store may be behind', () => {
    const google = cadence(WEEKLY, at(106), 'google:app');
    expect(google.reason).toEqual({ kind: 'unseen', slow: true });
    expect(cadence(WEEKLY, at(104)).reason).toBeNull();
  });

  it('tells what is probably out already from what is still to come today', () => {
    // At 03:20 of the day it usually comes on, around 11:20.
    const early = cadence(WEEKLY, at(104.67));
    expect(soonWord(early.next!)).toBe('today');
    expect(early.reason).toBeNull();
    // A few hours after that, or a day after it in a store that is slow to tell.
    const afternoon = cadence(WEEKLY, at(105.2));
    expect(soonWord(afternoon.next!)).toBe('out');
    expect(afternoon.reason).toEqual({ kind: 'unseen', slow: false });
    const google = cadence(WEEKLY, at(106), 'google:app');
    expect(soonWord(google.next!)).toBe('out');
    expect(whenLabel(google, at(106))).toBe('May be out already');
    expect(google.next!.out).toBeLessThanOrEqual(google.next!.days[0]!.chance);
  });

  it('knows what is still to come', () => {
    const coming = (day: number) => isComing(cadence(WEEKLY, at(day)));
    // In a few days, tomorrow, later on the same day.
    expect([100, 104, 104.67].map(coming)).toEqual([true, true, true]);
    // Out already, later than usual, gone quiet.
    expect([105.2, 109, 420].map(coming)).toEqual([false, false, false]);
    expect(isComing(cadence(entries(0), at(1)))).toBe(false);
  });

  it('says so when another platform is ahead', () => {
    const windows = 'windows:winget:app';
    const days = [0, 9, 14, 33, 41, 60, 66, 80];
    const model: ForecastModelFile = {
      schemaVersion: 2,
      trainedAt: '2026-11-01T00:00:00.000Z',
      ...DEFAULT_MODEL,
      listings: { [windows]: { follows: [{ id: MAC, lift: [2, 0] }] } },
      replay: { forecasts: 0, hits: 0, medianErrorDays: 0 },
      live: null,
    };
    const history = {
      [windows]: entries(...days),
      [MAC]: entries(...days.map((day) => day - 1), 85),
    };
    const c = cadenceOf(windows, history, at(86), model);
    expect(c.reason).toEqual({ kind: 'follows', id: MAC, days: 1 });
    const before = cadenceOf(windows, { ...history, [MAC]: entries(79) }, at(86), model);
    expect(before.reason?.kind).not.toBe('follows');
    expect(chanceWithin(c.next!, 2)).toBeGreaterThan(chanceWithin(before.next!, 2) * 2);
  });

  it('does not name a single day when it could be any of many weeks', () => {
    const c = cadence(entries(0, 120, 330, 420), at(430));
    expect(c.next!.wide).toBe(true);
    expect(whenLabel(c, at(430))).toMatch(/^Around (early |mid-|late )/);
  });
});

describe('wording', () => {
  it('describes gaps in friendly units', () => {
    expect(describeDays(0.25)).toBe('6 hours');
    expect(describeDays(1)).toBe('1 day');
    expect(describeDays(6.6)).toBe('7 days');
    expect(describeDays(21)).toBe('about 3 weeks');
    expect(describeDays(90)).toBe('about 3 months');
  });

  it('names nearby days', () => {
    const now = new Date('2026-10-21T12:00:00');
    expect(relativeDay(Date.parse('2026-10-21T23:00:00'), now)).toBe('today');
    expect(relativeDay(Date.parse('2026-10-22T01:00:00'), now)).toBe('tomorrow');
    expect(relativeDay(Date.parse('2026-10-25T08:00:00'), now)).toBe('in 4 days');
    expect(relativeDay(Date.parse('2026-10-19T08:00:00'), now)).toBe('2 days ago');
  });

  it('names parts of a month', () => {
    expect(roughDate(Date.parse('2027-03-03T12:00:00'))).toBe('early March');
    expect(roughDate(Date.parse('2027-03-15T12:00:00'))).toBe('mid-March');
    expect(roughDate(Date.parse('2027-03-28T12:00:00'))).toBe('late March');
  });

  it('describes ranges compactly', () => {
    expect(describeRange(4, 7)).toBe('4–7 days');
    expect(describeRange(21, 49)).toBe('3–7 weeks');
    expect(describeRange(6, 21)).toBe('6 days–3 weeks');
    expect(describeRange(7, 28)).toBe('1–4 weeks');
    expect(describeRange(7, 7.2)).toBe('7 days');
  });

  it('labels when an update is expected', () => {
    const label = (day: number) => whenLabel(cadence(WEEKLY, at(day)), at(day));
    expect(label(100)).toBe('In ~5 days');
    expect(label(104)).toBe('Likely tomorrow');
    expect(label(109)).toBe('Later than usual');
    expect(label(420)).toBe('Gone quiet');
    expect(whenLabel(cadence(entries(0), at(1)))).toBeNull();
  });

  it('names no day when none stands out', () => {
    const label = (chances: number[], change: Partial<NextRelease> = {}) =>
      soonLabel({
        days: chances.map((chance, i) => ({ start: midnight(i), chance })),
        out: 0,
        later: 0.2,
        from: midnight(0),
        to: midnight(chances.length - 1),
        chance: 0.7,
        likely: midnight(0),
        likelyChance: chances[0]!,
        wide: false,
        ...change,
      });
    expect(label([0.4, 0.2, 0.2])).toBe('Likely today');
    expect(label([0.25, 0.15, 0.1, 0.1, 0.1])).toBe('Any day now');
    // Only a few percent a day after today.
    const spread = [0.25, ...new Array<number>(12).fill(0.04)];
    expect(label(spread)).toBe('Within 12 days');
    const weeks = [0.25, 0.09, ...new Array<number>(24).fill(0.02)];
    expect(label(weeks, { wide: true, likely: midnight(2), likelyChance: 0.02 })).toBe(
      'Within about 4 weeks',
    );
    expect(label(weeks, { wide: true, likely: midnight(9), likelyChance: 0.02 })).toBeNull();
  });

  it('sorts by the expected day, then quiet ones, then unknown', () => {
    const soon = cadence(WEEKLY, at(100));
    const later = cadence(entries(...range(15, 7, 2)), at(100.1));
    const quiet = cadence(WEEKLY, at(420));
    const keys = [quiet, null, later, soon].map(nextSortTime);
    expect([...keys].sort((a, b) => a - b)).toEqual([
      nextSortTime(soon),
      nextSortTime(later),
      nextSortTime(quiet),
      Number.POSITIVE_INFINITY,
    ]);
  });
});
