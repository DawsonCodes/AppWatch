/**
 * Teaches the release forecast (src/shared/forecast.ts) from AppWatch's own
 * records, on every checker run that records something new:
 *
 *  1. Stores: on which weekdays each source releases, how long its listings
 *     usually wait, and how late it shows a release.
 *  2. Replay: every wait between two releases is played back day by day, with
 *     only what was known then. How much each clue counts is set so that the
 *     days that did bring a release were given the best possible chances
 *     (a logistic regression). A dozen numbers, shared by all listings.
 *  3. Company: where a listing kept following the same app on another
 *     platform more often than its own rhythm explains, it learns to expect that.
 *  4. Live check: real forecasts are logged before the release they predict
 *     and scored when it lands (forecast log).
 *
 * Every recorded release adds to what this learns from, so the forecasts
 * sharpen over time without anyone tuning them.
 */

import type {
  ForecastLogFile,
  ForecastModelFile,
  ForecastRecord,
  ScoredForecast,
  VersionHistoryEntry,
} from '../../src/shared/types.ts';
import type { Company, ForecastModel, Rhythm, Source } from '../../src/shared/forecast.ts';
import {
  chanceOf,
  DAY_MS,
  dayByDay,
  dayOf,
  DEFAULT_MODEL,
  EFFECTS,
  gapsBetween,
  hasTimeOfDay,
  hourOf,
  median,
  MIN_GAPS,
  outlookFor,
  pushFrom,
  releaseDaysOf,
  releasesOf,
  SOURCES,
  sourceOfId,
  startOfDay,
  usualHours,
  weekdayOf,
  windowOf,
} from '../../src/shared/forecast.ts';

type History = Readonly<Record<string, readonly VersionHistoryEntry[]>>;

/** Waits are followed for at most this many days. */
const LONGEST_WAIT = 400;
/** The built-in settings count like this much evidence against what the history says. */
const DEFAULTS_PULL = 5;
/** Sources need this many releases before their own numbers are used. */
const MIN_SOURCE_RELEASES = 30;
/** A release seen later than this was filled in afterwards, not shown late. */
const LATEST_SEEN_DAYS = 10;
/** Company counts from this many releases right after the other platform's... */
const MIN_FOLLOWED = 5;
/** ...when chance alone would hardly ever bring that many (in standard deviations). */
const FOLLOW_CERTAINTY = 4;
const FOLLOW_PULL = 2;
/** One and two days after the other platform. */
const FOLLOW_DAYS = 2;
/** Replayed releases kept per listing. */
const REPLAYS_KEPT = 20;
/** Fewer say little about how well a listing can be forecast. */
const MIN_REPLAYS = 3;
/** Scored forecasts kept per listing. */
const SCORED_KEPT = 20;

const K = EFFECTS.length;
const FOLLOWS = EFFECTS.indexOf('follows');

function round(value: number, digits = 3): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

const bySource = <T>(of: (source: Source) => T) =>
  Object.fromEntries(SOURCES.map((source) => [source, of(source)])) as Record<Source, T>;

/* -------------------------------- Stores --------------------------------- */

function learnStores(
  history: History,
  daysOf: ReadonlyMap<string, number[]>,
): Omit<ForecastModel, 'effects'> {
  const releases = bySource(() => new Array<number>(7).fill(0));
  const gaps = bySource<number[]>(() => []);
  const delays = bySource<number[]>(() => []);
  const hours = new Array<number>(24).fill(1);
  for (const [id, entries] of Object.entries(history)) {
    const source = sourceOfId(id);
    const days = daysOf.get(id)!;
    for (const day of days) releases[source][weekdayOf(day)]! += 1;
    gaps[source].push(...gapsBetween(days));

    // Versions that were recorded together were filled in from an archive.
    const together = new Map<string, number>();
    for (const { detectedAt } of entries) {
      together.set(detectedAt, (together.get(detectedAt) ?? 0) + 1);
    }
    for (const { releaseDate, detectedAt } of entries) {
      const time = releaseDate ? Date.parse(releaseDate) : Number.NaN;
      if (Number.isNaN(time)) continue;
      if (hasTimeOfDay(time)) hours[hourOf(time)]! += 1;
      const delay = (Date.parse(detectedAt) - time) / DAY_MS;
      if (together.get(detectedAt) === 1 && delay >= 0 && delay <= LATEST_SEEN_DAYS) {
        delays[source].push(delay);
      }
    }
  }
  const allHours = hours.reduce((sum, n) => sum + n, 0);
  return {
    weekdays: bySource((source) => {
      const total = releases[source].reduce((sum, n) => sum + n, 0);
      if (total < MIN_SOURCE_RELEASES) return DEFAULT_MODEL.weekdays[source];
      return releases[source].map((n) => round(((n + 1) / (total + 7)) * 7));
    }),
    usualGap: bySource((source) =>
      gaps[source].length < MIN_SOURCE_RELEASES
        ? DEFAULT_MODEL.usualGap[source]
        : round(median(gaps[source]), 1),
    ),
    unseen: bySource((source) => {
      const seen = delays[source];
      if (seen.length < MIN_SOURCE_RELEASES) return DEFAULT_MODEL.unseen[source];
      const after = Array.from({ length: LATEST_SEEN_DAYS + 1 }, (_, days) =>
        days === 0 ? 1 : round(seen.filter((delay) => delay > days).length / seen.length),
      );
      return after.slice(0, after.filter((share) => share >= 0.01).length);
    }),
    hours: hours.map((n) => round(n / allHours, 4)),
  };
}

/* -------------------------------- Replay --------------------------------- */

/** The days after one release, up to and including the next one. */
interface Wait {
  id: string;
  rhythm: Rhythm;
  length: number;
  /** False when the next release is still to come. */
  ended: boolean;
  /** What spoke for and against a release on each day (EFFECTS, day after day). */
  rows: Float64Array;
}

function waitsOf(
  daysOf: ReadonlyMap<string, number[]>,
  stores: Omit<ForecastModel, 'effects'>,
  today: number,
): Wait[] {
  const waits: Wait[] = [];
  for (const [id, days] of daysOf) {
    const source = sourceOfId(id);
    // The last few days may still hold releases that aren't visible yet.
    const known = today - stores.unseen[source].filter((share) => share >= 0.1).length;
    for (let i = MIN_GAPS; i < days.length; i++) {
      const next = days[i + 1];
      const wait = (next ?? known) - days[i]!;
      const length = Math.min(LONGEST_WAIT, wait);
      if (length < 1) continue;
      const rhythm: Rhythm = { source, days: days.slice(0, i + 1) };
      const rows = new Float64Array(length * K);
      const step = dayByDay(rhythm, stores);
      for (let day = 0; day < length; day++) step(rows.subarray(day * K, (day + 1) * K));
      waits.push({ id, rhythm, length, ended: next !== undefined && wait === length, rows });
    }
  }
  return waits;
}

/** Solves `a · x = b` for a symmetric matrix that only has its lower half filled in. */
function solve(a: number[][], b: number[]): number[] {
  const n = b.length;
  const m = b.map((value, r) => [...b.map((_, c) => (c <= r ? a[r]![c]! : a[c]![r]!)), value]);
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(m[r]![i]!) > Math.abs(m[pivot]![i]!)) pivot = r;
    }
    [m[i], m[pivot]] = [m[pivot]!, m[i]!];
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = m[r]![i]! / m[i]![i]!;
      for (let c = i; c <= n; c++) m[r]![c]! -= f * m[i]![c]!;
    }
  }
  return m.map((row, i) => row[n]! / row[i]!);
}

/** The effects under which the releases came least as a surprise (Newton's method). */
function fitEffects(waits: readonly Wait[]): number[] {
  const start = EFFECTS.map((effect) => DEFAULT_MODEL.effects[effect]);
  let effects = start;
  for (let round = 0; round < 8; round++) {
    const slope = effects.map((value, i) => DEFAULTS_PULL * (start[i]! - value));
    const curve = effects.map((_, r) => effects.map((_, c) => (r === c ? DEFAULTS_PULL : 0)));
    for (const { rows, length, ended } of waits) {
      for (let day = 0; day < length; day++) {
        const at = day * K;
        const chance = chanceOf(rows.subarray(at, at + K), effects);
        const miss = (ended && day === length - 1 ? 1 : 0) - chance;
        const weight = chance * (1 - chance);
        for (let r = 0; r < K; r++) {
          const x = rows[at + r]!;
          if (x === 0) continue;
          slope[r]! += miss * x;
          for (let c = 0; c <= r; c++) curve[r]![c]! += weight * x * rows[at + c]!;
        }
      }
    }
    const change = solve(curve, slope);
    effects = effects.map((value, i) => value + change[i]!);
    if (Math.max(...change.map(Math.abs)) < 1e-4) break;
  }
  return effects;
}

/* -------------------------------- Company -------------------------------- */

/**
 * Learns which platforms each listing follows, and fills in the push they gave
 * on every replayed day, each time from what came before that day's wait.
 */
function learnCompany(
  waits: readonly Wait[],
  daysOf: ReadonlyMap<string, number[]>,
  platforms: ReadonlyMap<string, readonly string[]>,
  effects: readonly number[],
): Map<string, { id: string; lift: number[] }[]> {
  /** Per listing and other platform: releases 1, 2... days after it, and how many to expect. */
  const seen = new Map<string, Map<string, { came: number[]; expected: number[] }>>();
  const companyOf = (id: string): { id: string; lift: number[] }[] =>
    [...(seen.get(id) ?? [])]
      .map(([other, { came, expected }]) => ({
        id: other,
        lift: came.map((count, i) => {
          const usual = expected[i]!;
          const certain = count - usual >= FOLLOW_CERTAINTY * Math.sqrt(usual);
          if (count < MIN_FOLLOWED || !certain) return 0;
          return round(Math.log((count + FOLLOW_PULL) / (usual + FOLLOW_PULL)));
        }),
      }))
      .filter(({ lift }) => lift.some((value) => value > 0));

  for (const { id, rhythm, length, ended, rows } of waits) {
    const others = platforms.get(id) ?? [];
    if (others.length === 0) continue;
    const last = rhythm.days[rhythm.days.length - 1]!;
    const company: Company[] = companyOf(id).map(({ id, lift }) => ({
      days: daysOf.get(id)!,
      lift,
    }));
    const pairs = seen.get(id) ?? new Map<string, { came: number[]; expected: number[] }>();
    seen.set(id, pairs);
    // First the push (from earlier waits only), then what this wait adds.
    const chances: number[] = [];
    for (let day = 0; day < length; day++) {
      const row = rows.subarray(day * K, (day + 1) * K);
      chances.push(chanceOf(row, effects));
      row[FOLLOWS] = pushFrom(company, last, last + day + 1);
    }
    for (const other of others) {
      const pair = pairs.get(other) ?? {
        came: new Array<number>(FOLLOW_DAYS).fill(0),
        expected: new Array<number>(FOLLOW_DAYS).fill(0),
      };
      pairs.set(other, pair);
      const days = daysOf.get(other) ?? [];
      for (const [i, day] of days.entries()) {
        if (day <= last || day >= last + length) continue;
        for (let after = 1; after <= FOLLOW_DAYS; after++) {
          const at = day + after - last;
          if (at > length || (days[i + 1] ?? Infinity) < day + after) break;
          pair.expected[after - 1]! += chances[at - 1]!;
          if (ended && at === length) pair.came[after - 1]! += 1;
        }
      }
    }
  }
  return new Map([...seen.keys()].map((id) => [id, companyOf(id)]));
}

/* --------------------------------- Model --------------------------------- */

function recordOf(results: readonly { hit: boolean; errorDays: number }[]): ForecastRecord | null {
  if (results.length === 0) return null;
  return {
    forecasts: results.length,
    hits: results.filter(({ hit }) => hit).length,
    medianErrorDays: round(median(results.map(({ errorDays }) => errorDays)), 1),
  };
}

export interface TrainingOptions {
  trainedAt: string;
  /** The listings of each app, for those on more than one platform. */
  apps?: readonly (readonly string[])[];
}

/** Learn the forecast model from the recorded history and the forecast log. */
export function trainForecastModel(
  history: History,
  log: ForecastLogFile | null,
  { trainedAt, apps = [] }: TrainingOptions,
): ForecastModelFile {
  const ids = Object.keys(history).sort();
  const daysOf = new Map(ids.map((id) => [id, releaseDaysOf(releasesOf(history[id]!))]));
  const platforms = new Map<string, readonly string[]>();
  for (const app of apps) {
    for (const id of app) {
      platforms.set(
        id,
        app.filter((other) => other !== id && daysOf.has(other)),
      );
    }
  }

  const stores = learnStores(history, daysOf);
  const waits = waitsOf(daysOf, stores, dayOf(Date.parse(trainedAt)));
  const follows = learnCompany(waits, daysOf, platforms, fitEffects(waits));
  const learned = fitEffects(waits);
  const effects = Object.fromEntries(
    EFFECTS.map((effect, i) => [effect, round(learned[i]!)]),
  ) as ForecastModel['effects'];
  const model: ForecastModel = { effects, ...stores };

  // How each listing's last updates would have been forecast, right after the
  // one before. The effects are shared by thousands of releases, so knowing
  // how one of them turned out makes no difference.
  const replays = new Map<string, { hit: boolean; errorDays: number }[]>();
  for (const { id, rhythm, length, ended } of waits) {
    if (!ended) continue;
    const release = startOfDay(rhythm.days[rhythm.days.length - 1]!);
    const window = windowOf(outlookFor(rhythm, release, model).chances);
    if (!window) continue;
    const results = replays.get(id) ?? [];
    results.push({
      hit: length >= window.from && length <= window.to,
      errorDays: Math.abs(length - window.likely),
    });
    replays.set(id, results);
  }

  const listings: ForecastModelFile['listings'] = {};
  for (const id of ids) {
    const entry: ForecastModelFile['listings'][string] = {};
    const company = follows.get(id) ?? [];
    if (company.length > 0) entry.follows = company;
    const replay = (replays.get(id) ?? []).slice(-REPLAYS_KEPT);
    if (replay.length >= MIN_REPLAYS) {
      entry.replay = {
        results: replay.map(({ hit }) => (hit ? '1' : '0')).join(''),
        medianErrorDays: recordOf(replay)!.medianErrorDays,
      };
    }
    const live = recordOf(log?.listings[id]?.scored ?? []);
    if (live) entry.live = live;
    if (Object.keys(entry).length > 0) listings[id] = entry;
  }

  return {
    schemaVersion: 2,
    trainedAt,
    ...model,
    listings,
    replay: recordOf([...replays.values()].flat()) ?? {
      forecasts: 0,
      hits: 0,
      medianErrorDays: 0,
    },
    live: recordOf(Object.values(log?.listings ?? {}).flatMap((listing) => listing.scored)),
  };
}

/* ------------------------------ Forecast log ------------------------------ */

const iso = (time: number) => new Date(time).toISOString();

/**
 * Whether a release came in the window, counted in days, like people read it.
 * A release from before the forecast that only became visible afterwards
 * counts as coming on the day of the forecast.
 */
function score(forecast: Omit<ScoredForecast, 'hit' | 'errorDays'>): ScoredForecast {
  const on = (time: string) => dayOf(Date.parse(time));
  const day = Math.max(on(forecast.actual), on(forecast.madeAt));
  return {
    ...forecast,
    hit: day >= on(forecast.from) && day <= on(forecast.to),
    errorDays: Math.abs(day - on(forecast.point)),
  };
}

/**
 * Score open forecasts whose release has landed. Listings no longer tracked
 * are dropped; a forecast whose starting release disappeared from the
 * history (a corrected date) is discarded.
 */
export function scoreForecasts(
  previous: ForecastLogFile | null,
  history: History,
): ForecastLogFile {
  const listings: ForecastLogFile['listings'] = {};
  for (const id of Object.keys(history).sort()) {
    const before = previous?.listings[id];
    if (!before) continue;
    const releases = releasesOf(history[id]!);
    const scored = before.scored.map(score);
    let open = before.open;
    if (open) {
      const after = dayOf(Date.parse(open.after));
      const next = releases.find(({ time }) => dayOf(time) > after);
      const known = releases.some(({ time }) => dayOf(time) === after);
      if (next && known) scored.push(score({ ...open, actual: iso(next.time) }));
      if (next || !known) open = null;
    }
    if (open || scored.length > 0) listings[id] = { open, scored: scored.slice(-SCORED_KEPT) };
  }
  return { schemaVersion: 1, listings };
}

/** What the forecast of a listing is made from. */
function rhythmOf(id: string, history: History, model: ForecastModelFile): Rhythm {
  const releases = releasesOf(history[id] ?? []);
  return {
    source: sourceOfId(id),
    days: releaseDaysOf(releases),
    hours: usualHours(releases, model.hours),
    company: (model.listings[id]?.follows ?? []).map((other) => ({
      days: releaseDaysOf(releasesOf(history[other.id] ?? [])),
      lift: other.lift,
    })),
  };
}

/**
 * Record a forecast, made now, for every listing without an open one: when
 * its next release should land, counting from its latest release. It is
 * scored by `scoreForecasts` once that release is recorded.
 */
export function recordForecasts(
  log: ForecastLogFile,
  history: History,
  model: ForecastModelFile,
  now: Date,
): ForecastLogFile {
  const listings: ForecastLogFile['listings'] = {};
  for (const id of Object.keys(history).sort()) {
    const before = log.listings[id];
    if (before) listings[id] = before;
    if (before?.open) continue;
    const rhythm = rhythmOf(id, history, model);
    const last = rhythm.days[rhythm.days.length - 1];
    if (last === undefined || rhythm.days.length <= MIN_GAPS || last > dayOf(now.getTime())) {
      continue;
    }
    const { today, out, chances } = outlookFor(rhythm, now.getTime(), model);
    const window = windowOf([chances[0]! + out, ...chances.slice(1)]);
    if (!window) continue;
    const releases = releasesOf(history[id]!);
    listings[id] = {
      open: {
        madeAt: now.toISOString(),
        after: iso(releases[releases.length - 1]!.time),
        from: iso(startOfDay(today + window.from)),
        to: iso(startOfDay(today + window.to)),
        point: iso(startOfDay(today + window.likely)),
        chance: round(window.chance, 2),
      },
      scored: before?.scored ?? [],
    };
  }
  return { schemaVersion: 1, listings };
}
