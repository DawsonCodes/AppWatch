/**
 * The Updates timeline: every release AppWatch has recorded, across all
 * visible apps, newest first and grouped by day. Built only from stored
 * history — nothing is inferred or invented.
 */

import type { HistoryFile, Platform, VersionHistoryEntry } from '../shared/types.ts';
import { historyEntryKey } from '../shared/types.ts';
import { compareVersions } from '../shared/version.ts';
import { shownDate } from './format.ts';
import type { AppGroup, Listing } from './groups.ts';

export interface TimelineEvent {
  id: string;
  group: AppGroup;
  listing: Listing;
  /** Other platforms the very same release came out on (one Steam post for Windows and Mac). */
  alsoOn: Platform[];
  /** Null for listings that publish no version number. */
  version: string | null;
  /** The previously recorded version of the same listing, when known. Looked up when it is read. */
  readonly previousVersion: string | null;
  releaseDate: string | null;
  detectedAt: string;
  releaseNotes: string | null;
  /** Sort time: the store release date, falling back to detection time. */
  time: number;
  /** The oldest recorded entry — the release that was current when tracking began. */
  firstRecorded: boolean;
}

export interface TimelineDay {
  key: string;
  label: string;
  events: TimelineEvent[];
}

function isDesktop(platform: Platform): boolean {
  return platform === 'windows' || platform === 'mac';
}

function parse(iso: string | null): number | null {
  return shownDate(iso)?.getTime() ?? null;
}

/** How many releases to look back for the one that a version followed. */
const LOOK_BACK = 12;

/**
 * The version that an entry replaced. That is usually the one before it, but an
 * app can keep an older line going next to its newest: Blender 4.5.18 came out
 * after 5.3.1, and followed 4.5.17.
 */
export function versionBefore(
  entries: readonly VersionHistoryEntry[],
  index: number,
): string | null {
  const version = entries[index]?.version;
  const last = entries[index + 1]?.version ?? null;
  if (!version || !last) return last;
  let best: string | null = null;
  for (const older of entries.slice(index + 1, index + 1 + LOOK_BACK)) {
    if (!older.version || compareVersions(older.version, version) >= 0) continue;
    if (best === null || compareVersions(older.version, best) > 0) best = older.version;
  }
  return best ?? last;
}

export function buildTimeline(groups: readonly AppGroup[], history: HistoryFile): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  for (const group of groups) {
    // Desktop releases announced once for both Windows and Mac are one event.
    const announced = new Map<string, TimelineEvent>();
    for (const listing of group.listings) {
      if (listing.source !== 'tracked') continue;
      const entries = history.entries[listing.id] ?? [];
      entries.forEach((entry, index) => {
        const time = parse(entry.releaseDate) ?? parse(entry.detectedAt);
        if (time === null) return;
        const shared = isDesktop(listing.platform)
          ? `${historyEntryKey(entry)}|${entry.releaseDate}`
          : null;
        const twin = shared && entry.releaseDate ? announced.get(shared) : undefined;
        if (twin) {
          if (!twin.alsoOn.includes(listing.platform)) twin.alsoOn.push(listing.platform);
          return;
        }
        const event: TimelineEvent = {
          id: `${listing.id}|${historyEntryKey(entry) ?? entry.detectedAt}`,
          group,
          listing,
          alsoOn: [],
          version: entry.version,
          // Comparing versions is slow, and only the ones on show need it.
          get previousVersion() {
            return versionBefore(entries, index);
          },
          releaseDate: entry.releaseDate,
          detectedAt: entry.detectedAt,
          releaseNotes: entry.releaseNotes,
          time,
          firstRecorded: index === entries.length - 1,
        };
        if (shared) announced.set(shared, event);
        events.push(event);
      });
    }
  }
  return events.sort((a, b) => b.time - a.time || a.group.name.localeCompare(b.group.name));
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/** Group events by local calendar day with human labels ("Today", "Yesterday", …). */
export function groupByDay(
  events: readonly TimelineEvent[],
  now: Date = new Date(),
  locale?: string,
): TimelineDay[] {
  const today = dayKey(now);
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(now.getDate() - 1);
  const yesterday = dayKey(yesterdayDate);
  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  const withYear = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });

  const days: TimelineDay[] = [];
  for (const event of events) {
    const date = new Date(event.time);
    const key = dayKey(date);
    let day = days.at(-1);
    if (!day || day.key !== key) {
      const label =
        key === today
          ? 'Today'
          : key === yesterday
            ? 'Yesterday'
            : date.getFullYear() === now.getFullYear()
              ? weekday.format(date)
              : withYear.format(date);
      day = { key, label, events: [] };
      days.push(day);
    }
    day.events.push(event);
  }
  return days;
}
