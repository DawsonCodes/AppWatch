/**
 * Merges freshly fetched store snapshots with the previously stored records,
 * detecting version changes, preserving history, and deciding whether the run
 * produced anything worth committing.
 */

import type {
  AppRecord,
  AppsFile,
  HistoryFile,
  Platform,
  VersionHistoryEntry,
} from '../../src/shared/types.ts';
import { STEAM_PREFIX } from '../../src/shared/desktop.ts';
import { appId, historyEntryKey } from '../../src/shared/types.ts';
import { compareVersions, isVersionChange } from '../../src/shared/version.ts';
import type { AppSnapshot, OfficialRelease } from './providers/types.ts';

export type MergeOutcome = 'new' | 'updated' | 'unchanged' | 'failed';

export interface MergeResult {
  record: AppRecord;
  /** Complete history for this app, newest first. */
  history: VersionHistoryEntry[];
  outcome: MergeOutcome;
}

/**
 * Prepend a history entry unless that release is already recorded (matched
 * by version, or by release date for version-less listings). Entries with
 * neither a version nor a release date cannot be identified and are skipped.
 *
 * A store can report the same release with and without a version number
 * (Google Play switches between "2.744.1081" and "Varies with device"), so
 * an entry also matches one with the same release date when only one of the
 * two has a version: the version is filled in rather than listed twice.
 *
 * A source can also name a version before it says when it came out or what is
 * new in it. Those are filled in once they are known, and never changed after.
 */
export function appendHistory(
  history: VersionHistoryEntry[],
  entry: VersionHistoryEntry,
): VersionHistoryEntry[] {
  const key = historyEntryKey(entry);
  if (key === null) return history;
  const known = history.findIndex((existing) => historyEntryKey(existing) === key);
  if (known !== -1) {
    const saved = history[known]!;
    const releaseDate = saved.releaseDate ?? entry.releaseDate;
    const releaseNotes = saved.releaseNotes ?? entry.releaseNotes;
    if (releaseDate === saved.releaseDate && releaseNotes === saved.releaseNotes) return history;
    const next = [...history];
    next[known] = { ...saved, releaseDate, releaseNotes };
    return next;
  }
  if (entry.releaseDate) {
    const twin = history.findIndex(
      (existing) =>
        existing.releaseDate === entry.releaseDate && !existing.version !== !entry.version,
    );
    if (twin !== -1) {
      if (!entry.version) return history; // already recorded, with its version
      const next = [...history];
      next[twin] = {
        ...next[twin]!,
        version: entry.version,
        releaseNotes: next[twin]!.releaseNotes ?? entry.releaseNotes,
      };
      return next;
    }
  }
  return [entry, ...history];
}

/**
 * Drop version-less entries that duplicate a versioned entry for the same
 * release date (recorded before appendHistory matched them up).
 */
export function mergeSameRelease(history: VersionHistoryEntry[]): VersionHistoryEntry[] {
  const versioned = new Set(
    history.filter((entry) => entry.version && entry.releaseDate).map((e) => e.releaseDate),
  );
  if (versioned.size === 0) return history;
  const next = history.filter(
    (entry) => entry.version || !entry.releaseDate || !versioned.has(entry.releaseDate),
  );
  return next.length === history.length ? history : next;
}

/**
 * Steam notes saved before the reader knew all of Steam's markup. Steam only
 * lists a game's latest posts, so older ones are never read again.
 */
export function tidySteamNotes(history: VersionHistoryEntry[]): VersionHistoryEntry[] {
  let changed = false;
  const next = history.map((entry) => {
    const releaseNotes =
      entry.releaseNotes
        ?.replace(/\[\/\*\]|\\(?=[[\]])|\[\/?dynamiclink\b[^\]]*\]/g, '')
        // Where a picture was.
        .replace(/^\][ \t]*$/gm, '')
        .replace(/•\s*\n+(?=\S)(?!•)/g, '• ')
        .replace(/\n{3,}/g, '\n\n')
        .trim() ?? null;
    if (releaseNotes === entry.releaseNotes) return entry;
    changed = true;
    return { ...entry, releaseNotes };
  });
  return changed ? next : history;
}

/** Smaller moves in a record's dates (e.g. time zones, same-day merges) are ignored. */
const RECORD_DATE_TOLERANCE_MS = 36 * 60 * 60 * 1000;

function releaseTime(entry: VersionHistoryEntry): number {
  const time = Date.parse(entry.releaseDate ?? entry.detectedAt);
  return Number.isNaN(time) ? 0 : time;
}

/** Sorted by release date. Versions with the very same date go by number, not by who came first. */
function newestFirst(history: readonly VersionHistoryEntry[]): VersionHistoryEntry[] {
  return [...history].sort(
    (a, b) =>
      releaseTime(b) - releaseTime(a) ||
      (a.version && b.version ? compareVersions(b.version, a.version) : 0),
  );
}

/**
 * Fill in releases from the vendor's own release record that history doesn't
 * have yet (release feeds publish every past version with its date, notes
 * and announcement). These are real, published releases — AppWatch just
 * learned about them from the official archive instead of watching them ship.
 *
 * Entries that came from that record follow it if the record is corrected:
 * those with the same announcement link take its date and notes (e.g. a
 * post's real date read from its byline), and those recorded on the
 * listing's first check (`learnedAt`) take its date when it moves by more
 * than a day and a half (e.g. a catalog date-ordering fix). So does an entry
 * dated after the day it was found, which can't be right. Everything else
 * AppWatch observed itself is never modified.
 */
export function backfillReleases(
  history: VersionHistoryEntry[],
  releases: readonly OfficialRelease[] | undefined,
  now: string,
  learnedAt: string | null = null,
): VersionHistoryEntry[] {
  if (!releases || releases.length === 0) return history;
  const official = new Map<string, OfficialRelease>();
  for (const release of releases) {
    const key = historyEntryKey(release);
    if (key !== null) official.set(key, release);
  }

  let changed = false;
  let next = history.map((entry) => {
    const key = historyEntryKey(entry);
    const release = key !== null ? official.get(key) : undefined;
    if (!release) return entry;
    if (entry.url && entry.url === release.url) {
      if (
        entry.releaseDate === release.releaseDate &&
        entry.releaseNotes === release.releaseNotes
      ) {
        return entry;
      }
      changed = true;
      return { ...entry, releaseDate: release.releaseDate, releaseNotes: release.releaseNotes };
    }
    // A record without version numbers (a game's patch notes) is the only
    // source for its entries, so they follow it: an edited post or a new link.
    if (release.version === null) {
      if (entry.releaseNotes === release.releaseNotes && (entry.url ?? null) === release.url) {
        return entry;
      }
      changed = true;
      return { ...entry, releaseNotes: release.releaseNotes, url: release.url };
    }
    const before = entry.releaseDate ? Date.parse(entry.releaseDate) : Number.NaN;
    const early = before > Date.parse(entry.detectedAt) + RECORD_DATE_TOLERANCE_MS;
    if (learnedAt !== null && (entry.detectedAt === learnedAt || early) && release.releaseDate) {
      const after = Date.parse(release.releaseDate);
      if (Number.isNaN(before) || Math.abs(after - before) > RECORD_DATE_TOLERANCE_MS) {
        changed = true;
        return { ...entry, releaseDate: release.releaseDate };
      }
    }
    return entry;
  });
  for (const release of releases) {
    const before = next;
    next = appendHistory(next, {
      version: release.version,
      releaseDate: release.releaseDate,
      releaseNotes: release.releaseNotes,
      detectedAt: now,
      url: release.url,
    });
    if (next !== before) changed = true;
  }
  // Records without version numbers (a game's patch notes) are complete for
  // the stretch of time they cover, and such a listing's history only ever
  // comes from that record. A versionless entry in that stretch that the
  // record, as now read, no longer lists (a post that turned out not to be
  // patch notes) is dropped, whichever check first recorded it.
  if (learnedAt !== null && releases.every((release) => release.version === null)) {
    const covered = Math.min(
      ...releases.map((release) => Date.parse(release.releaseDate ?? '')).filter(Number.isFinite),
    );
    const kept = next.filter(
      (entry) =>
        entry.version !== null ||
        releaseTime(entry) < covered ||
        official.has(historyEntryKey(entry) ?? ''),
    );
    if (kept.length !== next.length) {
      next = kept;
      changed = true;
    }
  }
  const ordered = newestFirst(next);
  return changed || ordered.some((entry, index) => entry !== history[index]) ? ordered : history;
}

/** The history entry for a snapshot's current release. */
function currentEntry(snapshot: AppSnapshot, now: string): VersionHistoryEntry {
  const entry: VersionHistoryEntry = {
    version: snapshot.version,
    releaseDate: snapshot.releaseDate,
    releaseNotes: snapshot.releaseNotes,
    detectedAt: now,
  };
  if (snapshot.releaseUrl !== undefined) entry.url = snapshot.releaseUrl;
  return entry;
}

/** Feed-only fields are added only when the provider supplies them. */
function feedFields(snapshot: AppSnapshot): Pick<AppRecord, 'releaseUrl'> {
  return snapshot.releaseUrl !== undefined ? { releaseUrl: snapshot.releaseUrl } : {};
}

/**
 * Some listings publish no single version (Google Play reports "Varies with
 * device" for many large apps, sometimes only some of the time). When either
 * the stored record or the new snapshot has no version, a newer store release
 * date is the only reliable signal of an update. Only forward moves count, so
 * a store briefly reporting an older date can never fabricate an update.
 */
export function isDateOnlyUpdate(
  previous: Pick<AppRecord, 'currentVersion' | 'releaseDate'>,
  snapshot: Pick<AppSnapshot, 'version' | 'releaseDate'>,
): boolean {
  if (previous.currentVersion && snapshot.version) return false;
  if (!previous.releaseDate || !snapshot.releaseDate) return false;
  const before = Date.parse(previous.releaseDate);
  const after = Date.parse(snapshot.releaseDate);
  return !Number.isNaN(before) && !Number.isNaN(after) && after > before;
}

/**
 * Whether the stored version describes the release the store reports now,
 * judged by the release date that version was recorded with.
 */
function storedVersionStillCurrent(
  previous: AppRecord,
  snapshot: AppSnapshot,
  history: readonly VersionHistoryEntry[],
): boolean {
  const current = Date.parse(snapshot.releaseDate ?? previous.releaseDate ?? '');
  const recorded = Date.parse(
    history.find((entry) => entry.version === previous.currentVersion)?.releaseDate ?? '',
  );
  if (Number.isNaN(current) || Number.isNaN(recorded)) return true;
  return current <= recorded;
}

/**
 * A store entry's "last changed" date only dates a release when the version
 * changed with it; otherwise the date recorded for that version stands.
 */
function withRecordedDate(previous: AppRecord | undefined, snapshot: AppSnapshot): AppSnapshot {
  if (!snapshot.releaseDateIsListingDate || !previous?.releaseDate) return snapshot;
  if (previous.currentVersion !== snapshot.version) return snapshot;
  return { ...snapshot, releaseDate: previous.releaseDate };
}

/** Merge a successful store fetch with the previous record (if any). */
export function mergeSnapshot(
  previous: AppRecord | undefined,
  previousHistory: VersionHistoryEntry[],
  fetched: AppSnapshot,
  now: string,
): MergeResult {
  const snapshot = withRecordedDate(previous, fetched);
  const id = appId(snapshot.platform, snapshot.storeId);

  if (!previous) {
    // First successful check: history begins from this snapshot (plus the
    // vendor's earlier releases, for release feeds).
    const history = backfillReleases(
      appendHistory([], currentEntry(snapshot, now)),
      snapshot.releases,
      now,
    );
    return {
      record: {
        id,
        platform: snapshot.platform,
        storeId: snapshot.storeId,
        name: snapshot.name,
        developer: snapshot.developer,
        iconUrl: snapshot.iconUrl,
        storeUrl: snapshot.storeUrl,
        currentVersion: snapshot.version,
        previousVersion: null,
        releaseDate: snapshot.releaseDate,
        releaseNotes: snapshot.releaseNotes,
        category: snapshot.category,
        bundleId: snapshot.bundleId,
        price: snapshot.price,
        contentRating: snapshot.contentRating,
        requiresOs: snapshot.requiresOs,
        sizeBytes: snapshot.sizeBytes,
        rating: snapshot.rating,
        ratingCount: snapshot.ratingCount,
        developerWebsite: snapshot.developerWebsite,
        ...feedFields(snapshot),
        firstTrackedAt: now,
        lastCheckedAt: now,
        lastUpdatedAt: null,
        checkStatus: 'ok',
        checkError: null,
        updateDetected: false,
      },
      history,
      outcome: 'new',
    };
  }

  const versionChanged = isVersionChange(previous.currentVersion, snapshot.version);
  const updated = versionChanged || isDateOnlyUpdate(previous, snapshot);
  const stored = snapshot.storeId.startsWith(STEAM_PREFIX)
    ? tidySteamNotes(previousHistory)
    : previousHistory;
  const history = backfillReleases(
    appendHistory(mergeSameRelease(stored), currentEntry(snapshot, now)),
    snapshot.releases,
    now,
    previous.firstTrackedAt,
  );
  // With no version in the snapshot, the stored version only still applies
  // if it was recorded for the release the store reports now. Otherwise the
  // store has moved on to a release it gives no version for.
  const keptVersion =
    snapshot.version === null && previous.currentVersion
      ? storedVersionStillCurrent(previous, snapshot, previousHistory)
        ? previous.currentVersion
        : null
      : previous.currentVersion;
  const versionDropped = keptVersion === null && previous.currentVersion !== null;

  return {
    record: {
      ...previous,
      name: snapshot.name,
      developer: snapshot.developer ?? previous.developer,
      iconUrl: snapshot.iconUrl ?? previous.iconUrl,
      storeUrl: snapshot.storeUrl,
      currentVersion: snapshot.version ?? keptVersion,
      previousVersion:
        versionChanged || versionDropped ? previous.currentVersion : previous.previousVersion,
      releaseDate: snapshot.releaseDate ?? (versionChanged ? null : previous.releaseDate),
      releaseNotes: snapshot.releaseNotes ?? (updated ? null : previous.releaseNotes),
      category: snapshot.category ?? previous.category,
      bundleId: snapshot.bundleId ?? previous.bundleId,
      price: snapshot.price ?? previous.price ?? null,
      contentRating: snapshot.contentRating ?? previous.contentRating ?? null,
      requiresOs: snapshot.requiresOs ?? previous.requiresOs ?? null,
      sizeBytes: snapshot.sizeBytes ?? previous.sizeBytes ?? null,
      rating: snapshot.rating ?? previous.rating ?? null,
      ratingCount: snapshot.ratingCount ?? previous.ratingCount ?? null,
      developerWebsite: snapshot.developerWebsite ?? previous.developerWebsite ?? null,
      ...feedFields(snapshot),
      lastCheckedAt: now,
      lastUpdatedAt: updated ? now : previous.lastUpdatedAt,
      checkStatus: 'ok',
      checkError: null,
      updateDetected: updated,
    },
    history,
    outcome: updated ? 'updated' : 'unchanged',
  };
}

/** Record a failed check without losing previously stored data. */
export function mergeFailure(
  previous: AppRecord | undefined,
  previousHistory: VersionHistoryEntry[],
  platform: Platform,
  storeId: string,
  storeUrl: string,
  error: string,
  now: string,
): MergeResult {
  const message = error.length > 300 ? `${error.slice(0, 300)}…` : error;
  if (previous) {
    return {
      record: {
        ...previous,
        checkStatus: 'error',
        checkError: message,
        updateDetected: false,
      },
      history: previousHistory,
      outcome: 'failed',
    };
  }
  // Never fetched successfully: create a stub so the failure is visible.
  return {
    record: {
      id: appId(platform, storeId),
      platform,
      storeId,
      name: storeId,
      developer: null,
      iconUrl: null,
      storeUrl,
      currentVersion: null,
      previousVersion: null,
      releaseDate: null,
      releaseNotes: null,
      category: null,
      bundleId: null,
      firstTrackedAt: now,
      lastCheckedAt: null,
      lastUpdatedAt: null,
      checkStatus: 'error',
      checkError: message,
      updateDetected: false,
    },
    history: [],
    outcome: 'failed',
  };
}

/**
 * Decide whether the new data is worth committing. Timestamp-only churn
 * (lastCheckedAt, generatedAt, the updateDetected flag flipping back to false,
 * and status.json counters) is not meaningful on its own. Live rating
 * aggregates drift on almost every run, so they are also treated as volatile —
 * stored values refresh whenever something else meaningful changes.
 */
export function hasMeaningfulChange(
  previousApps: AppsFile | null,
  nextApps: AppsFile,
  previousHistory: HistoryFile | null,
  nextHistory: HistoryFile,
): boolean {
  if (!previousApps || !previousHistory) return true;
  const strip = (file: AppsFile): unknown =>
    file.apps.map(
      ({ lastCheckedAt: _c, updateDetected: _u, rating: _r, ratingCount: _n, ...rest }) => rest,
    );
  return (
    JSON.stringify(strip(previousApps)) !== JSON.stringify(strip(nextApps)) ||
    JSON.stringify(previousHistory.entries) !== JSON.stringify(nextHistory.entries)
  );
}
