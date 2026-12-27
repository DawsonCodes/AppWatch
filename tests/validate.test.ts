import { describe, expect, it } from 'vitest';
import { FIRST_CHECKS } from '../src/shared/checks.ts';
import { DEFAULT_MODEL } from '../src/shared/forecast.ts';
import type { AppRecord } from '../src/shared/types.ts';
import {
  validateAppsFile,
  validateForecastLogFile,
  validateForecastModelFile,
  validateHistoryFile,
  validateStatusFile,
} from '../src/shared/validate.ts';

const validApp: AppRecord = {
  id: 'apple:100',
  platform: 'apple',
  storeId: '100',
  name: 'Example',
  developer: 'Example Corp',
  iconUrl: null,
  storeUrl: 'https://apps.apple.com/us/app/id100',
  currentVersion: '1.0.0',
  previousVersion: null,
  releaseDate: '2026-07-01T00:00:00.000Z',
  releaseNotes: null,
  category: null,
  bundleId: null,
  firstTrackedAt: '2026-07-14T00:00:00.000Z',
  lastCheckedAt: '2026-07-14T00:00:00.000Z',
  lastUpdatedAt: null,
  checkStatus: 'ok',
  checkError: null,
  updateDetected: false,
};

describe('validateAppsFile', () => {
  it('accepts a valid file including the empty initial state', () => {
    expect(validateAppsFile({ schemaVersion: 1, generatedAt: null, apps: [] })).toEqual([]);
    expect(
      validateAppsFile({
        schemaVersion: 1,
        generatedAt: '2026-07-14T00:00:00.000Z',
        apps: [validApp],
      }),
    ).toEqual([]);
  });

  it('rejects structural problems with specific messages', () => {
    expect(validateAppsFile(null)).not.toEqual([]);
    expect(validateAppsFile({ schemaVersion: 2, generatedAt: null, apps: [] })).toContainEqual(
      expect.stringContaining('schemaVersion'),
    );
    expect(
      validateAppsFile({ schemaVersion: 1, generatedAt: null, apps: [{ ...validApp, name: '' }] }),
    ).toContainEqual(expect.stringContaining('name'));
    expect(
      validateAppsFile({
        schemaVersion: 1,
        generatedAt: null,
        apps: [{ ...validApp, platform: 'linux' }],
      }),
    ).toContainEqual(expect.stringContaining('platform'));
    expect(
      validateAppsFile({
        schemaVersion: 1,
        generatedAt: null,
        apps: [{ ...validApp, id: 'mismatched' }],
      }),
    ).toContainEqual(expect.stringContaining('id'));
  });

  it('rejects duplicate app ids', () => {
    expect(
      validateAppsFile({ schemaVersion: 1, generatedAt: null, apps: [validApp, validApp] }),
    ).toContainEqual(expect.stringContaining('duplicate'));
  });

  it('accepts records without the extended metadata fields (pre-1.1 data)', () => {
    // validApp deliberately has no price/rating/etc — exactly like data
    // generated before the fields existed.
    expect(validateAppsFile({ schemaVersion: 1, generatedAt: null, apps: [validApp] })).toEqual([]);
  });

  it('accepts well-typed extended metadata and rejects bad values', () => {
    const extended = {
      ...validApp,
      price: 'Free',
      contentRating: '4+',
      requiresOs: 'iOS 15.0 or later',
      sizeBytes: 123456,
      rating: 4.5,
      ratingCount: 1000,
      developerWebsite: 'https://example.com',
    };
    expect(validateAppsFile({ schemaVersion: 1, generatedAt: null, apps: [extended] })).toEqual([]);
    expect(
      validateAppsFile({
        schemaVersion: 1,
        generatedAt: null,
        apps: [{ ...validApp, rating: 9 }],
      }),
    ).toContainEqual(expect.stringContaining('rating'));
    expect(
      validateAppsFile({
        schemaVersion: 1,
        generatedAt: null,
        apps: [{ ...validApp, sizeBytes: 'big' }],
      }),
    ).toContainEqual(expect.stringContaining('sizeBytes'));
    expect(
      validateAppsFile({
        schemaVersion: 1,
        generatedAt: null,
        apps: [{ ...validApp, price: 42 }],
      }),
    ).toContainEqual(expect.stringContaining('price'));
  });
});

describe('validateHistoryFile', () => {
  const entry = {
    version: '1.0.0',
    releaseDate: null,
    releaseNotes: 'Notes',
    detectedAt: '2026-07-14T00:00:00.000Z',
  };

  it('accepts valid history including the empty initial state', () => {
    expect(validateHistoryFile({ schemaVersion: 1, entries: {} })).toEqual([]);
    expect(validateHistoryFile({ schemaVersion: 1, entries: { 'apple:100': [entry] } })).toEqual(
      [],
    );
  });

  it('rejects duplicate versions within one app history', () => {
    expect(
      validateHistoryFile({ schemaVersion: 1, entries: { 'apple:100': [entry, entry] } }),
    ).toContainEqual(expect.stringContaining('duplicate version'));
  });

  it('accepts version-less entries identified by release date', () => {
    const dated = { ...entry, version: null, releaseDate: '2026-09-20T00:00:00.000Z' };
    expect(validateHistoryFile({ schemaVersion: 1, entries: { 'google:a.b': [dated] } })).toEqual(
      [],
    );
    expect(
      validateHistoryFile({ schemaVersion: 1, entries: { 'google:a.b': [dated, dated] } }),
    ).toContainEqual(expect.stringContaining('duplicate release'));
    expect(
      validateHistoryFile({
        schemaVersion: 1,
        entries: { 'google:a.b': [{ ...dated, releaseDate: null }] },
      }),
    ).toContainEqual(expect.stringContaining('required when version is null'));
  });

  it('rejects entries with missing fields', () => {
    expect(
      validateHistoryFile({ schemaVersion: 1, entries: { 'apple:100': [{ version: '1' }] } }),
    ).toContainEqual(expect.stringContaining('detectedAt'));
  });
});

describe('validateStatusFile', () => {
  it('accepts valid status files', () => {
    expect(
      validateStatusFile({
        schemaVersion: 1,
        lastRunAt: null,
        lastSuccessAt: null,
        totalApps: 0,
        okCount: 0,
        errorCount: 0,
        updatesDetected: 0,
      }),
    ).toEqual([]);
  });

  it('knows what the count of all checks looks like', () => {
    const status = {
      schemaVersion: 1,
      lastRunAt: null,
      lastSuccessAt: null,
      totalApps: 0,
      okCount: 0,
      errorCount: 0,
      updatesDetected: 0,
    };
    expect(validateStatusFile({ ...status, checks: FIRST_CHECKS })).toEqual([]);
    expect(validateStatusFile({ ...status, checks: null })).not.toEqual([]);
    expect(validateStatusFile({ ...status, checks: { runs: 5 } })).not.toEqual([]);
    expect(
      validateStatusFile({ ...status, checks: { ...FIRST_CHECKS, seconds: -1 } }),
    ).toHaveLength(1);
  });

  it('rejects negative or non-integer counters', () => {
    expect(
      validateStatusFile({
        schemaVersion: 1,
        lastRunAt: null,
        lastSuccessAt: null,
        totalApps: -1,
        okCount: 0,
        errorCount: 0,
        updatesDetected: 0,
      }),
    ).toContainEqual(expect.stringContaining('totalApps'));
  });
});

describe('desktop listings and announcement links', () => {
  const desktop: AppRecord = {
    ...validApp,
    id: 'windows:respondus-lockdown-browser',
    platform: 'windows',
    storeId: 'respondus-lockdown-browser',
    storeUrl: 'https://web.respondus.com/he/lockdownbrowser/',
    releaseUrl: 'https://support.respondus.com/hc/en-us/articles/1',
  };

  it('accepts Windows and Mac records with a release link', () => {
    expect(validateAppsFile({ schemaVersion: 1, generatedAt: null, apps: [desktop] })).toEqual([]);
    expect(
      validateAppsFile({
        schemaVersion: 1,
        generatedAt: null,
        apps: [{ ...desktop, id: 'mac:respondus-lockdown-browser', platform: 'mac' }],
      }),
    ).toEqual([]);
  });

  it('rejects unknown platforms and non-https links', () => {
    expect(
      validateAppsFile({
        schemaVersion: 1,
        generatedAt: null,
        apps: [{ ...desktop, id: 'linux:x', platform: 'linux', storeId: 'x' }],
      }),
    ).toEqual([expect.stringContaining('platform: expected one of')]);
    expect(
      validateAppsFile({
        schemaVersion: 1,
        generatedAt: null,
        apps: [{ ...desktop, releaseUrl: 'javascript:alert(1)' }],
      }),
    ).toEqual(['apps[0].releaseUrl: expected https URL or null']);
  });

  it('checks history entry links', () => {
    const entry = {
      version: '2.1.6.02',
      releaseDate: '2026-09-28T15:00:00.000Z',
      releaseNotes: null,
      detectedAt: '2026-10-21T00:00:00.000Z',
    };
    expect(
      validateHistoryFile({
        schemaVersion: 1,
        entries: {
          'windows:respondus-lockdown-browser': [
            { ...entry, url: null },
            {
              ...entry,
              version: '2.1.6.01',
              url: 'https://support.respondus.com/hc/en-us/articles/2',
            },
          ],
        },
      }),
    ).toEqual([]);
    expect(
      validateHistoryFile({
        schemaVersion: 1,
        entries: { x: [{ ...entry, url: 'http://insecure.example' }] },
      }),
    ).toEqual(['entries["x"][0].url: expected https URL or null']);
  });
});

describe('forecast files', () => {
  const model = {
    schemaVersion: 2,
    trainedAt: '2026-11-02T00:00:00.000Z',
    ...DEFAULT_MODEL,
    listings: {
      'windows:winget:app': {
        follows: [{ id: 'mac:homebrew:app', lift: [1.2, 0] }],
        replay: { results: '1011', medianErrorDays: 1 },
        live: { forecasts: 3, hits: 2, medianErrorDays: 1 },
      },
    },
    replay: { forecasts: 10, hits: 7, medianErrorDays: 1.5 },
    live: null,
  };
  const withListing = (entry: object) => ({ ...model, listings: { 'apple:1': entry } });

  it('accepts a valid model and rejects broken ones', () => {
    expect(validateForecastModelFile(model)).toEqual([]);
    const broken = [
      null,
      { ...model, schemaVersion: 1 },
      { ...model, effects: { ...model.effects, weekday: 'much' } },
      { ...model, effects: { base: 1 } },
      { ...model, weekdays: { ...model.weekdays, apple: [1, 1] } },
      { ...model, usualGap: { ...model.usualGap, google: 0 } },
      { ...model, unseen: { ...model.unseen, google: [1, 1.5] } },
      { ...model, hours: [1] },
      { ...model, live: { forecasts: 2, hits: 3, medianErrorDays: 1 } },
      withListing({ follows: [{ id: 'apple:2' }] }),
      withListing({ replay: { results: 'yes', medianErrorDays: 1 } }),
    ];
    for (const value of broken) expect(validateForecastModelFile(value)).not.toEqual([]);
  });

  it('accepts a valid forecast log and rejects broken ones', () => {
    const open = {
      madeAt: '2026-11-02T00:00:00.000Z',
      after: '2026-11-01T00:00:00.000Z',
      from: '2026-11-03T00:00:00.000Z',
      to: '2026-11-06T00:00:00.000Z',
      point: '2026-11-04T00:00:00.000Z',
      chance: 0.68,
    };
    const scored = { ...open, actual: '2026-11-05T00:00:00.000Z', hit: true, errorDays: 1 };
    const log = { schemaVersion: 1, listings: { 'apple:1': { open, scored: [scored] } } };
    expect(validateForecastLogFile(log)).toEqual([]);
    expect(
      validateForecastLogFile({
        schemaVersion: 1,
        listings: { 'apple:1': { open: { ...open, from: 'soon' }, scored: [] } },
      }),
    ).not.toEqual([]);
    expect(
      validateForecastLogFile({
        schemaVersion: 1,
        listings: { 'apple:1': { open: { ...open, chance: 68 }, scored: [] } },
      }),
    ).not.toEqual([]);
    expect(
      validateForecastLogFile({
        schemaVersion: 1,
        listings: { 'apple:1': { open: null, scored: [{ ...scored, hit: 'yes' }] } },
      }),
    ).not.toEqual([]);
  });
});
