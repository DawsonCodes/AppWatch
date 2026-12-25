/**
 * Release rhythm for the site: how often a listing updates and how likely its
 * next update is on each day ahead, from its recorded releases and the learned
 * forecast model (src/shared/forecast.ts; re-trained by the checker on every
 * run that records something new).
 */

import type { ForecastModel, Outlook, QuietSpell, Release } from '../shared/forecast.ts';
import {
  DAY_MS,
  dayOf,
  gapShape,
  LATE_SURVIVAL,
  MIN_GAPS,
  modelFrom,
  outlookFor,
  OVERDUE_SURVIVAL,
  quietSpellOn,
  RECENT_GAPS,
  releaseDaysOf,
  releasesOf,
  shareOfDay,
  sourceOfId,
  startOfDay,
  usualHours,
  WIDE_WINDOW,
  windowOf,
} from '../shared/forecast.ts';
import type { ForecastModelFile, HistoryFile } from '../shared/types.ts';

export { MIN_GAPS } from '../shared/forecast.ts';
export type { Release } from '../shared/forecast.ts';

export interface Gap {
  /** Days between the two. */
  days: number;
  from: Release;
  to: Release;
}

/**
 * - insufficient: too few releases to forecast
 * - expected: the next release is due in the usual time
 * - late: it has been longer than most gaps
 * - quiet: far longer than any recent gap, and not likely to change soon
 */
export type RhythmState = 'insufficient' | 'expected' | 'late' | 'quiet';

/** The chance of the next release on one day. */
export interface ForecastDay {
  /** When the day begins for the reader (epoch ms). */
  start: number;
  chance: number;
}

export interface NextRelease {
  /** Every day ahead, today first. */
  days: ForecastDay[];
  /** The part of today's chance that it is out already, just not visible yet. */
  out: number;
  /** The chance that it takes longer than that. */
  later: number;
  /** The start of the first and last day of the expected window, and its chance. */
  from: number;
  to: number;
  chance: number;
  /** The start of the day to name, and its chance: the likeliest one... */
  likely: number;
  likelyChance: number;
  /** ...or just the middle, when the expected days span weeks or months. */
  wide: boolean;
}

/** What makes this forecast different from the usual rhythm. */
export type Reason =
  /** It tends to come out this many days after another listing of the app. */
  | { kind: 'follows'; id: string; days: number }
  | { kind: 'quiet'; spell: QuietSpell }
  /** It may be out already, but not visible yet. Slow stores often take a day or more. */
  | { kind: 'unseen'; slow: boolean };

export interface Cadence {
  /** All recorded releases, oldest first. */
  releases: Release[];
  /** Gaps between days with a release, oldest first. */
  gaps: Gap[];
  /** Typical gap in days (recent gaps weighted more). */
  typicalDays: number | null;
  /** The middle half of recent gaps, in days. */
  rangeDays: [number, number] | null;
  last: Release | null;
  next: NextRelease | null;
  reason: Reason | null;
  state: RhythmState;
  /** The local weekdays (0 = Sunday) that releases land on, when that is clear. */
  weekdays: number[] | null;
}

function gapsOf(releases: readonly Release[]): Gap[] {
  const gaps: Gap[] = [];
  let before: Release | null = null;
  for (const release of releases) {
    const days = before ? dayOf(release.time) - dayOf(before.time) : 0;
    if (before && days > 0) gaps.push({ days, from: before, to: release });
    before = release;
  }
  return gaps;
}

/** The fewest weekdays that nearly all releases land on: one, two in a row, or Monday to Friday. */
function usualWeekdays(releases: readonly Release[]): number[] | null {
  const byDay = new Map(releases.map(({ time }) => [dayOf(time), time]));
  const recent = [...byDay.values()].slice(-30);
  if (recent.length < 6) return null;
  const counts = new Array<number>(7).fill(0);
  // Local weekdays: that is what readers see.
  for (const time of recent) counts[new Date(time).getDay()]! += 1;
  const share = (days: readonly number[]) =>
    days.reduce((sum, day) => sum + counts[day]!, 0) / recent.length;
  const best = (options: number[][]) =>
    options.reduce((a, b) => (share(b) > share(a) ? b : a), options[0]!);
  const one = best([0, 1, 2, 3, 4, 5, 6].map((day) => [day]));
  if (share(one) >= 0.6) return one;
  const two = best([0, 1, 2, 3, 4, 5, 6].map((day) => [day, (day + 1) % 7]));
  if (share(two) >= 0.75) return two;
  const working = [1, 2, 3, 4, 5];
  return share(working) >= 0.95 ? working : null;
}

/**
 * The outlook by the reader's own days. Forecast days begin at midnight in
 * California, so for most readers each one falls on two of theirs.
 */
function byLocalDay(outlook: Outlook, now: number, hours: readonly number[]): ForecastDay[] {
  const midnight = (offset: number) => {
    const date = new Date(now);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset).getTime();
  };
  const days: ForecastDay[] = [{ start: midnight(0), chance: outlook.out }];
  let end = midnight(1);
  for (const [i, chance] of outlook.chances.entries()) {
    const start = startOfDay(outlook.today + i);
    const shareBy = (time: number) => shareOfDay(hours, (time - start) / DAY_MS);
    // Of today, only what is left counts.
    const from = i === 0 ? shareBy(now) : 0;
    let given = 0;
    while (end < start + DAY_MS) {
      const share = from < 1 ? Math.max(0, (shareBy(end) - from) / (1 - from)) : 0;
      days[days.length - 1]!.chance += chance * (share - given);
      given = share;
      days.push({ start: end, chance: 0 });
      end = midnight(days.length);
    }
    days[days.length - 1]!.chance += chance * (1 - given);
  }
  return days;
}

/** A store is slow when at least this share of its updates shows a day or more late. */
const SLOW_STORE = 0.3;
/** From this chance on it is worth a mention that the next release may be out already. */
const OUT_WORTH_SAYING = 0.25;
/** How much another listing must add to the chance for the next two days to be worth a mention. */
const FOLLOW_GAIN = 0.1;

/** The rhythm of one listing, and when its next release is likely. */
export function cadenceOf(
  id: string,
  history: HistoryFile['entries'],
  now: Date = new Date(),
  file: ForecastModelFile | null = null,
  model: ForecastModel = modelFrom(file),
): Cadence {
  const releases = releasesOf(history[id] ?? []);
  const gaps = gapsOf(releases);
  const base = {
    releases,
    gaps,
    last: releases[releases.length - 1] ?? null,
    weekdays: usualWeekdays(releases),
  };
  if (gaps.length < MIN_GAPS) {
    return {
      ...base,
      typicalDays: null,
      rangeDays: null,
      next: null,
      reason: null,
      state: 'insufficient',
    };
  }

  const shape = gapShape(gaps.slice(-RECENT_GAPS).map((gap) => gap.days));
  const days = releaseDaysOf(releases);
  const last = days[days.length - 1]!;
  const company = (file?.listings[id]?.follows ?? []).map((other) => ({
    id: other.id,
    days: releaseDaysOf(releasesOf(history[other.id] ?? [])),
    lift: other.lift,
  }));
  const source = sourceOfId(id);
  const hours = usualHours(releases, model.hours);
  const outlook = outlookFor({ source, days, company, hours }, now.getTime(), model);
  const ahead = byLocalDay(outlook, now.getTime(), hours);
  const window = windowOf(ahead.map((day) => day.chance));
  const next: NextRelease | null = window && {
    days: ahead,
    out: outlook.out,
    later: outlook.later,
    from: ahead[window.from]!.start,
    to: ahead[window.to]!.start,
    chance: window.chance,
    likely: ahead[window.likely]!.start,
    likelyChance: ahead[window.likely]!.chance,
    wide: window.to - window.from >= WIDE_WINDOW,
  };

  let reason: Reason | null = null;
  const soon = next && soonWord(next);
  const slow = (model.unseen[source][1] ?? 0) >= SLOW_STORE;
  // Another listing of the app is ahead: does that change the next days much?
  const leaders = company.filter((other) => (other.days[other.days.length - 1] ?? last) > last);
  const soonChance = ({ out, chances }: Outlook) => out + (chances[0] ?? 0) + (chances[1] ?? 0);
  const followed = leaders.find(
    (other) =>
      soonChance(outlook) -
        soonChance(
          outlookFor(
            { source, days, company: company.filter((one) => one !== other), hours },
            now.getTime(),
            model,
          ),
        ) >=
      FOLLOW_GAIN,
  );
  if (followed) {
    reason = {
      kind: 'follows',
      id: followed.id,
      days: followed.lift.findIndex((value) => value > 0) + 1,
    };
  } else if (outlook.out >= OUT_WORTH_SAYING || soon === 'out') {
    reason = { kind: 'unseen', slow };
  } else if (window && (soon === null || soon === 'within')) {
    for (let i = 0; i <= window.to && window.to < WIDE_WINDOW && !reason; i++) {
      const spell = quietSpellOn(outlook.today + i);
      if (spell && spell !== 'independence') reason = { kind: 'quiet', spell };
    }
  }

  return {
    ...base,
    typicalDays: shape.typical,
    rangeDays: [shape.low, shape.high],
    next,
    reason,
    state:
      outlook.survival < OVERDUE_SURVIVAL && (!next || chanceWithin(next, 30) < 0.5)
        ? 'quiet'
        : outlook.survival < LATE_SURVIVAL
          ? 'late'
          : 'expected',
  };
}

/** The chance of a release within the next `days` days, today included. */
export function chanceWithin(next: NextRelease, days: number): number {
  return next.days.slice(0, days).reduce((sum, day) => sum + day.chance, 0);
}

/* --------------------------------- Words --------------------------------- */

/** "6 days", "about 2 weeks", "1 day", "12 hours". */
export function describeDays(days: number): string {
  if (days < 1) {
    const hours = Math.max(1, Math.round(days * 24));
    return `${hours} hour${hours === 1 ? '' : 's'}`;
  }
  if (days < 13.5) {
    const d = Math.round(days);
    return `${d} day${d === 1 ? '' : 's'}`;
  }
  if (days < 60) {
    const w = Math.round(days / 7);
    return `about ${w} weeks`;
  }
  const m = Math.round(days / 30.44);
  return `about ${m} month${m === 1 ? '' : 's'}`;
}

/** "5–9 days", "3–7 weeks", "6 days–3 weeks". */
export function describeRange(low: number, high: number): string {
  const a = describeDays(low).replace(/^about /, '');
  const b = describeDays(high).replace(/^about /, '');
  const [an, au] = a.split(' ');
  const [bn, bu] = b.split(' ');
  if (au && bu && au.replace(/s$/, '') === bu.replace(/s$/, '')) {
    return an === bn ? b : `${an}–${bn} ${bu}`;
  }
  if (a === '7 days' && bu === 'weeks') return `1–${b}`;
  return `${a}–${b}`;
}

/** "today", "tomorrow", "in 3 days", "3 days ago". */
export function relativeDay(time: number, now: Date = new Date()): string {
  const startOfDay = (t: number) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const diff = Math.round((startOfDay(time) - startOfDay(now.getTime())) / DAY_MS);
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff === -1) return 'yesterday';
  return diff > 0 ? `in ${diff} days` : `${-diff} days ago`;
}

const monthName = new Intl.DateTimeFormat(undefined, { month: 'long' });

/** "early March", "mid-March", "late March". */
export function roughDate(time: number): string {
  const date = new Date(time).getDate();
  const part = date <= 10 ? 'early ' : date <= 20 ? 'mid-' : 'late ';
  return `${part}${monthName.format(time)}`;
}

/** Whether an update by today is most likely out already, rather than still to come. */
export function mostlyOut(next: NextRelease): boolean {
  return next.out > next.days[0]!.chance / 2;
}

/**
 * "today" or "tomorrow" when that is likely enough to say, and "out" when it is
 * more likely out already than still to come today. When neither is, "soon" if
 * it is likely in the next few days, or "within" if it may be any of the
 * expected ones. Null when there is a later day to name.
 */
export function soonWord(
  next: NextRelease,
): 'out' | 'today' | 'tomorrow' | 'soon' | 'within' | null {
  const day = next.days.findIndex(({ start }) => start === next.likely);
  // The middle of several weeks says little when it is only days away.
  if (day > (next.wide ? 3 : 1)) return null;
  if (next.wide || next.likelyChance < 0.3) {
    return chanceWithin(next, 4) >= 0.5 ? 'soon' : 'within';
  }
  return day === 1 ? 'tomorrow' : mostlyOut(next) ? 'out' : 'today';
}

/** Whether the next release is still to come: not late or quiet, and not most likely out already. */
export function isComing({ state, next }: Cadence): boolean {
  return state === 'expected' && next !== null && soonWord(next) !== 'out';
}

/** "12 days", "about 2 weeks": how long the expected days last from today. */
export function expectedSpan(next: NextRelease): string {
  return describeDays(next.days.findIndex(({ start }) => start === next.to));
}

const SOON_LABELS = {
  out: 'May be out already',
  today: 'Likely today',
  tomorrow: 'Likely tomorrow',
  soon: 'Any day now',
};

/** How a list or a title says it, or null when there is a later day to name. */
export function soonLabel(next: NextRelease): string | null {
  const word = soonWord(next);
  return word === 'within' ? `Within ${expectedSpan(next)}` : word && SOON_LABELS[word];
}

/** Short "when" for lists: "Likely today", "Any day now", "In ~3 days", "Later than usual". */
export function whenLabel(cadence: Cadence, now: Date = new Date()): string | null {
  if (cadence.state === 'quiet') return 'Gone quiet';
  if (cadence.state === 'late') return 'Later than usual';
  if (!cadence.next) return null;
  const soon = soonLabel(cadence.next);
  if (soon) return soon;
  if (cadence.next.wide) return `Around ${roughDate(cadence.next.likely)}`;
  return relativeDay(cadence.next.likely, now).replace(/^in /, 'In ~');
}

/**
 * Sort key for "Next update": by the likeliest day (the surer first), or the
 * day by which it is more likely than not when no day stands out. Then
 * listings that have gone quiet, then unknown.
 */
export function nextSortTime(cadence: Cadence | null | undefined): number {
  if (!cadence) return Number.POSITIVE_INFINITY;
  if (cadence.state === 'quiet' && cadence.last) return 1e14 - cadence.last.time;
  if (!cadence.next) return Number.POSITIVE_INFINITY;
  const { days, likely, likelyChance } = cadence.next;
  const soon = soonWord(cadence.next);
  if (cadence.state === 'expected' && soon !== 'soon' && soon !== 'within') {
    return likely + (1 - likelyChance) * (DAY_MS / 2);
  }
  let left = 0.5;
  const middle = days.find(({ chance }) => (left -= chance) <= 0);
  return (middle ?? days[days.length - 1]!).start + DAY_MS / 2;
}
