import { describe, expect, it } from 'vitest';
import { isRecentlyUpdated, isUnresolved } from '../src/lib/filtering.ts';
import type { AppRecord } from '../src/shared/types.ts';

const NOW = new Date('2026-07-14T12:00:00.000Z');

function app(overrides: Partial<AppRecord> & { id: string; name: string }): AppRecord {
  return {
    platform: 'apple',
    storeId: overrides.id,
    developer: null,
    iconUrl: null,
    storeUrl: 'https://example.com',
    currentVersion: '1.0',
    previousVersion: null,
    releaseDate: null,
    releaseNotes: null,
    category: null,
    bundleId: null,
    firstTrackedAt: '2026-01-01T00:00:00.000Z',
    lastCheckedAt: null,
    lastUpdatedAt: null,
    checkStatus: 'ok',
    checkError: null,
    updateDetected: false,
    ...overrides,
  };
}

const wikipedia = app({
  id: 'apple:1',
  name: 'Wikipedia',
  developer: 'Wikimedia Foundation',
  lastUpdatedAt: '2026-07-13T00:00:00.000Z',
});
const duolingo = app({
  id: 'google:2',
  name: 'Duolingo',
  platform: 'google',
  developer: 'Duolingo Inc',
  lastUpdatedAt: '2026-06-01T00:00:00.000Z',
  releaseDate: '2026-06-01T00:00:00.000Z',
});
const signal = app({
  id: 'apple:3',
  name: 'Signal',
  developer: 'Signal Foundation',
  releaseDate: '2026-07-10T00:00:00.000Z',
});

describe('isRecentlyUpdated', () => {
  it('goes by the release date the card shows', () => {
    expect(isRecentlyUpdated(signal, NOW)).toBe(true); // released 4 days ago
    expect(isRecentlyUpdated(duolingo, NOW)).toBe(false);
    // Found this week, but released weeks ago: not "updated this week".
    expect(
      isRecentlyUpdated(
        { releaseDate: '2026-06-20T00:00:00.000Z', lastUpdatedAt: '2026-07-13T00:00:00.000Z' },
        NOW,
      ),
    ).toBe(false);
  });

  it('falls back to when the update was found when there is no release date', () => {
    expect(isRecentlyUpdated(wikipedia, NOW)).toBe(true);
  });

  it('counts an app from today before the noon its date stands for', () => {
    const today = { releaseDate: '2026-07-14T12:00:00.000Z', lastUpdatedAt: null };
    expect(isRecentlyUpdated(today, new Date(2026, 6, 14, 8))).toBe(true);
    expect(isRecentlyUpdated(today, new Date(2026, 6, 10, 8))).toBe(false);
  });

  it('ignores unparsable timestamps', () => {
    expect(isRecentlyUpdated({ lastUpdatedAt: 'not a date', releaseDate: null }, NOW)).toBe(false);
  });
});

describe('isUnresolved', () => {
  it('flags configured apps that have never been fetched successfully', () => {
    expect(
      isUnresolved(app({ id: 'apple:1', name: '1', checkStatus: 'error', currentVersion: null })),
    ).toBe(true);
  });

  it('keeps apps with last-known-good data (a failed re-check still gets a card)', () => {
    expect(
      isUnresolved(
        app({
          id: 'apple:2',
          name: 'Two',
          checkStatus: 'error',
          currentVersion: '1.0',
          lastCheckedAt: '2026-07-01T00:00:00.000Z',
        }),
      ),
    ).toBe(false);
    expect(isUnresolved(app({ id: 'apple:3', name: 'Three' }))).toBe(false);
  });
});
