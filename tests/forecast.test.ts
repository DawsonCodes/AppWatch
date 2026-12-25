import { describe, expect, it } from 'vitest';
import type { Rhythm, Source } from '../src/shared/forecast.ts';
import {
  dayOf,
  DEFAULT_MODEL,
  gapsBetween,
  gapShape,
  modelFrom,
  outlookFor,
  quietSpellOn,
  releaseDaysOf,
  releasesOf,
  shareOfDay,
  sourceOfId,
  startOfDay,
  unseenAfter,
  usualHours,
  weekdayOf,
  weightedQuantile,
  windowOf,
} from '../src/shared/forecast.ts';

const HOUR = 3_600_000;
const day = (date: string) => dayOf(Date.parse(`${date}T12:00:00Z`));
/** Noon of a day, a while before and after which nothing special happens. */
const during = (date: string) => Date.parse(`${date}T20:00:00Z`);

/** Release days `every` days apart, ending on `last`. */
function steady(last: string, every: number, count = 20): number[] {
  return Array.from({ length: count }, (_, i) => day(last) - (count - 1 - i) * every);
}

const rhythm = (days: number[], source: Source = 'homebrew'): Rhythm => ({ source, days });
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

describe('days', () => {
  it('begin at midnight on the US west coast', () => {
    // 9 pm in California on the 23rd is already the 24th in UTC.
    expect(dayOf(Date.parse('2026-11-24T05:00:00Z'))).toBe(day('2026-11-23'));
    expect(dayOf(Date.parse('2026-11-24T08:00:00Z'))).toBe(day('2026-11-24'));
    expect(dayOf(startOfDay(day('2026-11-24')))).toBe(day('2026-11-24'));
    expect(weekdayOf(day('2026-11-24'))).toBe(2);
  });

  it('knows when few teams ship', () => {
    expect(quietSpellOn(day('2026-12-24'))).toBe('christmas');
    expect(quietSpellOn(day('2026-12-26'))).toBe('christmas');
    expect(quietSpellOn(day('2026-12-27'))).toBe('newYear');
    expect(quietSpellOn(day('2027-01-02'))).toBe('newYear');
    expect(quietSpellOn(day('2027-01-03'))).toBeNull();
    expect(quietSpellOn(day('2026-07-04'))).toBe('independence');
  });

  it('finds the holidays that move, in any year', () => {
    const holidays = [
      ['2026-05-25', '2026-09-07', '2026-11-26', '2026-11-27'],
      ['2027-05-31', '2027-09-06', '2027-11-25', '2027-11-26'],
      ['2028-05-29', '2028-09-04', '2028-11-23', '2028-11-24'],
    ].flat();
    for (const date of holidays) expect(quietSpellOn(day(date)), date).toBe('holiday');
    expect(quietSpellOn(day('2026-11-25'))).toBeNull();
    expect(quietSpellOn(day('2026-05-18'))).toBeNull();
  });
});

describe('releases', () => {
  const entry = (releaseDate: string | null, detectedAt = '2026-11-20T10:00:00Z') => ({
    version: '1',
    releaseDate,
    releaseNotes: null,
    detectedAt,
  });

  it('are sorted, and use the time of detection without a date', () => {
    const releases = releasesOf([
      entry('2026-11-18T20:00:00Z'),
      entry(null),
      entry('2026-11-10T20:00:00Z'),
      entry('not a date'),
    ]);
    expect(releases.map(({ time }) => new Date(time).getUTCDate())).toEqual([10, 18, 20]);
  });

  it('on the same day count as one', () => {
    const days = releaseDaysOf(
      releasesOf([entry('2026-11-10T15:00:00Z'), entry('2026-11-11T03:00:00Z')]),
    );
    expect(days).toEqual([day('2026-11-10')]);
    expect(gapsBetween([1, 4, 11])).toEqual([3, 7]);
  });

  it('come from the source in the id', () => {
    expect(sourceOfId('apple:100')).toBe('apple');
    expect(sourceOfId('google:com.example')).toBe('google');
    expect(sourceOfId('windows:winget:A.B')).toBe('winget');
    expect(sourceOfId('mac:homebrew:slack')).toBe('homebrew');
    expect(sourceOfId('mac:steam:570')).toBe('steam');
    expect(sourceOfId('windows:roblox-studio')).toBe('feed');
  });
});

describe('outlookFor', () => {
  it('gives every day a chance, and they add up to 100%', () => {
    for (const waited of [0, 1, 3, 10, 40, 300]) {
      for (const source of ['apple', 'google', 'winget', 'steam'] as const) {
        const now = startOfDay(day('2026-10-06') + waited) + 9 * HOUR;
        const { out, chances, later } = outlookFor(
          rhythm(steady('2026-10-06', 7), source),
          now,
          DEFAULT_MODEL,
        );
        expect(out + sum(chances) + later).toBeCloseTo(1, 9);
        for (const chance of [out, later, ...chances]) expect(chance).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('expects a weekly app on its weekday', () => {
    // Tuesdays, seen on a Thursday.
    const outlook = outlookFor(
      rhythm(steady('2026-10-06', 7)),
      during('2026-10-08'),
      DEFAULT_MODEL,
    );
    const window = windowOf(outlook.chances)!;
    expect(outlook.today + window.likely).toBe(day('2026-10-13'));
    expect(outlook.chances[window.likely]).toBeGreaterThan(0.5);
    // Hardly on the weekend before.
    expect(outlook.chances[2]! + outlook.chances[3]!).toBeLessThan(0.05);
  });

  it('counts the time already waited', () => {
    const days = steady('2026-10-06', 7);
    const waiting = outlookFor(rhythm(days), during('2026-10-12'), DEFAULT_MODEL);
    expect(waiting.chances[1]).toBeGreaterThan(0.5);
    const early = outlookFor(rhythm(days), during('2026-10-07'), DEFAULT_MODEL);
    const late = outlookFor(rhythm(days), during('2026-10-23'), DEFAULT_MODEL);
    expect(early.survival).toBeGreaterThan(0.9);
    expect(late.survival).toBeLessThan(0.1);
  });

  it('expects nothing more on the day of the last release', () => {
    const { chances } = outlookFor(
      rhythm(steady('2026-10-06', 1)),
      during('2026-10-06'),
      DEFAULT_MODEL,
    );
    expect(chances[0]).toBe(0);
    expect(chances[1]).toBeGreaterThan(0.4);
  });

  it('only counts what is left of today', () => {
    const days = steady('2026-10-06', 7);
    const start = startOfDay(day('2026-10-13'));
    const at = (hour: number) => outlookFor(rhythm(days), start + hour * HOUR, DEFAULT_MODEL);
    expect(at(1).chances[0]).toBeGreaterThan(at(12).chances[0]!);
    expect(at(12).chances[0]).toBeGreaterThan(at(23).chances[0]!);
  });

  it('expects little at Christmas, and shifts to the days after', () => {
    const chance = (last: string, now: string) => {
      const { chances } = outlookFor(rhythm(steady(last, 2, 25)), during(now), DEFAULT_MODEL);
      return sum(chances.slice(0, 4));
    };
    // The same rhythm on the same weekdays, five weeks apart.
    const usual = chance('2026-11-18', '2026-11-19');
    const christmas = chance('2026-12-23', '2026-12-24');
    expect(usual).toBeGreaterThan(0.7);
    expect(christmas).toBeLessThan(usual * 0.6);
  });

  it('knows that a release may be out before a store shows it', () => {
    const days = steady('2026-10-06', 7);
    const now = during('2026-10-14'); // a day after the usual one
    const google = outlookFor(rhythm(days, 'google'), now, DEFAULT_MODEL);
    const homebrew = outlookFor(rhythm(days, 'homebrew'), now, DEFAULT_MODEL);
    expect(google.out).toBeGreaterThan(0.4);
    expect(google.out).toBeGreaterThan(homebrew.out * 2);
  });

  it('knows that most updates show up in the first hours', () => {
    const unseen = [1, 0.16, 0.04];
    expect([0, 1, 2].map((age) => unseenAfter(unseen, age))).toEqual(unseen);
    expect(unseenAfter(unseen, 0.5)).toBeCloseTo(0.4);
    expect(unseenAfter(unseen, 1.5)).toBeCloseTo(0.08);
    // Past the last known share, none are left after a day.
    expect(unseenAfter(unseen, 2.5)).toBeCloseTo(0.02);
    expect(unseenAfter(unseen, 3)).toBe(0);
    expect(unseenAfter([1], 0.25)).toBe(0.75);
  });

  it('expects a follower right after the platform it follows', () => {
    const days = [0, 9, 14, 33, 41, 60, 66, 80].map((d) => day('2026-07-01') + d);
    const now = startOfDay(days[7]! + 5) + 2 * HOUR;
    const alone = outlookFor(rhythm(days), now, DEFAULT_MODEL);
    const other = { days: [days[7]! + 4], lift: [2, 0] };
    const followed = outlookFor({ ...rhythm(days), company: [other] }, now, DEFAULT_MODEL);
    expect(followed.chances[0]).toBeGreaterThan(alone.chances[0]! * 3);
    // What the other one released before this listing's last release is old news.
    const old = { days: [days[7]! - 1], lift: [2, 0] };
    expect(outlookFor({ ...rhythm(days), company: [old] }, now, DEFAULT_MODEL)).toEqual(alone);
  });

  it('works from two releases, and with irregular ones', () => {
    const few = outlookFor(
      rhythm([day('2026-10-01'), day('2026-10-08')]),
      during('2026-10-09'),
      DEFAULT_MODEL,
    );
    const steadyOne = outlookFor(
      rhythm(steady('2026-10-08', 7)),
      during('2026-10-09'),
      DEFAULT_MODEL,
    );
    const width = ({ chances }: typeof few) => {
      const { from, to } = windowOf(chances)!;
      return to - from;
    };
    expect(width(few)).toBeGreaterThan(width(steadyOne));
  });
});

describe('windowOf', () => {
  it('is the shortest run of days with enough of the chance', () => {
    expect(windowOf([0.1, 0.1, 0.4, 0.3, 0.1])).toEqual({
      from: 2,
      to: 3,
      chance: expect.closeTo(0.7, 9) as number,
      likely: 2,
    });
    // Of two that are as short, the likelier.
    expect(windowOf([0.2, 0.2, 0.3, 0.1], 0.4)).toMatchObject({ from: 1, to: 2, likely: 2 });
    expect(windowOf([0.7, 0.3])).toMatchObject({ from: 0, to: 0, likely: 0 });
  });

  it('is unknown when the days hold too little', () => {
    expect(windowOf([0.2, 0.2])).toBeNull();
    expect(windowOf([])).toBeNull();
  });

  it('names a day of the likeliest week when it ends weeks from now', () => {
    // Day 21 is the likeliest one, but the week before it holds more.
    const days = new Array<number>(30).fill(0.002);
    for (let day = 14; day < 21; day++) days[day] = 0.07;
    days[17] = 0.09;
    days[21] = 0.12;
    days[22] = 0.08;
    expect(windowOf(days)).toMatchObject({ from: 14, to: 22, likely: 17 });
    // Days that are near are told apart one by one.
    expect(windowOf(days.slice(9))).toMatchObject({ from: 5, to: 13, likely: 12 });
  });

  it('names the middle when it spans weeks', () => {
    const flat = [0.03, ...new Array<number>(60).fill(1 / 62)];
    const { from, to, likely } = windowOf(flat)!;
    expect(to - from).toBeGreaterThan(30);
    expect(likely).toBeGreaterThan(from + (to - from) * 0.35);
    expect(likely).toBeLessThan(from + (to - from) * 0.65);
  });
});

describe('small helpers', () => {
  it('read the built-in model without a file', () => {
    expect(modelFrom(null)).toBe(DEFAULT_MODEL);
    expect(sum(DEFAULT_MODEL.hours)).toBeCloseTo(1, 2);
    for (const pace of Object.values(DEFAULT_MODEL.weekdays)) {
      expect(sum(pace)).toBeCloseTo(7, 0);
    }
  });

  it('split a day by the hours releases come at', () => {
    const hours = [0.5, 0.5, ...new Array<number>(22).fill(0)];
    expect(shareOfDay(hours, 0)).toBe(0);
    expect(shareOfDay(hours, 1 / 24)).toBeCloseTo(0.5, 9);
    expect(shareOfDay(hours, 1.5 / 24)).toBeCloseTo(0.75, 9);
    expect(shareOfDay(hours, 1)).toBe(1);
  });

  it('learn the hours a listing ships at', () => {
    const usual = new Array<number>(24).fill(1 / 24);
    const at = (time: string) => ({ time: Date.parse(time), version: null });
    const mornings = Array.from({ length: 20 }, (_, i) =>
      at(`2026-10-${String(i + 1).padStart(2, '0')}T17:30:00Z`),
    );
    const hours = usualHours(mornings, usual);
    expect(sum(hours)).toBeCloseTo(1, 9);
    expect(hours.indexOf(Math.max(...hours))).toBe(10); // 10 am in California
    expect(hours[10]).toBeGreaterThan(0.35);
    // Dates without a time say nothing about the hour.
    const hourless = usualHours([at('2026-10-01T12:00:00Z')], usual);
    for (const share of hourless) expect(share).toBeCloseTo(1 / 24, 9);

    // By the evening, one that ships in the morning isn't coming today.
    const days = steady('2026-10-06', 7);
    const evening = startOfDay(day('2026-10-13')) + 18 * HOUR;
    const known = outlookFor({ ...rhythm(days), hours }, evening, DEFAULT_MODEL);
    const unknown = outlookFor({ ...rhythm(days), hours: usual }, evening, DEFAULT_MODEL);
    expect(known.chances[0]).toBeLessThan(unknown.chances[0]! / 2);
  });

  it('weigh recent gaps more', () => {
    expect(weightedQuantile([3, 1, 2], [1, 1, 1], 0.5)).toBe(2);
    const { typical, low, high } = gapShape([30, 30, 30, 30, 7, 7, 7, 7, 7, 7, 7, 7]);
    expect(typical).toBeCloseTo(7, 5);
    expect(low).toBeLessThanOrEqual(typical);
    expect(high).toBeGreaterThanOrEqual(typical);
  });
});
