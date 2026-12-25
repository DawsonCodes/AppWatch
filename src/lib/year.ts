/**
 * A year in updates: who shipped the most, the busiest day, and so on. Counted from
 * the saved history that the Updates view shows, with days in the visitor's own time
 * zone, so the two always agree.
 *
 * Not every date is exact. When winget gets a pile of older versions at once, they
 * are dated like the newer one that they came after. So days are counted by the apps
 * that got an update, which is right either way: "ten updates of one app in a day"
 * may never have happened.
 */

import { desktopSourceFor } from '../shared/desktop.ts';
import type { HistoryFile, Platform } from '../shared/types.ts';
import { PLATFORMS } from '../shared/types.ts';
import { shownDate } from './format.ts';
import type { AppGroup, Listing } from './groups.ts';
import type { TimelineEvent } from './timeline.ts';
import { buildTimeline } from './timeline.ts';

/** An app and its updates, in a year or on a day. */
export interface AppCount {
  group: AppGroup;
  updates: number;
  /** On which platforms, and how many on each. One for both Windows and Mac counts once. */
  on: { platform: Platform; updates: number }[];
}

export interface YearDay {
  /** "2027-03-28", as in the page's address. */
  key: string;
  /** When it starts. */
  date: Date;
  updates: number;
  /** The apps that got one, those with the most first. */
  apps: AppCount[];
}

export interface UpdateYear {
  year: number;
  updates: number;
  /** The apps that got any, those with the most first. */
  apps: AppCount[];
  /** All of them, from January 1 to December 31. */
  days: YearDay[];
  /** The day on which the most apps got an update. */
  busiest: YearDay | null;
  /** How many updates came out on a Monday, a Tuesday, and so on. */
  weekdays: number[];
  /** The most days in a row on which one app got an update. */
  streak: { group: AppGroup; days: number; from: Date; to: Date } | null;
  /** The longest time that people had to wait for one. */
  wait: { group: AppGroup; listing: Listing; days: number; until: Date } | null;
  /** The words that the most release notes began with, among those that several apps use. */
  opening: { text: string; updates: number; apps: number } | null;
  /** How many listings have the whole year on record, and since when most others are. */
  record: { listings: number; whole: number; mostSince: Date | null };
}

const DAY_MS = 86_400_000;
/** Shorter than this, it is nothing special. */
const MIN_STREAK = 3;
const MIN_WAIT = 60;
/** That many updates have to begin with the same words. */
const MIN_OPENING = 3;

const pad = (value: number) => String(value).padStart(2, '0');

/** "2027-03-28", in local time. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Monday is 0. */
export const weekdayOf = (date: Date): number => (date.getDay() + 6) % 7;

/** Which day of the year it is, from 0. Clock changes make some days longer than others. */
const dayOfYear = (date: Date) =>
  Math.round(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() -
      new Date(date.getFullYear(), 0, 1).getTime()) /
      DAY_MS,
  );

/** The years that there are pages for: from the one in which AppWatch began to the current one. */
export function yearsOnRecord(groups: readonly AppGroup[], now: Date): number[] {
  const begun = groups
    .flatMap(({ listings }) => listings)
    .filter(({ source }) => source === 'tracked')
    .map(({ firstTrackedAt }) => Date.parse(firstTrackedAt));
  const last = now.getFullYear();
  const first = begun.length > 0 ? new Date(Math.min(...begun)).getFullYear() : last;
  return Array.from({ length: Math.max(1, last - first + 1) }, (_, i) => first + i);
}

/** The year to look back at: in January the one that has just ended, otherwise this one. */
export function yearToSee(years: readonly number[], now: Date): number {
  const year = now.getFullYear() - (now.getMonth() === 0 ? 1 : 0);
  return years.includes(year) ? year : years.at(-1)!;
}

/** Counts them per app, those with the most first. */
function countApps(events: readonly TimelineEvent[]): AppCount[] {
  const counts = new Map<string, { group: AppGroup; on: Map<Platform, number> }>();
  for (const { group, listing } of events) {
    const app = counts.get(group.key) ?? { group, on: new Map<Platform, number>() };
    app.on.set(listing.platform, (app.on.get(listing.platform) ?? 0) + 1);
    counts.set(group.key, app);
  }
  return [...counts.values()]
    .map(({ group, on }) => ({
      group,
      updates: [...on.values()].reduce((sum, count) => sum + count, 0),
      on: PLATFORMS.flatMap((platform) => {
        const updates = on.get(platform);
        return updates ? [{ platform, updates }] : [];
      }),
    }))
    .sort((a, b) => b.updates - a.updates || a.group.name.localeCompare(b.group.name));
}

/** Without the ones that only got the date of the version after them. */
function withOwnDate(events: readonly TimelineEvent[]): TimelineEvent[] {
  const last = new Map<string, number>();
  return events.filter(({ listing, time }) => {
    if (last.get(listing.id) === time) return false;
    last.set(listing.id, time);
    return true;
  });
}

function streakOf(days: readonly YearDay[]): UpdateYear['streak'] {
  const running = new Map<string, { group: AppGroup; from: number; to: number }>();
  let best: { group: AppGroup; from: number; to: number } | null = null;
  days.forEach(({ apps }, day) => {
    for (const { group } of apps) {
      const before = running.get(group.key);
      const run = { group, from: before?.to === day - 1 ? before.from : day, to: day };
      running.set(group.key, run);
      // Of two that are as long, the later one.
      if (!best || run.to - run.from >= best.to - best.from) best = run;
    }
  });
  if (!best) return null;
  const { group, from, to } = best as { group: AppGroup; from: number; to: number };
  const length = to - from + 1;
  return length < MIN_STREAK
    ? null
    : { group, days: length, from: days[from]!.date, to: days[to]!.date };
}

/**
 * Whether a listing's dates are the days on which people got the update. Package
 * managers can be months behind, which says nothing about the app.
 */
function hasOwnDates({ platform, storeId }: Listing): boolean {
  const kind = desktopSourceFor(platform, storeId)?.kind;
  return kind !== 'winget' && kind !== 'homebrew';
}

function waitOf(year: number, groups: readonly AppGroup[], history: HistoryFile) {
  let best: UpdateYear['wait'] = null;
  for (const group of groups) {
    for (const listing of group.listings) {
      if (listing.source !== 'tracked' || !hasOwnDates(listing)) continue;
      const dates = (history.entries[listing.id] ?? []).map(({ releaseDate }) =>
        shownDate(releaseDate),
      );
      dates.forEach((until, i) => {
        const before = dates[i + 1];
        if (!until || !before || until.getFullYear() !== year) return;
        const days = Math.round((until.getTime() - before.getTime()) / DAY_MS);
        if (days >= MIN_WAIT && days > (best?.days ?? 0)) best = { group, listing, days, until };
      });
    }
  }
  return best;
}

/** What a release note begins with: its first line or sentence, without the bullet before it. */
export function openingOf(notes: string): string {
  const [line = ''] = notes.trim().split('\n');
  const [sentence = ''] = line.split(/(?<=[.!?])\s/);
  return sentence.replace(/^[^\p{L}\p{N}]+|[\s.!:]+$/gu, '');
}

function mostOften<T>(counts: ReadonlyMap<T, number>): T | null {
  let best: T | null = null;
  for (const [one, count] of counts) {
    if (best === null || count > counts.get(best)!) best = one;
  }
  return best;
}

function openingWords(events: readonly TimelineEvent[]): UpdateYear['opening'] {
  const openings = new Map<string, { spelled: Map<string, number>; apps: Set<string> }>();
  const updates = new Map<string, number>();
  for (const { releaseNotes, group } of events) {
    const text = releaseNotes ? openingOf(releaseNotes) : '';
    if (!text) continue;
    const words = text.toLowerCase();
    const known = openings.get(words) ?? { spelled: new Map<string, number>(), apps: new Set() };
    known.spelled.set(text, (known.spelled.get(text) ?? 0) + 1);
    known.apps.add(group.key);
    openings.set(words, known);
    updates.set(words, (updates.get(words) ?? 0) + 1);
  }
  for (const [words, { apps }] of openings) if (apps.size < 2) updates.delete(words);
  const words = mostOften(updates);
  if (words === null || updates.get(words)! < MIN_OPENING) return null;
  const { spelled, apps } = openings.get(words)!;
  return { text: mostOften(spelled)!, updates: updates.get(words)!, apps: apps.size };
}

/** Which listings have a version from before the year began, so none of its updates are missing. */
function recordOf(year: number, groups: readonly AppGroup[], history: HistoryFile) {
  const begins = new Date(year, 0, 1).getTime();
  const months = new Map<number, number>();
  let [listings, whole] = [0, 0];
  for (const { source, id } of groups.flatMap((group) => group.listings)) {
    const oldest = history.entries[id]?.at(-1);
    const since = shownDate(oldest?.releaseDate ?? oldest?.detectedAt ?? null);
    if (source !== 'tracked' || !since) continue;
    listings++;
    if (since.getTime() < begins) {
      whole++;
    } else {
      const month = new Date(since.getFullYear(), since.getMonth(), 1).getTime();
      months.set(month, (months.get(month) ?? 0) + 1);
    }
  }
  const most = mostOften(months);
  const isMost = most !== null && months.get(most)! * 2 > listings - whole;
  return { listings, whole, mostSince: isMost ? new Date(most) : null };
}

/** The year of these apps. With a platform filter, their listings are only those on it. */
export function yearOf(
  year: number,
  groups: readonly AppGroup[],
  history: HistoryFile,
): UpdateYear {
  const events = buildTimeline(groups, history).filter(
    ({ time, firstRecorded, releaseDate }) =>
      new Date(time).getFullYear() === year &&
      // Nobody knows when it came out, only when it was seen first.
      !(firstRecorded && releaseDate === null),
  );
  const onDay: TimelineEvent[][] = [];
  for (const event of events) (onDay[dayOfYear(new Date(event.time))] ??= []).push(event);
  const days: YearDay[] = [];
  for (let day = 0; ; day++) {
    const date = new Date(year, 0, 1 + day);
    if (date.getFullYear() !== year) break;
    const on = onDay[day] ?? [];
    days.push({ key: dayKey(date), date, updates: on.length, apps: countApps(on) });
  }
  const weekdays = Array.from({ length: 7 }, () => 0);
  for (const { time } of withOwnDate(events)) weekdays[weekdayOf(new Date(time))]!++;

  let busiest: YearDay | null = null;
  for (const day of days) {
    const [more, most] = [day.apps.length, busiest?.apps.length ?? 0];
    if (more > most || (more > 0 && more === most && day.updates > busiest!.updates)) {
      busiest = day;
    }
  }
  return {
    ...{ year, updates: events.length, apps: countApps(events), days, busiest, weekdays },
    streak: streakOf(days),
    wait: waitOf(year, groups, history),
    opening: openingWords(events),
    record: recordOf(year, groups, history),
  };
}
