import { describe, expect, it } from 'vitest';
import {
  appendHistory,
  backfillReleases,
  hasMeaningfulChange,
  isDateOnlyUpdate,
  mergeFailure,
  mergeSnapshot,
  tidySteamNotes,
} from '../scripts/lib/merge.ts';
import type { AppSnapshot } from '../scripts/lib/providers/types.ts';
import type { AppRecord, AppsFile, HistoryFile } from '../src/shared/types.ts';

const NOW = '2026-07-14T12:00:00.000Z';
const LATER = '2026-07-15T12:00:00.000Z';

const snapshot: AppSnapshot = {
  platform: 'apple',
  storeId: '100',
  name: 'Example',
  developer: 'Example Corp',
  iconUrl: 'https://is1-ssl.mzstatic.com/icon.png',
  storeUrl: 'https://apps.apple.com/us/app/id100',
  version: '1.0.0',
  releaseDate: '2026-07-01T00:00:00.000Z',
  releaseNotes: 'Initial release',
  category: 'Utilities',
  bundleId: 'com.example.app',
  price: 'Free',
  contentRating: '4+',
  requiresOs: 'iOS 15.0 or later',
  sizeBytes: 120_000_000,
  rating: 4.62,
  ratingCount: 12_345,
  developerWebsite: 'https://example.com',
};

describe('mergeSnapshot — first check', () => {
  it('creates a record whose history starts from the first real snapshot', () => {
    const { record, history, outcome } = mergeSnapshot(undefined, [], snapshot, NOW);
    expect(outcome).toBe('new');
    expect(record.id).toBe('apple:100');
    expect(record.currentVersion).toBe('1.0.0');
    expect(record.previousVersion).toBeNull();
    expect(record.firstTrackedAt).toBe(NOW);
    expect(record.lastUpdatedAt).toBeNull();
    expect(record.updateDetected).toBe(false);
    expect(record.checkStatus).toBe('ok');
    expect(history).toEqual([
      {
        version: '1.0.0',
        releaseDate: snapshot.releaseDate,
        releaseNotes: 'Initial release',
        detectedAt: NOW,
      },
    ]);
  });

  it('records a version-less listing by its release date', () => {
    const { record, history } = mergeSnapshot(undefined, [], { ...snapshot, version: null }, NOW);
    expect(record.currentVersion).toBeNull();
    expect(history).toEqual([
      {
        version: null,
        releaseDate: snapshot.releaseDate,
        releaseNotes: 'Initial release',
        detectedAt: NOW,
      },
    ]);
  });

  it('starts with empty history when neither a version nor a release date exists', () => {
    const { history } = mergeSnapshot(
      undefined,
      [],
      { ...snapshot, version: null, releaseDate: null },
      NOW,
    );
    expect(history).toEqual([]);
  });
});

describe('mergeSnapshot — updates', () => {
  const base = mergeSnapshot(undefined, [], snapshot, NOW);

  it('detects a version change, preserving the previous version and history', () => {
    const next: AppSnapshot = {
      ...snapshot,
      version: '2.0.0',
      releaseDate: '2026-07-14T00:00:00.000Z',
      releaseNotes: 'Big redesign',
    };
    const { record, history, outcome } = mergeSnapshot(base.record, base.history, next, LATER);
    expect(outcome).toBe('updated');
    expect(record.currentVersion).toBe('2.0.0');
    expect(record.previousVersion).toBe('1.0.0');
    expect(record.lastUpdatedAt).toBe(LATER);
    expect(record.updateDetected).toBe(true);
    expect(record.firstTrackedAt).toBe(NOW);
    expect(history.map((h) => h.version)).toEqual(['2.0.0', '1.0.0']);
    expect(history[0]?.releaseNotes).toBe('Big redesign');
  });

  it('reports unchanged when the version is identical, refreshing metadata only', () => {
    const { record, history, outcome } = mergeSnapshot(
      base.record,
      base.history,
      { ...snapshot, releaseNotes: 'Initial release (edited)' },
      LATER,
    );
    expect(outcome).toBe('unchanged');
    expect(record.currentVersion).toBe('1.0.0');
    expect(record.previousVersion).toBeNull();
    expect(record.updateDetected).toBe(false);
    expect(record.lastCheckedAt).toBe(LATER);
    expect(record.releaseNotes).toBe('Initial release (edited)');
    expect(history).toHaveLength(1);
  });

  it('does not duplicate history when a known version reappears', () => {
    const v2 = mergeSnapshot(base.record, base.history, { ...snapshot, version: '2.0.0' }, LATER);
    const rollback = mergeSnapshot(
      v2.record,
      v2.history,
      { ...snapshot, version: '1.0.0' },
      '2026-07-16T00:00:00.000Z',
    );
    expect(rollback.outcome).toBe('updated');
    expect(rollback.record.currentVersion).toBe('1.0.0');
    expect(rollback.history.map((h) => h.version)).toEqual(['2.0.0', '1.0.0']);
  });

  it('keeps existing values when the store stops providing optional fields', () => {
    const { record } = mergeSnapshot(
      base.record,
      base.history,
      { ...snapshot, developer: null, iconUrl: null, category: null, price: null, rating: null },
      LATER,
    );
    expect(record.developer).toBe('Example Corp');
    expect(record.iconUrl).toBe('https://is1-ssl.mzstatic.com/icon.png');
    expect(record.category).toBe('Utilities');
    expect(record.price).toBe('Free');
    expect(record.rating).toBe(4.62);
  });

  it('stores the extended metadata fields on new and merged records', () => {
    expect(base.record.contentRating).toBe('4+');
    expect(base.record.requiresOs).toBe('iOS 15.0 or later');
    expect(base.record.sizeBytes).toBe(120_000_000);
    expect(base.record.ratingCount).toBe(12_345);
    expect(base.record.developerWebsite).toBe('https://example.com');
    const merged = mergeSnapshot(base.record, base.history, { ...snapshot, rating: 4.7 }, LATER);
    expect(merged.record.rating).toBe(4.7);
  });
});

describe('version-less listings (Google Play "Varies with device")', () => {
  const noVersion: AppSnapshot = {
    ...snapshot,
    platform: 'google',
    storeId: 'com.example',
    version: null,
    releaseDate: '2026-09-20T10:00:00.000Z',
    releaseNotes: 'Old notes',
  };
  const base = mergeSnapshot(undefined, [], noVersion, NOW);

  it('detects an update when the store release date moves forward', () => {
    const next = { ...noVersion, releaseDate: '2026-09-23T08:00:00.000Z', releaseNotes: 'New' };
    const { record, history, outcome } = mergeSnapshot(base.record, base.history, next, LATER);
    expect(outcome).toBe('updated');
    expect(record.updateDetected).toBe(true);
    expect(record.lastUpdatedAt).toBe(LATER);
    expect(record.currentVersion).toBeNull();
    expect(record.previousVersion).toBeNull(); // never invented
    expect(record.releaseNotes).toBe('New');
    expect(history.map((h) => h.releaseDate)).toEqual([
      '2026-09-23T08:00:00.000Z',
      '2026-09-20T10:00:00.000Z',
    ]);
    expect(history[0]?.version).toBeNull();
  });

  it('ignores an unchanged or backwards release date', () => {
    const same = mergeSnapshot(base.record, base.history, noVersion, LATER);
    expect(same.outcome).toBe('unchanged');
    expect(same.history).toHaveLength(1);
    const older = mergeSnapshot(
      base.record,
      base.history,
      { ...noVersion, releaseDate: '2026-09-01T00:00:00.000Z' },
      LATER,
    );
    expect(older.outcome).toBe('unchanged');
    expect(older.record.updateDetected).toBe(false);
  });

  it('backfills the current release for listings tracked before this detection existed', () => {
    // Existing data: record with no version and an empty history.
    const { history, outcome } = mergeSnapshot(base.record, [], noVersion, LATER);
    expect(outcome).toBe('unchanged');
    expect(history).toEqual([
      {
        version: null,
        releaseDate: '2026-09-20T10:00:00.000Z',
        releaseNotes: 'Old notes',
        detectedAt: LATER,
      },
    ]);
  });

  it('leaves versioned listings to the version check', () => {
    expect(
      isDateOnlyUpdate(
        { currentVersion: '1.0', releaseDate: '2026-09-01T00:00:00.000Z' },
        { version: '1.0', releaseDate: '2026-09-02T00:00:00.000Z' },
      ),
    ).toBe(false);
  });

  it('counts a newer release when the store stops (or starts) giving a version', () => {
    expect(
      isDateOnlyUpdate(
        { currentVersion: '1.0', releaseDate: '2026-09-01T00:00:00.000Z' },
        { version: null, releaseDate: '2026-09-02T00:00:00.000Z' },
      ),
    ).toBe(true);
    expect(
      isDateOnlyUpdate(
        { currentVersion: null, releaseDate: '2026-09-01T00:00:00.000Z' },
        { version: '2.0', releaseDate: '2026-09-02T00:00:00.000Z' },
      ),
    ).toBe(true);
  });
});

describe('listings that switch between a version and "Varies with device"', () => {
  // As recorded for Roblox on Google Play: the store gave a version once,
  // then went back to "Varies with device" for later releases.
  const play: AppSnapshot = {
    ...snapshot,
    platform: 'google',
    storeId: 'com.roblox.client',
    version: null,
    releaseDate: '2026-10-21T19:40:00.000Z',
    releaseNotes: null,
  };
  const first = mergeSnapshot(undefined, [], play, '2026-10-22T04:44:00.000Z');
  const withVersion = mergeSnapshot(
    first.record,
    first.history,
    { ...play, version: '2.744.1081' },
    '2026-10-22T21:35:00.000Z',
  );

  it('fills the version into the same release instead of listing it twice', () => {
    expect(withVersion.record.currentVersion).toBe('2.744.1081');
    expect(withVersion.outcome).toBe('unchanged');
    expect(withVersion.history).toEqual([
      {
        version: '2.744.1081',
        releaseDate: '2026-10-21T19:40:00.000Z',
        releaseNotes: null,
        detectedAt: '2026-10-22T04:44:00.000Z',
      },
    ]);
  });

  it('keeps the version while the store reports the same release without one', () => {
    const same = mergeSnapshot(withVersion.record, withVersion.history, play, LATER);
    expect(same.record.currentVersion).toBe('2.744.1081');
    expect(same.outcome).toBe('unchanged');
    expect(same.history).toHaveLength(1);
  });

  it('detects the next release and stops showing the old version for it', () => {
    const next = mergeSnapshot(
      withVersion.record,
      withVersion.history,
      { ...play, releaseDate: '2026-10-28T17:00:00.000Z' },
      '2026-10-30T17:51:00.000Z',
    );
    expect(next.outcome).toBe('updated');
    expect(next.record).toMatchObject({
      currentVersion: null,
      previousVersion: '2.744.1081',
      releaseDate: '2026-10-28T17:00:00.000Z',
      lastUpdatedAt: '2026-10-30T17:51:00.000Z',
      updateDetected: true,
    });
    expect(next.history.map((entry) => entry.version)).toEqual([null, '2.744.1081']);
  });

  it('repairs records that kept an old version and duplicate entries', () => {
    // The state the old logic left behind: three newer releases recorded,
    // the Oct 21 release listed twice, and the Oct 21 version still "current".
    const stale = {
      ...withVersion.record,
      releaseDate: '2026-11-11T20:08:38.000Z',
      lastUpdatedAt: '2026-10-22T04:44:39.869Z',
    };
    const entry = (version: string | null, releaseDate: string) => ({
      version,
      releaseDate,
      releaseNotes: null,
      detectedAt: NOW,
    });
    const history = [
      entry(null, '2026-11-11T20:08:38.000Z'),
      entry(null, '2026-11-04T17:57:00.000Z'),
      entry('2.744.1081', '2026-10-21T19:40:00.000Z'),
      entry(null, '2026-10-21T19:40:00.000Z'),
    ];
    const healed = mergeSnapshot(
      stale,
      history,
      { ...play, releaseDate: '2026-11-11T20:08:38.000Z' },
      LATER,
    );
    expect(healed.record.currentVersion).toBeNull();
    expect(healed.record.previousVersion).toBe('2.744.1081');
    expect(healed.history.map((e) => [e.version, e.releaseDate?.slice(0, 10)])).toEqual([
      [null, '2026-11-11'],
      [null, '2026-11-04'],
      ['2.744.1081', '2026-10-21'],
    ]);
  });
});

describe('appendHistory', () => {
  it('prepends new versions and rejects duplicates', () => {
    const entry = { version: '1.0', releaseDate: null, releaseNotes: null, detectedAt: NOW };
    const one = appendHistory([], entry);
    expect(one).toHaveLength(1);
    expect(appendHistory(one, { ...entry, detectedAt: LATER })).toBe(one);
    const two = appendHistory(one, { ...entry, version: '1.1' });
    expect(two.map((h) => h.version)).toEqual(['1.1', '1.0']);
  });

  it('dedupes version-less entries by release date and skips unidentifiable ones', () => {
    const dated = {
      version: null,
      releaseDate: '2026-09-20T00:00:00.000Z',
      releaseNotes: null,
      detectedAt: NOW,
    };
    const one = appendHistory([], dated);
    expect(appendHistory(one, { ...dated, detectedAt: LATER })).toBe(one);
    expect(appendHistory([], { ...dated, releaseDate: null })).toEqual([]);
  });
});

describe('details that come later than the version', () => {
  const bare = { ...snapshot, version: '2.0.0', releaseDate: null, releaseNotes: null };
  const first = mergeSnapshot(undefined, [], bare, NOW);

  it('are filled in, from the store itself or from the release record', () => {
    const later = { ...bare, releaseDate: '2026-07-13T08:00:00.000Z', releaseNotes: 'New look' };
    const expected = { version: '2.0.0', releaseDate: later.releaseDate, detectedAt: NOW };
    const store = mergeSnapshot(first.record, first.history, later, LATER);
    expect(store.history).toEqual([{ ...expected, releaseNotes: 'New look' }]);
    expect(store.outcome).toBe('unchanged');
    const release = {
      version: '2.0.0',
      releaseDate: later.releaseDate,
      releaseNotes: null,
      url: null,
    };
    expect(backfillReleases(first.history, [release], LATER)).toEqual([
      { ...expected, releaseNotes: null },
    ]);
  });

  it('are not changed once they are there', () => {
    const { history } = mergeSnapshot(undefined, [], snapshot, NOW);
    const again = { ...history[0]!, releaseDate: LATER, releaseNotes: 'Edited' };
    expect(appendHistory(history, again)).toBe(history);
  });
});

describe('a release dated after it was found', () => {
  it('takes the date from the record once that is right', () => {
    const wrong = {
      version: '7.5.3',
      releaseDate: '2026-12-15T12:00:00.000Z',
      releaseNotes: null,
      detectedAt: '2026-12-11T23:28:12.000Z',
    };
    const release = {
      version: '7.5.3',
      releaseDate: '2026-12-11T20:00:00.000Z',
      releaseNotes: null,
      url: null,
    };
    const fixed = backfillReleases([wrong], [release], LATER, NOW);
    expect(fixed[0]!.releaseDate).toBe(release.releaseDate);
    // A date that can be right stays what AppWatch saw.
    const fine = { ...wrong, releaseDate: '2026-12-10T12:00:00.000Z' };
    expect(backfillReleases([fine], [release], LATER, NOW)).toEqual([fine]);
  });
});

describe('mergeFailure', () => {
  const base = mergeSnapshot(undefined, [], snapshot, NOW);

  it('keeps all previously stored data when a check fails', () => {
    const { record, history, outcome } = mergeFailure(
      base.record,
      base.history,
      'apple',
      '100',
      'https://apps.apple.com/us/app/id100',
      'HTTP 503 from itunes.apple.com',
      LATER,
    );
    expect(outcome).toBe('failed');
    expect(record.currentVersion).toBe('1.0.0');
    expect(record.name).toBe('Example');
    expect(record.checkStatus).toBe('error');
    expect(record.checkError).toContain('503');
    expect(record.lastCheckedAt).toBe(NOW); // last *successful* check is preserved
    expect(history).toEqual(base.history);
  });

  it('creates a visible stub for apps that have never been fetched', () => {
    const { record } = mergeFailure(
      undefined,
      [],
      'google',
      'com.example',
      'https://play.google.com/store/apps/details?id=com.example',
      'timeout',
      NOW,
    );
    expect(record.name).toBe('com.example');
    expect(record.checkStatus).toBe('error');
    expect(record.currentVersion).toBeNull();
  });

  it('truncates very long error messages', () => {
    const { record } = mergeFailure(
      undefined,
      [],
      'apple',
      '1',
      'https://example.invalid',
      'x'.repeat(1000),
      NOW,
    );
    expect(record.checkError?.length).toBeLessThanOrEqual(301);
  });
});

describe('hasMeaningfulChange', () => {
  function filesFor(
    record: AppRecord,
    historyEntries: HistoryFile['entries'],
  ): [AppsFile, HistoryFile] {
    return [
      { schemaVersion: 1, generatedAt: NOW, apps: [record] },
      { schemaVersion: 1, entries: historyEntries },
    ];
  }

  const base = mergeSnapshot(undefined, [], snapshot, NOW);
  const [appsA, historyA] = filesFor(base.record, { 'apple:100': base.history });

  it('treats the very first run as a change', () => {
    expect(hasMeaningfulChange(null, appsA, null, historyA)).toBe(true);
  });

  it('ignores timestamp-only churn', () => {
    const unchanged = mergeSnapshot(base.record, base.history, snapshot, LATER);
    const [appsB, historyB] = filesFor(unchanged.record, { 'apple:100': unchanged.history });
    expect(hasMeaningfulChange(appsA, appsB, historyA, historyB)).toBe(false);
  });

  it('flags real changes such as a new version', () => {
    const updated = mergeSnapshot(
      base.record,
      base.history,
      { ...snapshot, version: '2.0.0' },
      LATER,
    );
    const [appsB, historyB] = filesFor(updated.record, { 'apple:100': updated.history });
    expect(hasMeaningfulChange(appsA, appsB, historyA, historyB)).toBe(true);
  });

  it('flags a check-status transition so failures become visible', () => {
    const failed = mergeFailure(base.record, base.history, 'apple', '100', 'url', 'boom', LATER);
    const [appsB, historyB] = filesFor(failed.record, { 'apple:100': failed.history });
    expect(hasMeaningfulChange(appsA, appsB, historyA, historyB)).toBe(true);
  });

  it('treats live rating drift as volatile, not worth a commit on its own', () => {
    const drifted = mergeSnapshot(
      base.record,
      base.history,
      { ...snapshot, rating: 4.63, ratingCount: 12_399 },
      LATER,
    );
    const [appsB, historyB] = filesFor(drifted.record, { 'apple:100': drifted.history });
    expect(hasMeaningfulChange(appsA, appsB, historyA, historyB)).toBe(false);
  });

  it('still flags non-volatile metadata changes such as price', () => {
    const repriced = mergeSnapshot(
      base.record,
      base.history,
      { ...snapshot, price: '$1.99' },
      LATER,
    );
    const [appsB, historyB] = filesFor(repriced.record, { 'apple:100': repriced.history });
    expect(hasMeaningfulChange(appsA, appsB, historyA, historyB)).toBe(true);
  });
});

describe('release feeds (desktop listings)', () => {
  const releases = [
    {
      version: '2.1.6.02',
      releaseDate: '2026-09-28T15:00:00.000Z',
      releaseNotes: 'Minor fix.',
      url: 'https://support.respondus.com/hc/en-us/articles/3',
    },
    {
      version: '2.1.6.01',
      releaseDate: '2026-09-26T15:00:00.000Z',
      releaseNotes: 'Passkey support.',
      url: 'https://support.respondus.com/hc/en-us/articles/2',
    },
    {
      version: '2.1.6.00',
      releaseDate: '2026-09-16T15:00:00.000Z',
      releaseNotes: 'Newer Chromium.',
      url: 'https://support.respondus.com/hc/en-us/articles/1',
    },
  ];
  const feedSnapshot: AppSnapshot = {
    ...snapshot,
    platform: 'windows',
    storeId: 'respondus-lockdown-browser',
    name: 'LockDown Browser',
    iconUrl: null,
    storeUrl: 'https://web.respondus.com/he/lockdownbrowser/',
    version: '2.1.6.02',
    releaseDate: '2026-09-28T15:00:00.000Z',
    releaseNotes: 'Minor fix.',
    releaseUrl: 'https://support.respondus.com/hc/en-us/articles/3',
    releases,
  };

  it('starts history from the vendor record on the first check', () => {
    const result = mergeSnapshot(undefined, [], feedSnapshot, NOW);
    expect(result.outcome).toBe('new');
    expect(result.record.releaseUrl).toBe('https://support.respondus.com/hc/en-us/articles/3');
    expect(result.history.map((e) => [e.version, e.url])).toEqual([
      ['2.1.6.02', 'https://support.respondus.com/hc/en-us/articles/3'],
      ['2.1.6.01', 'https://support.respondus.com/hc/en-us/articles/2'],
      ['2.1.6.00', 'https://support.respondus.com/hc/en-us/articles/1'],
    ]);
    expect(result.history.every((e) => e.detectedAt === NOW)).toBe(true);
  });

  it('detects a new release and keeps recorded entries untouched', () => {
    const first = mergeSnapshot(undefined, [], feedSnapshot, NOW);
    const next = mergeSnapshot(
      first.record,
      first.history,
      {
        ...feedSnapshot,
        version: '2.1.6.03',
        releaseDate: '2026-10-15T15:00:00.000Z',
        releaseNotes: 'Security.',
        releaseUrl: 'https://support.respondus.com/hc/en-us/articles/4',
        releases: [
          {
            version: '2.1.6.03',
            releaseDate: '2026-10-15T15:00:00.000Z',
            releaseNotes: 'Security.',
            url: 'https://support.respondus.com/hc/en-us/articles/4',
          },
          ...releases,
        ],
      },
      LATER,
    );
    expect(next.outcome).toBe('updated');
    expect(next.record.previousVersion).toBe('2.1.6.02');
    expect(next.history).toHaveLength(4);
    expect(next.history[0]).toMatchObject({ version: '2.1.6.03', detectedAt: LATER });
    expect(next.history.slice(1)).toEqual(first.history);
  });

  it('backfills releases recorded later by the vendor, in date order', () => {
    const history = backfillReleases(
      [
        {
          version: '2.1.6.02',
          releaseDate: '2026-09-28T15:00:00.000Z',
          releaseNotes: 'As first seen.',
          detectedAt: NOW,
        },
      ],
      releases,
      LATER,
    );
    expect(history.map((e) => e.version)).toEqual(['2.1.6.02', '2.1.6.01', '2.1.6.00']);
    // What was recorded is never rewritten.
    expect(history[0]).toMatchObject({
      releaseDate: '2026-09-28T15:00:00.000Z',
      releaseNotes: 'As first seen.',
    });
    expect(backfillReleases(history, undefined, LATER)).toBe(history);
  });

  it('follows the vendor record for entries that came from it', () => {
    const first = mergeSnapshot(undefined, [], feedSnapshot, NOW);
    const corrected = releases.map((r) =>
      r.version === '2.1.6.00' ? { ...r, releaseDate: '2026-09-10T12:00:00.000Z' } : r,
    );
    const next = backfillReleases(first.history, corrected, LATER);
    expect(next.find((e) => e.version === '2.1.6.00')).toMatchObject({
      releaseDate: '2026-09-10T12:00:00.000Z',
      detectedAt: NOW,
    });
    // An entry AppWatch observed itself (no matching announcement link) is untouched.
    const observed = [{ ...first.history[0]!, url: undefined }];
    expect(backfillReleases(observed, [{ ...releases[0]!, releaseNotes: 'Edited.' }], LATER)).toBe(
      observed,
    );
  });

  it('corrects dates of entries learned on the first check when the record is fixed', () => {
    // A catalog listing whose first check dated two versions wrongly (Aug 2023).
    const wrong = '2023-08-26T01:52:48.000Z';
    const catalog: AppSnapshot = {
      ...snapshot,
      platform: 'windows',
      storeId: 'winget:Roblox.Roblox',
      version: '0.744',
      releaseDate: wrong,
      releaseNotes: null,
      releases: [
        { version: '0.744', releaseDate: wrong, releaseNotes: null, url: null },
        { version: '0.743', releaseDate: wrong, releaseNotes: null, url: null },
      ],
    };
    const first = mergeSnapshot(undefined, [], catalog, NOW);
    const fixed: AppSnapshot = {
      ...catalog,
      releaseDate: '2026-10-20T12:00:00.000Z',
      releases: [
        {
          version: '0.744',
          releaseDate: '2026-10-20T12:00:00.000Z',
          releaseNotes: null,
          url: null,
        },
        {
          version: '0.743',
          releaseDate: '2026-10-15T18:28:04.000Z',
          releaseNotes: null,
          url: null,
        },
      ],
    };
    const next = mergeSnapshot(first.record, first.history, fixed, LATER);
    expect(next.outcome).toBe('unchanged');
    expect(next.record.releaseDate).toBe('2026-10-20T12:00:00.000Z');
    expect(next.history.map((e) => [e.version, e.releaseDate, e.detectedAt])).toEqual([
      ['0.744', '2026-10-20T12:00:00.000Z', NOW],
      ['0.743', '2026-10-15T18:28:04.000Z', NOW],
    ]);
    // Small moves (under a day and a half) are ignored, so dates don't churn.
    const nudged = backfillReleases(
      next.history,
      [
        {
          version: '0.744',
          releaseDate: '2026-10-21T06:00:00.000Z',
          releaseNotes: null,
          url: null,
        },
      ],
      LATER,
      NOW,
    );
    expect(nudged).toBe(next.history);
    // Entries AppWatch observed after the first check are never changed.
    const observed = [{ ...next.history[0]!, detectedAt: '2026-10-20T15:00:00.000Z' }];
    expect(
      backfillReleases(
        observed,
        [
          {
            version: '0.744',
            releaseDate: '2027-01-01T00:00:00.000Z',
            releaseNotes: null,
            url: null,
          },
        ],
        LATER,
        NOW,
      ),
    ).toBe(observed);
  });

  it('leaves store listings without feed fields', () => {
    const result = mergeSnapshot(undefined, [], snapshot, NOW);
    expect('releaseUrl' in result.record).toBe(false);
    expect('url' in (result.history[0] ?? {})).toBe(false);
  });
});

describe('store entries dated by their last change (Microsoft Store)', () => {
  const store: AppSnapshot = {
    ...snapshot,
    platform: 'windows',
    storeId: 'msstore:9NKSQGP7F2NH',
    version: '2.2648.101.0',
    releaseDate: '2026-12-18T18:26:21.281Z',
    releaseDateIsListingDate: true,
  };

  it('keeps the recorded date when only the store page changed', () => {
    const first = mergeSnapshot(undefined, [], store, NOW);
    const edited = mergeSnapshot(
      first.record,
      first.history,
      { ...store, releaseDate: '2026-12-22T09:00:00.000Z' },
      NOW,
    );
    expect(edited.outcome).toBe('unchanged');
    expect(edited.record.releaseDate).toBe(store.releaseDate);
    expect(edited.history).toEqual(first.history);
  });

  it('takes the new date along with a new version', () => {
    const first = mergeSnapshot(undefined, [], store, NOW);
    const next = { ...store, version: '2.2650.1.0', releaseDate: '2026-12-29T09:00:00.000Z' };
    const updated = mergeSnapshot(first.record, first.history, next, NOW);
    expect(updated.outcome).toBe('updated');
    expect(updated.record.releaseDate).toBe(next.releaseDate);
    expect(updated.history.map((entry) => entry.version)).toEqual(['2.2650.1.0', '2.2648.101.0']);
  });
});

describe('releases with the very same date', () => {
  const at = (version: string, releaseDate = '2026-12-10T12:00:00.000Z') => ({
    version,
    releaseDate,
    releaseNotes: null,
    url: null,
  });

  it('are listed by version, also those recorded the wrong way round', () => {
    const stored = ['19.9.0', '19.9.1', '19.10.0'].map((version) => ({
      version,
      releaseDate: '2026-12-10T12:00:00.000Z',
      releaseNotes: null,
      detectedAt: NOW,
    }));
    const releases = [at('19.9.0'), at('19.9.1'), at('19.10.0')];
    const sorted = backfillReleases(stored, releases, LATER);
    expect(sorted.map((entry) => entry.version)).toEqual(['19.10.0', '19.9.1', '19.9.0']);
    // And then it stays that way, without counting as a change again.
    expect(backfillReleases(sorted, releases, LATER)).toBe(sorted);
  });

  it('leaves the date in charge otherwise', () => {
    const next = backfillReleases(
      [],
      [at('4.5.18', '2026-12-15T12:00:00.000Z'), at('5.3.1', '2026-12-08T12:00:00.000Z')],
      NOW,
    );
    expect(next.map((entry) => entry.version)).toEqual(['4.5.18', '5.3.1']);
  });
});

describe('tidySteamNotes', () => {
  const entry = (releaseNotes: string | null) => ({
    version: null,
    releaseDate: NOW,
    releaseNotes,
    detectedAt: NOW,
  });

  it('removes markup that was saved with old notes', () => {
    const notes = '\\[ MAPS ]\n• Fixed a bug[/*]\n• And [another]';
    expect(tidySteamNotes([entry(notes), entry(null)])).toEqual([
      entry('[ MAPS ]\n• Fixed a bug\n• And [another]'),
      entry(null),
    ]);
  });

  it('puts bullets back in front of their text and drops links to other posts', () => {
    const notes =
      '[ GAMEPLAY ]\n\n•\nFixed one.\n\n\n\n•\n\nFixed two.\n\n[dynamiclink href="https://x/1"]';
    expect(tidySteamNotes([entry(notes)])[0]!.releaseNotes).toBe(
      '[ GAMEPLAY ]\n\n• Fixed one.\n\n• Fixed two.',
    );
  });

  it('removes the brackets that pictures left behind', () => {
    expect(
      tidySteamNotes([entry('7.41 Patch\n\n]\n\nOut now\n]\n]\n[ MAPS ]')])[0]!.releaseNotes,
    ).toBe('7.41 Patch\n\nOut now\n\n[ MAPS ]');
  });

  it('leaves clean notes as they are', () => {
    const history = [entry('[ MAPS ]\nFixed.'), entry(null)];
    expect(tidySteamNotes(history)).toBe(history);
  });

  it('runs on Steam listings only', () => {
    const old = { ...entry('Fixed[/*]'), releaseDate: '2025-01-01T00:00:00.000Z' };
    const game = { ...snapshot, platform: 'windows' as const, storeId: 'steam:730', version: null };
    const first = mergeSnapshot(undefined, [], game, NOW);
    expect(mergeSnapshot(first.record, [old], game, LATER).history.at(-1)!.releaseNotes).toBe(
      'Fixed',
    );
    const app = mergeSnapshot(undefined, [], snapshot, NOW);
    expect(mergeSnapshot(app.record, [old], snapshot, LATER).history.at(-1)!.releaseNotes).toBe(
      'Fixed[/*]',
    );
  });
});
