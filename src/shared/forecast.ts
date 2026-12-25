/**
 * Release forecasting: how likely is a listing's next update on each day?
 *
 * Developers don't publish schedules, so AppWatch learns each listing's
 * rhythm from the release dates it has recorded. For every day ahead it asks:
 * if nothing came before, what is the chance that it comes on this day?
 *
 *  1. Two clocks. The gaps between recent releases say how long a listing
 *     usually waits: once counted in calendar days, once in working days.
 *     On the second clock, a day the team rarely ships on hardly counts, so
 *     Friday to Monday is a short wait. Recent gaps count more than old ones.
 *  2. Weekdays. Some listings always ship on Tuesday, most never on Sunday.
 *     Listings with few releases borrow from others in the same store.
 *  3. Quiet days. Hardly anything ships around Christmas and New Year.
 *  4. Company. When the same app is already out on another platform, and this
 *     one tends to follow within a day or two, those days get a push.
 *  5. What isn't visible yet. Stores show some releases late (Google Play
 *     rolls them out in stages), so "nothing new" doesn't rule out that one
 *     came out yesterday.
 *
 * How much each of these counts is not hand-picked: the update checker
 * re-learns it from the full recorded history. See scripts/lib/forecastTraining.ts.
 */

import type { ForecastModelFile, VersionHistoryEntry } from './types.ts';

export const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

/** Forecasts need at least this many gaps (MIN_GAPS + 1 days with a release). */
export const MIN_GAPS = 1;
/** Only the most recent gaps count. */
export const RECENT_GAPS = 30;
/** The expected window holds at least this chance of the next release. */
export const FORECAST_TARGET = 2 / 3;
/** Below this chance of a wait this long, the rhythm has broken. */
export const OVERDUE_SURVIVAL = 0.04;
/** Below this chance, the next release is later than usual. */
export const LATE_SURVIVAL = 0.2;
/** Forecasts look at most this far ahead. */
const MAX_DAYS = 1100;

/* --------------------------------- Days ---------------------------------- */

/**
 * Days are counted from 07:00 to 07:00 UTC: midnight on the US west coast,
 * where most of these releases are made. An evening release in California then
 * belongs to that day, and so does a date without a time (stored as noon UTC).
 */
const DAY_SHIFT = 7 * HOUR_MS;

export function dayOf(time: number): number {
  return Math.floor((time - DAY_SHIFT) / DAY_MS);
}

/** When a day begins (epoch ms). */
export function startOfDay(day: number): number {
  return day * DAY_MS + DAY_SHIFT;
}

/** 0 = Sunday. */
export function weekdayOf(day: number): number {
  return (((day + 4) % 7) + 7) % 7;
}

export const QUIET_SPELLS = ['christmas', 'newYear', 'holiday', 'independence'] as const;
export type QuietSpell = (typeof QUIET_SPELLS)[number];

/** Releases on quiet days, as a share of the usual: how fast the working clock runs. */
const QUIET_PACE: Record<QuietSpell, number> = {
  christmas: 0.1,
  newYear: 0.35,
  holiday: 0.5,
  independence: 0.8,
};

const quietDays = new Map<number, QuietSpell>();
const quietYears = new Set<number>();

function addQuietDays(year: number): void {
  const at = (month: number, date: number) => Math.floor(Date.UTC(year, month - 1, date) / DAY_MS);
  /** The first `weekday` on or after a day. */
  const next = (day: number, weekday: number) => day + ((weekday - weekdayOf(day) + 7) % 7);
  const add = (spell: QuietSpell, from: number, to = from) => {
    for (let day = from; day <= to; day++) quietDays.set(day, spell);
  };
  add('newYear', at(1, 1), at(1, 2));
  add('holiday', next(at(5, 25), 1)); // Memorial Day: the last Monday of May
  add('independence', at(7, 3), at(7, 4));
  add('holiday', next(at(9, 1), 1)); // Labor Day
  const thanksgiving = next(at(11, 22), 4);
  add('holiday', thanksgiving, thanksgiving + 1);
  add('christmas', at(12, 24), at(12, 26));
  add('newYear', at(12, 27), at(12, 31));
}

/** Days of the year on which few teams ship. */
export function quietSpellOn(day: number): QuietSpell | null {
  const year = new Date(day * DAY_MS).getUTCFullYear();
  if (!quietYears.has(year)) {
    quietYears.add(year);
    addQuietDays(year);
  }
  return quietDays.get(day) ?? null;
}

/* ------------------------------- Releases -------------------------------- */

export interface Release {
  time: number;
  version: string | null;
}

/** Recorded releases, oldest first. */
export function releasesOf(entries: readonly VersionHistoryEntry[]): Release[] {
  return entries
    .map((entry) => ({
      time: Date.parse(entry.releaseDate ?? entry.detectedAt),
      version: entry.version,
    }))
    .filter((release) => !Number.isNaN(release.time))
    .sort((a, b) => a.time - b.time);
}

/** The days with a release, oldest first. Several releases on one day count as one. */
export function releaseDaysOf(releases: readonly Release[]): number[] {
  return [...new Set(releases.map((release) => dayOf(release.time)))];
}

/** Days between consecutive entries, oldest first. */
export function gapsBetween(days: readonly number[]): number[] {
  return days.slice(1).map((day, i) => day - days[i]!);
}

export const SOURCES = ['apple', 'google', 'winget', 'homebrew', 'steam', 'feed'] as const;
export type Source = (typeof SOURCES)[number];

/** Where a listing's releases are read from, by its id ("mac:homebrew:slack"). */
export function sourceOfId(id: string): Source {
  const [platform, kind] = id.split(':');
  if (platform === 'apple' || platform === 'google') return platform;
  return kind === 'winget' || kind === 'homebrew' || kind === 'steam' ? kind : 'feed';
}

/* --------------------------------- Model --------------------------------- */

/** What moves the chance of a day, in log-odds. */
export const EFFECTS = [
  'base',
  /** The chance by the calendar clock, and by the working clock. */
  'calendar',
  'working',
  'weekday',
  /** The first and second day after a release: follow-up fixes. */
  'nextDay',
  'secondDay',
  /** The log of the days waited. */
  'waited',
  ...QUIET_SPELLS,
  /** The push from a platform that this listing tends to follow. */
  'follows',
] as const;
export type Effect = (typeof EFFECTS)[number];

export interface ForecastModel {
  effects: Record<Effect, number>;
  /** Releases per weekday (Sunday first) relative to the average day, by source. */
  weekdays: Record<Source, readonly number[]>;
  /** The usual gap in days, by source: a start for listings with few releases. */
  usualGap: Record<Source, number>;
  /** The chance that a release still isn't visible after 0, 1, 2... days, by source. */
  unseen: Record<Source, readonly number[]>;
  /** Share of releases in each hour of a day (which starts at 07:00 UTC). */
  hours: readonly number[];
}

/** Used until the checker has written what it learned. From the history as of December 2026. */
export const DEFAULT_MODEL: ForecastModel = {
  effects: {
    base: 0.19,
    calendar: 0.62,
    working: 0.49,
    weekday: 0.61,
    nextDay: -0.16,
    secondDay: 0.09,
    waited: 0.11,
    christmas: -0.64,
    newYear: -0.8,
    holiday: -0.56,
    independence: -0.35,
    follows: 1.89,
  },
  weekdays: {
    apple: [0.6, 2.1, 0.9, 1.4, 1.0, 0.7, 0.3],
    google: [0.2, 1.5, 1.5, 1.1, 1.1, 1.3, 0.2],
    winget: [0.2, 1.0, 1.4, 1.4, 1.8, 1.0, 0.2],
    homebrew: [0.2, 1.2, 1.7, 1.6, 1.5, 0.8, 0.2],
    steam: [0.1, 0.6, 1.5, 1.4, 2.8, 0.6, 0.1],
    feed: [0.1, 1.3, 2.1, 1.5, 1.1, 0.8, 0.1],
  },
  usualGap: {
    apple: 7,
    google: 6,
    winget: 7,
    homebrew: 7,
    steam: 13,
    feed: 13,
  },
  unseen: {
    apple: [1, 0.16, 0.09, 0.08, 0.04, 0.02, 0.01],
    google: [1, 0.49, 0.31, 0.22, 0.16, 0.12, 0.07, 0.03, 0.01],
    winget: [1, 0.38, 0.22, 0.18, 0.14, 0.1, 0.07, 0.06, 0.03, 0.01],
    homebrew: [1, 0.06, 0.02, 0.02],
    steam: [1, 0.05],
    feed: [1],
  },
  hours: [
    0.023, 0.019, 0.034, 0.046, 0.031, 0.034, 0.045, 0.039, 0.046, 0.057, 0.064, 0.076, 0.08, 0.04,
    0.054, 0.071, 0.041, 0.038, 0.046, 0.025, 0.031, 0.023, 0.015, 0.021,
  ],
};

/** The learned settings, or the built-in ones without them. */
export function modelFrom(file: ForecastModelFile | null): ForecastModel {
  if (!file) return DEFAULT_MODEL;
  const { effects, weekdays, usualGap, unseen, hours } = file;
  return { effects, weekdays, usualGap, unseen, hours };
}

/** Another platform of the same app, and how much likelier this one is right after it. */
export interface Company {
  /** Its release days, oldest first. */
  days: readonly number[];
  /** Log of "how many times likelier", one and two days after. */
  lift: readonly number[];
}

/** Everything a forecast is made from. */
export interface Rhythm {
  source: Source;
  /** Release days, oldest first. The forecast is for the one after the last. */
  days: readonly number[];
  company?: readonly Company[];
  /** The hours it ships at, when known (see `usualHours`). */
  hours?: readonly number[];
}

/* ------------------------------ Day by day ------------------------------- */

/** Each gap counts half as much as the one this many releases newer. */
const HALF_LIFE = 8;
/** How far a wait strays from the gaps seen before, on a log scale. */
const SPREAD = 0.2;
/** A vague guess that counts like this many gaps, for waits unlike any before. */
const GUESS_WEIGHT = 2;
const GUESS_SPREAD = 0.8;
/** The source's usual gap counts like this many gaps in the vague guess. */
const USUAL_WEIGHT = 0.5;
/** Release days that the listing's weekdays are read from. */
const WEEKDAY_RELEASES = 40;
/** The source's weekdays count like this many of the listing's own releases. */
const WEEKDAY_PULL = 8;
/** Even on the quietest weekday, the working clock moves a little. */
const SLOWEST_WEEKDAY = 0.05;

export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

function logOdds(p: number): number {
  const kept = Math.min(0.995, Math.max(5e-4, p));
  return Math.log(kept / (1 - kept));
}

/** Recency weights for `n` gaps, oldest first. */
export function recencyWeights(n: number, halfLife = HALF_LIFE): number[] {
  return Array.from({ length: n }, (_, i) => 0.5 ** ((n - 1 - i) / halfLife));
}

/** The chance of a wait longer than `x`, from the gaps on one clock. */
function waitingCurve(gaps: readonly number[], usualGap: number): (x: number) => number {
  const logs = gaps.map((gap) => Math.log(gap));
  const weights = recencyWeights(gaps.length);
  const total = weights.reduce((sum, w) => sum + w, 0);
  const middle =
    (logs.reduce((sum, log, i) => sum + log * weights[i]!, 0) + USUAL_WEIGHT * Math.log(usualGap)) /
    (total + USUAL_WEIGHT);
  return (x) => {
    const log = Math.log(x);
    let sum = GUESS_WEIGHT * sigmoid((middle - log) / GUESS_SPREAD);
    for (let i = 0; i < logs.length; i++) {
      sum += weights[i]! * sigmoid((logs[i]! - log) / SPREAD);
    }
    return sum / (total + GUESS_WEIGHT);
  };
}

/** How much a listing ships on each weekday, relative to its average day. */
export function weekdayPace(days: readonly number[], usual: readonly number[]): number[] {
  const recent = days.slice(-WEEKDAY_RELEASES);
  const counts = new Array<number>(7).fill(0);
  for (const day of recent) counts[weekdayOf(day)]! += 1;
  return counts.map((count, i) =>
    Math.max(
      SLOWEST_WEEKDAY,
      ((count + (WEEKDAY_PULL * usual[i]!) / 7) / (recent.length + WEEKDAY_PULL)) * 7,
    ),
  );
}

/** The push on `day` from platforms that released after this listing's last release. */
export function pushFrom(company: readonly Company[], last: number, day: number): number {
  let push = 0;
  for (const { days, lift } of company) {
    for (let i = days.length - 1; i >= 0; i--) {
      const since = day - days[i]!;
      if (since <= 0) continue;
      if (days[i]! > last) push = Math.max(push, lift[since - 1] ?? 0);
      break;
    }
  }
  return push;
}

/**
 * Walks through the days after the last release. Each call moves on by a day
 * and fills `row` with what speaks for and against a release on it, in the
 * order of EFFECTS.
 */
export function dayByDay(
  { source, days, company = [] }: Rhythm,
  model: Pick<ForecastModel, 'weekdays' | 'usualGap'>,
): (row: Float64Array) => void {
  const last = days[days.length - 1]!;
  const recent = days.slice(-RECENT_GAPS - 1);
  const pace = weekdayPace(days, model.weekdays[source]);
  const worked = (day: number) => {
    const spell = quietSpellOn(day);
    return pace[weekdayOf(day)]! * (spell ? QUIET_PACE[spell] : 1);
  };
  const workedGaps = recent.slice(1).map((day, i) => {
    let sum = -worked(day) / 2;
    for (let d = recent[i]! + 1; d <= day; d++) sum += worked(d);
    return Math.max(0.2, sum);
  });
  const usual = model.usualGap[source];
  const longerByCalendar = waitingCurve(gapsBetween(recent), usual);
  const longerByWork = waitingCurve(workedGaps, usual);

  let waited = 0;
  let work = 0;
  let calendarLeft = longerByCalendar(0.5);
  let workLeft = 1;
  return (row) => {
    waited += 1;
    const day = last + waited;
    work += worked(day);
    const calendarNext = longerByCalendar(waited + 0.5);
    const workNext = longerByWork(work);
    const spell = quietSpellOn(day);
    row[0] = 1;
    row[1] = logOdds(1 - calendarNext / calendarLeft);
    row[2] = logOdds(1 - workNext / workLeft);
    row[3] = Math.log(pace[weekdayOf(day)]!);
    row[4] = waited === 1 ? 1 : 0;
    row[5] = waited === 2 ? 1 : 0;
    row[6] = Math.log(waited);
    for (let i = 0; i < QUIET_SPELLS.length; i++) row[7 + i] = spell === QUIET_SPELLS[i] ? 1 : 0;
    row[7 + QUIET_SPELLS.length] = company.length > 0 ? pushFrom(company, last, day) : 0;
    calendarLeft = calendarNext;
    workLeft = workNext;
  };
}

/** The chance of a release on a day, if none came before it. */
export function chanceOf(row: ArrayLike<number>, effects: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < effects.length; i++) sum += effects[i]! * row[i]!;
  return Math.min(0.995, Math.max(5e-4, sigmoid(sum)));
}

/* -------------------------------- Outlook -------------------------------- */

export interface Outlook {
  /** The day `now` falls on. */
  today: number;
  /** The chance that the next release is out already, just not visible yet. */
  out: number;
  /** The chance for (what is left of) today, tomorrow, and so on. */
  chances: number[];
  /** The chance that it takes longer than that. All three add up to 1. */
  later: number;
  /** How common it is that nothing is visible after this long. */
  survival: number;
}

/** The share of a day's releases that are out by `share` of the day. */
export function shareOfDay(hours: readonly number[], share: number): number {
  const at = Math.min(24, Math.max(0, share * 24));
  let sum = 0;
  for (let h = 0; h < Math.floor(at); h++) sum += hours[h]!;
  return Math.min(1, sum + (hours[Math.floor(at)] ?? 0) * (at % 1));
}

/** Releases that the listing's own hours are read from. */
const HOUR_RELEASES = 40;
/** The hours of all listings together count like this many of its own releases. */
const HOUR_PULL = 4;

/** A date without a time is stored as noon UTC sharp. */
export function hasTimeOfDay(time: number): boolean {
  return time % DAY_MS !== DAY_MS / 2;
}

/** The hour of the day a release came at (0 is the hour from 07:00 UTC). */
export function hourOf(time: number): number {
  return Math.floor((time - startOfDay(dayOf(time))) / HOUR_MS);
}

/** Share of a listing's releases in each hour of a day, leaning on `usual` while it has few. */
export function usualHours(releases: readonly Release[], usual: readonly number[]): number[] {
  const times = releases.map(({ time }) => time).filter(hasTimeOfDay);
  const recent = times.slice(-HOUR_RELEASES);
  const hours = usual.map((share) => share * HOUR_PULL);
  for (const time of recent) {
    const hour = hourOf(time);
    // An hour earlier or later is nearly as common.
    hours[hour]! += 0.5;
    hours[(hour + 23) % 24]! += 0.25;
    hours[(hour + 1) % 24]! += 0.25;
  }
  const total = hours.reduce((sum, share) => sum + share, 0);
  return hours.map((share) => share / total);
}

/**
 * The chance that a release from `age` days ago isn't visible yet. Within a
 * day it falls by the same share every hour: most show up in the first few.
 */
export function unseenAfter(unseen: readonly number[], age: number): number {
  const i = Math.floor(age);
  const a = unseen[i] ?? 0;
  const b = unseen[i + 1] ?? 0;
  return b > 0 ? a * (b / a) ** (age - i) : a * (1 - (age - i));
}

/** When the next release comes, given that none is visible by `now`. */
export function outlookFor(rhythm: Rhythm, now: number, model: ForecastModel): Outlook {
  const last = rhythm.days[rhythm.days.length - 1]!;
  const today = Math.max(last, dayOf(now));
  const share = Math.min(1, Math.max(0, (now - startOfDay(today)) / DAY_MS));
  const unseen = model.unseen[rhythm.source];
  const hours = rhythm.hours ?? model.hours;
  const effects = EFFECTS.map((effect) => model.effects[effect]);
  const step = dayByDay(rhythm, model);
  const row = new Float64Array(EFFECTS.length);

  let survival = 1;
  let left = 1;
  let out = 0;
  // Nothing more on the day of the last release itself.
  const chances: number[] = today === last ? [0] : [];
  const oldest = today - unseen.length;
  for (let day = last + 1; day <= today + MAX_DAYS; day++) {
    step(row);
    const chance = chanceOf(row, effects);
    // Releases before `oldest` would be visible by now.
    if (day < oldest) {
      survival *= 1 - chance;
      continue;
    }
    const comes = left * chance;
    left -= comes;
    if (day < today) {
      out += comes * unseenAfter(unseen, today - day - 0.5 + share);
    } else if (day === today) {
      const gone = comes * shareOfDay(hours, share);
      out += gone * unseenAfter(unseen, share / 2);
      chances.push(comes - gone);
    } else {
      chances.push(comes);
      if (left < 0.02) break;
    }
  }
  const total = out + left + chances.reduce((sum, c) => sum + c, 0);
  return {
    today,
    out: out / total,
    chances: chances.map((c) => c / total),
    later: left / total,
    survival: survival * total,
  };
}

export interface DayWindow {
  /** Index of the first and last day. */
  from: number;
  to: number;
  /** The chance that the next release comes in it. */
  chance: number;
  /** The day to name: the likeliest (`BY_DAY`), or the middle of a window that is too wide for one. */
  likely: number;
}

/**
 * The next days are told apart one by one up to here. Expected days that end
 * later are about weeks: they are drawn by the week, and the day to name is
 * the likeliest one of the likeliest week. A single day can win by a hair in
 * a week that is not. Replayed on past updates, both come equally close.
 */
export const BY_DAY = 15;

/** Expected days that span three weeks or more have no single day worth naming. */
export const WIDE_WINDOW = 21;

/**
 * The fewest days in a row that hold `target` of the chance (of those, the
 * likeliest). Null when the days don't add up to that much.
 */
export function windowOf(
  chances: readonly number[],
  target: number = FORECAST_TARGET,
): DayWindow | null {
  let best: { from: number; to: number; chance: number } | null = null;
  let from = 0;
  let sum = 0;
  for (let to = 0; to < chances.length; to++) {
    sum += chances[to]!;
    while (from < to && sum - chances[from]! >= target) sum -= chances[from++]!;
    if (sum < target) continue;
    const longer = best ? to - from - (best.to - best.from) : -1;
    if (longer < 0 || (longer === 0 && sum > best!.chance)) best = { from, to, chance: sum };
  }
  if (!best) return null;
  let likely = best.from;
  if (best.to - best.from >= WIDE_WINDOW) {
    for (let left = best.chance / 2; (left -= chances[likely]!) > 0;) likely++;
  } else {
    const week = best.to > BY_DAY ? likeliestWeek(chances, best) * 7 : null;
    const first = Math.max(best.from, week ?? 0);
    const last = week === null ? best.to : Math.min(best.to, week + 6);
    likely = first;
    for (let i = first; i <= last; i++) if (chances[i]! > chances[likely]!) likely = i;
  }
  return { ...best, likely };
}

/** Of the weeks from today that hold expected days, the one with the best chance. */
function likeliestWeek(
  chances: readonly number[],
  { from, to }: { from: number; to: number },
): number {
  let best = Math.floor(from / 7);
  let top = -1;
  for (let week = best; week * 7 <= to; week++) {
    const chance = chances.slice(week * 7, week * 7 + 7).reduce((sum, c) => sum + c, 0);
    if (chance > top) [best, top] = [week, chance];
  }
  return best;
}

/* --------------------------------- Shape --------------------------------- */

/** Weighted quantile with midpoint interpolation (equal weights give the usual quantile). */
export function weightedQuantile(
  values: readonly number[],
  weights: readonly number[],
  q: number,
): number {
  if (values.length === 0) return Number.NaN;
  const order = values.map((_, i) => i).sort((a, b) => values[a]! - values[b]!);
  const total = weights.reduce((sum, w) => sum + w, 0);
  let seen = 0;
  const points = order.map((i) => {
    const point = { p: (seen + weights[i]! / 2) / total, v: values[i]! };
    seen += weights[i]!;
    return point;
  });
  if (q <= points[0]!.p) return points[0]!.v;
  for (let k = 1; k < points.length; k++) {
    const b = points[k]!;
    if (q <= b.p) {
      const a = points[k - 1]!;
      return a.v + ((b.v - a.v) * (q - a.p)) / (b.p - a.p);
    }
  }
  return points[points.length - 1]!.v;
}

/** Typical gap and the middle half of recent gaps, in days. */
export function gapShape(gaps: readonly number[]): { typical: number; low: number; high: number } {
  const weights = recencyWeights(gaps.length);
  const logs = gaps.map((days) => Math.log(days));
  const at = (q: number) => Math.exp(weightedQuantile(logs, weights, q));
  return { typical: at(0.5), low: at(0.25), high: at(0.75) };
}

export function median(values: readonly number[]): number {
  return weightedQuantile(
    values,
    values.map(() => 1),
    0.5,
  );
}
