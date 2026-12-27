import { describe, expect, it } from 'vitest';
import {
  compactAgo,
  formatDate,
  formatDateTime,
  isDateOnly,
  relativeTime,
} from '../src/lib/format.ts';

const NOW = new Date('2026-07-14T12:00:00.000Z');

describe('relativeTime', () => {
  it('describes past instants at a sensible granularity', () => {
    expect(relativeTime('2026-07-14T11:59:40.000Z', NOW)).toBe('just now');
    expect(relativeTime('2026-07-14T11:10:00.000Z', NOW)).toMatch(/minute/);
    expect(relativeTime('2026-07-13T12:00:00.000Z', NOW)).toMatch(/yesterday|day/);
    expect(relativeTime('2026-05-14T12:00:00.000Z', NOW)).toMatch(/month/);
    expect(relativeTime('2024-07-14T12:00:00.000Z', NOW)).toMatch(/year/);
  });

  it('counts days by the calendar, and says "last" about nothing but yesterday', () => {
    // Local times, so this holds in every time zone. Not on the hour, because noon in Greenwich
    // stands for a date without a time.
    const now = new Date(2026, 11, 24, 9, 1);
    const ago = (...date: [number, number, number, number]) =>
      relativeTime(new Date(...date, 1).toISOString(), now);
    expect(ago(2026, 11, 24, 7)).toBe('2 hours ago');
    expect(ago(2026, 11, 23, 8)).toBe('yesterday');
    expect(ago(2026, 11, 22, 10)).toBe('2 days ago'); // 47 hours
    expect(ago(2026, 11, 12, 9)).toBe('1 week ago');
    expect(ago(2026, 10, 1, 9)).toBe('1 month ago');
    expect(ago(2025, 10, 1, 9)).toBe('1 year ago');
    expect(ago(2026, 11, 24, 10)).toBe('just now'); // a clock that runs ahead
  });

  it('gives no time of day for a date that came without one', () => {
    const day = (iso: string) => relativeTime(iso, new Date(2026, 11, 24, 9));
    expect(day('2026-12-24T12:00:00.000Z')).toBe('today');
    expect(day('2026-12-23T12:00:00.000Z')).toBe('yesterday');
    expect(day('2026-12-21T12:00:00.000Z')).toBe('3 days ago');
  });

  it('returns null for missing or invalid input instead of crashing', () => {
    expect(relativeTime(null, NOW)).toBeNull();
    expect(relativeTime('garbage', NOW)).toBeNull();
  });
});

describe('formatDate', () => {
  it('formats ISO dates and rejects invalid ones', () => {
    expect(formatDate('2026-07-01T00:00:00.000Z')).toBeTruthy();
    expect(formatDate(null)).toBeNull();
    expect(formatDate('nope')).toBeNull();
  });

  it('keeps a date without a time on its day, and shows no time for it', () => {
    const iso = '2026-12-22T12:00:00.000Z';
    expect(isDateOnly(iso)).toBe(true);
    expect(isDateOnly('2026-12-22T12:04:00.000Z')).toBe(false);
    expect(formatDate(iso)).toContain('22');
    expect(formatDateTime(iso)).toBe(formatDate(iso));
    expect(formatDateTime('2026-12-22T12:04:00.000Z')).toMatch(/\d:\d\d/);
  });
});

describe('compactAgo', () => {
  const now = new Date('2026-09-24T12:00:00Z');
  it('uses short units', () => {
    expect(compactAgo('2026-09-24T11:59:40Z', now)).toBe('just now');
    expect(compactAgo('2026-09-24T11:15:00Z', now)).toBe('45m ago');
    expect(compactAgo('2026-09-23T14:00:00Z', now)).toBe('22h ago');
    expect(compactAgo('2026-09-21T12:30:00Z', now)).toBe('3d ago');
    expect(compactAgo('2026-09-03T12:30:00Z', now)).toBe('3w ago');
    expect(compactAgo('2026-06-24T12:00:00Z', now)).toBe('3mo ago');
    expect(compactAgo('2024-09-24T12:00:00Z', now)).toBe('2y ago');
  });
  it('says today for a date without a time, also before noon', () => {
    const morning = new Date(2026, 8, 24, 8);
    expect(compactAgo('2026-09-24T12:00:00Z', morning)).toBe('today');
    expect(compactAgo('2026-09-23T12:00:00Z', morning)).toBe('1d ago');
  });
  it('returns null for missing or invalid dates', () => {
    expect(compactAgo(null, now)).toBeNull();
    expect(compactAgo('nope', now)).toBeNull();
  });
});
