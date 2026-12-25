import { describe, expect, it } from 'vitest';
import type { AppGroup, Listing } from '../src/lib/groups.ts';
import type { UpdateYear } from '../src/lib/year.ts';
import { openingOf, weekdayOf, yearOf, yearsOnRecord, yearToSee } from '../src/lib/year.ts';
import type { HistoryFile, VersionHistoryEntry } from '../src/shared/types.ts';

const YEAR = 2027;
/** In local time, like the days of the page. */
const at = (month: number, day: number, hour = 10, year = YEAR) =>
  new Date(year, month - 1, day, hour, 30).toISOString();

const listing = (id: string, more: Partial<Listing> = {}) =>
  ({
    ...{ id, platform: id.slice(0, id.indexOf(':')), storeId: id.slice(id.indexOf(':') + 1) },
    ...{ name: id, source: 'tracked', firstTrackedAt: at(6, 1, 10, YEAR - 1), ...more },
  }) as Listing;
const app = (name: string, ...ids: string[]): AppGroup => ({
  ...{ key: name.toLowerCase(), name, collection: 'x', source: 'tracked', icon: null },
  listings: ids.map((id) => listing(id)),
});
/** The newest first, as the checker keeps them. */
const versions = (...dates: (string | [date: string, notes: string])[]): VersionHistoryEntry[] =>
  dates.map((one, i) => {
    const [releaseDate, releaseNotes] = typeof one === 'string' ? [one, null] : one;
    const version = String(dates.length - i);
    return { version, releaseDate, releaseNotes, detectedAt: releaseDate };
  });
const reviewOf = (
  groups: AppGroup[],
  entries: Record<string, VersionHistoryEntry[]>,
  year = YEAR,
): UpdateYear => yearOf(year, groups, { schemaVersion: 1, entries } satisfies HistoryFile);

const before = at(11, 1, 10, YEAR - 1);
const [one, two, three] = [app('One', 'apple:1'), app('Two', 'apple:2'), app('Three', 'apple:3')];

describe('who shipped the most', () => {
  it('is counted per app, and on which of its platforms', () => {
    const both = app('Both', 'apple:9', 'google:a.b');
    const { updates, apps } = reviewOf([one, both], {
      'apple:1': versions(at(3, 1), at(2, 1), before),
      'apple:9': versions(at(3, 1), before),
      'google:a.b': versions(at(5, 1), at(4, 1), before),
    });
    expect(updates).toBe(5);
    expect(apps.map(({ group, updates, on }) => [group.name, updates, on])).toEqual([
      ['Both', 3, [...[{ platform: 'apple', updates: 1 }], { platform: 'google', updates: 2 }]],
      ['One', 2, [{ platform: 'apple', updates: 2 }]],
    ]);
  });

  it('is only about that year', () => {
    const entries = {
      'apple:1': versions(at(1, 1, 0, YEAR + 1), at(12, 31, 23), at(1, 1, 0), at(12, 31, 23, 2026)),
    };
    expect(reviewOf([one], entries).updates).toBe(2);
    expect(reviewOf([one], entries, YEAR + 1).updates).toBe(1);
    expect(reviewOf([one], entries, YEAR + 2)).toMatchObject({
      ...{ updates: 0, apps: [], busiest: null, streak: null, wait: null, opening: null },
    });
  });

  it('counts one post for Windows and Mac once', () => {
    const game = app('Game', 'windows:steam:1', 'mac:steam:1');
    const entries = versions(at(3, 1), at(2, 1));
    const { updates, apps } = reviewOf([game], {
      'windows:steam:1': entries,
      'mac:steam:1': entries,
    });
    expect(updates).toBe(2);
    expect(apps[0]!.on).toEqual([{ platform: 'windows', updates: 2 }]);
  });

  it('leaves out what was only there when AppWatch looked for the first time', () => {
    const [first] = versions(at(9, 1));
    const entries = (releaseDate: string | null) => ({ 'apple:1': [{ ...first!, releaseDate }] });
    expect(reviewOf([one], entries(null)).updates).toBe(0);
    expect(reviewOf([one], entries(at(8, 30))).updates).toBe(1);
  });

  it('puts apps with as many updates in the order of their names', () => {
    const entries = {
      'apple:1': versions(at(2, 1)),
      'apple:2': versions(at(2, 1)),
      'apple:3': versions(at(2, 1)),
    };
    const { apps } = reviewOf([two, three, one], entries);
    expect(apps.map(({ group }) => group.name)).toEqual(['One', 'Three', 'Two']);
  });
});

describe('the days of a year', () => {
  it('are all there, in local time', () => {
    const { days } = reviewOf([one], { 'apple:1': versions(at(3, 28, 0), at(3, 27, 23)) });
    expect(days).toHaveLength(365);
    expect([days[0]!.key, days[364]!.key]).toEqual(['2027-01-01', '2027-12-31']);
    expect(days.filter(({ updates }) => updates > 0).map(({ key }) => key)).toEqual([
      ...['2027-03-27', '2027-03-28'],
    ]);
    const leap = reviewOf([one], { 'apple:1': versions(at(12, 31, 10, 2028)) }, 2028).days;
    expect(leap).toHaveLength(366);
    expect(leap[59]!.key).toBe('2028-02-29');
    expect(leap[365]!.updates).toBe(1);
  });

  it('have a busiest one: with the most apps, then with the most updates, then the first', () => {
    const busiest = (entries: Record<string, VersionHistoryEntry[]>) =>
      reviewOf([one, two], entries).busiest?.key;
    // Four updates of one app are no match for two apps.
    const often = [at(5, 5, 14), at(5, 5, 13), at(5, 5, 12), at(5, 5, 11)];
    expect(
      busiest({
        'apple:1': versions(at(7, 7), at(6, 6), ...often),
        'apple:2': versions(at(7, 7), at(6, 6)),
      }),
    ).toBe('2027-06-06');
    expect(
      busiest({
        'apple:1': versions(at(7, 7, 11), at(7, 7), at(6, 6), ...often),
        'apple:2': versions(at(7, 7), at(6, 6)),
      }),
    ).toBe('2027-07-07');
  });

  it('add up to the days of the week, from Monday on', () => {
    expect(weekdayOf(new Date(2027, 0, 4))).toBe(0);
    expect(weekdayOf(new Date(2027, 0, 3))).toBe(6);
    // Older versions that only got the date of the one after them don't count.
    const { weekdays, updates } = reviewOf([one, two], {
      'apple:1': versions(at(1, 5), at(1, 4), at(1, 4), at(1, 4)),
      'apple:2': versions(at(1, 4)),
    });
    expect(updates).toBe(5);
    expect(weekdays).toEqual([2, 1, 0, 0, 0, 0, 0]);
  });
});

describe('the longest streak', () => {
  const days = (month: number, from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => at(month, to - i));

  it('is about every day in a row, on any platform', () => {
    const both = app('Both', 'apple:9', 'google:a.b');
    const { streak } = reviewOf([one, both], {
      'apple:1': versions(...days(5, 1, 3)),
      'apple:9': versions(at(4, 3), at(4, 1)),
      'google:a.b': versions(at(4, 6), at(4, 4), at(4, 3), at(4, 2)),
    });
    expect(streak).toEqual({
      ...{ group: both, days: 4 },
      ...{ from: new Date(2027, 3, 1), to: new Date(2027, 3, 4) },
    });
  });

  it('is the later one of two that are as long, and has three days at least', () => {
    const entries = {
      'apple:1': versions(...days(5, 1, 3)),
      'apple:2': versions(...days(8, 1, 3)),
    };
    expect(reviewOf([two, one], entries).streak?.group).toBe(two);
    expect(reviewOf([one], { 'apple:1': versions(...days(5, 1, 2)) }).streak).toBeNull();
  });
});

describe('the longest wait', () => {
  it('ends in that year, wherever it began', () => {
    const { wait } = reviewOf([one, two], {
      'apple:1': versions(at(9, 1), at(4, 1), before),
      'apple:2': versions(at(12, 31, 10, YEAR + 1), at(3, 1), at(3, 1, 10, YEAR - 1)),
    });
    expect(wait).toMatchObject({ group: two, days: 365, listing: { id: 'apple:2' } });
    expect(wait!.until.getMonth()).toBe(2);
  });

  it('is nothing special below two months', () => {
    expect(reviewOf([one], { 'apple:1': versions(at(5, 1), at(3, 10)) }).wait).toBeNull();
    expect(reviewOf([one], { 'apple:1': versions(at(5, 1), at(3, 1)) }).wait?.days).toBe(61);
  });

  it('is never one of a package manager, which may be late itself', () => {
    const app1 = app('App', 'windows:winget:A.B', 'mac:homebrew:ab', 'windows:steam:1');
    const { wait } = reviewOf([app1], {
      'windows:winget:A.B': versions(at(12, 1), at(1, 1)),
      'mac:homebrew:ab': versions(at(12, 1), at(1, 1)),
      'windows:steam:1': versions(at(12, 1), at(8, 1)),
    });
    expect(wait?.listing.id).toBe('windows:steam:1');
  });
});

describe('the most used words', () => {
  it('are what a note begins with, without a bullet or a full stop', () => {
    expect(openingOf('• Bug fixes.\n• More')).toBe('Bug fixes');
    expect(openingOf('  We fixed bugs! Thanks for using it.')).toBe('We fixed bugs');
    expect(openingOf('Version 2.0 is here\nWith a new look')).toBe('Version 2.0 is here');
    expect(openingOf('What’s new:\n- This')).toBe('What’s new');
    expect(openingOf('---\nThis')).toBe('');
    expect(openingOf('')).toBe('');
  });

  it('are the ones that several apps begin with, however they write them', () => {
    const noted = (...notes: string[]) =>
      versions(...notes.map((text, i): [string, string] => [at(12 - i, 1), text]));
    const entries = {
      // The same one over and over is just that app's own text.
      'apple:1': noted(...Array.from({ length: 6 }, () => 'We update the app every week.')),
      'apple:2': noted('Bug fixes.', 'BUG FIXES', 'Bug fixes'),
      'apple:3': noted('Bug fixes. And more', 'Something else'),
    };
    expect(reviewOf([one, two, three], entries).opening).toEqual({
      ...{ text: 'Bug fixes', updates: 4, apps: 2 },
    });
    expect(reviewOf([one, two], entries).opening).toBeNull();
    const twice = { 'apple:1': noted('Bug fixes'), 'apple:2': noted('Bug fixes') };
    expect(reviewOf([one, two], twice).opening).toBeNull();
  });
});

describe('how much of a year is on record', () => {
  it('says since when most of the others are', () => {
    const four = app('Four', 'apple:4');
    const entries = {
      'apple:1': versions(at(2, 1), before),
      'apple:2': versions(at(10, 1), at(9, 20)),
      'apple:3': versions(at(10, 1), at(9, 2)),
      'apple:4': versions(at(6, 1)),
    };
    const { record } = reviewOf([one, two, three, four], entries);
    expect(record).toEqual({ listings: 4, whole: 1, mostSince: new Date(2027, 8, 1) });
    // Half of them aren't most of them.
    expect(reviewOf([one, two, four], entries).record).toEqual({
      ...{ listings: 3, whole: 1, mostSince: null },
    });
    expect(reviewOf([one], entries).record).toEqual({ listings: 1, whole: 1, mostSince: null });
  });

  it('is only about what the site tracks', () => {
    const local = { ...one, listings: [listing('apple:1', { source: 'local' })] };
    const review = reviewOf([local], { 'apple:1': versions(at(2, 1), before) });
    expect(review.record.listings).toBe(0);
    expect(review.updates).toBe(0);
  });
});

describe('the years that there are', () => {
  const since = (year: number, more: Partial<Listing> = {}): AppGroup => ({
    ...one,
    listings: [listing('apple:1', { firstTrackedAt: at(9, 1, 10, year), ...more })],
  });
  const now = new Date(2028, 5, 1);

  it('begin with the first app that was tracked', () => {
    expect(yearsOnRecord([since(2027), since(2026)], now)).toEqual([2026, 2027, 2028]);
    expect(yearsOnRecord([since(2028)], now)).toEqual([2028]);
    // Not with one that someone saved in their browser.
    expect(yearsOnRecord([since(2026, { source: 'local' }), since(2028)], now)).toEqual([2028]);
    expect(yearsOnRecord([], now)).toEqual([2028]);
  });

  it('are looked back at in January, too', () => {
    const years = [2026, 2027];
    expect(yearToSee(years, new Date(2026, 11, 31))).toBe(2026);
    expect(yearToSee(years, new Date(2027, 0, 31))).toBe(2026);
    expect(yearToSee(years, new Date(2027, 1, 1))).toBe(2027);
    expect(yearToSee([2027], new Date(2027, 0, 5))).toBe(2027);
    // The clock of this computer is years behind.
    expect(yearToSee(yearsOnRecord([since(2030)], now), now)).toBe(2030);
  });
});
