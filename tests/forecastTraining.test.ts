import { describe, expect, it } from 'vitest';
import {
  recordForecasts,
  scoreForecasts,
  trainForecastModel,
} from '../scripts/lib/forecastTraining.ts';
import { DEFAULT_MODEL } from '../src/shared/forecast.ts';
import type { ForecastLogFile, VersionHistoryEntry } from '../src/shared/types.ts';
import { validateForecastLogFile, validateForecastModelFile } from '../src/shared/validate.ts';

const DAY = 86_400_000;
const BASE = Date.parse('2026-02-02T16:00:00Z'); // a Monday
const iso = (days: number) => new Date(BASE + days * DAY).toISOString();

/** Releases on the given days after BASE, noticed `delay` days later; newest first. */
function entries(days: readonly number[], delay = 0.05): VersionHistoryEntry[] {
  return days
    .map((d, i) => ({
      version: `1.${i}`,
      releaseDate: iso(d),
      releaseNotes: null,
      detectedAt: iso(d + delay),
    }))
    .reverse();
}

/** Irregular release days, the same on every run. */
function irregular(seed: number, count: number, from = 3, to = 19): number[] {
  let state = seed;
  let at = 0;
  return Array.from({ length: count }, () => {
    state = (state * 16807) % 2147483647;
    at += from + Math.floor((state / 2147483647) * (to - from));
    return at;
  });
}

const weekly = (count: number) => entries(Array.from({ length: count }, (_, i) => i * 7));

const HISTORY: Record<string, VersionHistoryEntry[]> = {
  'apple:1': weekly(30),
  'apple:2': entries(irregular(7, 24)),
  'google:a': weekly(25),
  'mac:homebrew:x': entries([0, 1, 15, 16, 40, 41, 80, 81, 130, 131, 160, 175, 176, 200, 203]),
  'apple:short': entries([0]),
};
const TRAINED = { trainedAt: iso(206) };
const EMPTY_LOG: ForecastLogFile = { schemaVersion: 1, listings: {} };

describe('trainForecastModel', () => {
  const model = trainForecastModel(HISTORY, null, TRAINED);

  it('makes a valid model from the replayed history', () => {
    expect(validateForecastModelFile(model)).toEqual([]);
    expect(model.replay.forecasts).toBeGreaterThan(70);
    expect(model.replay.hits).toBeLessThanOrEqual(model.replay.forecasts);
    expect(model.live).toBeNull();
    expect(trainForecastModel(HISTORY, null, TRAINED)).toEqual(model);
  });

  it('keeps how the last updates of each listing turned out', () => {
    const steady = model.listings['apple:1']!.replay!;
    expect(steady.results).toHaveLength(20);
    expect(steady.results.replaceAll('0', '').length).toBeGreaterThanOrEqual(19);
    expect(steady.medianErrorDays).toBe(0);
    const wild = model.listings['mac:homebrew:x']!.replay!;
    expect(wild.medianErrorDays).toBeGreaterThan(1);
    expect(model.listings['apple:short']).toBeUndefined();
  });

  it('learns the weekdays of a store once it has seen enough', () => {
    expect(model.weekdays.apple[1]).toBeGreaterThan(2);
    expect(model.weekdays.homebrew).toEqual(DEFAULT_MODEL.weekdays.homebrew);
  });

  it('learns how late a store shows releases', () => {
    const slow = trainForecastModel(
      {
        'google:a': entries(irregular(3, 20), 2.5),
        'google:b': entries(irregular(5, 20), 0.5),
      },
      null,
      TRAINED,
    );
    expect(slow.unseen.google).toEqual([1, 0.5, 0.5]);
    expect(slow.unseen.apple).toEqual(DEFAULT_MODEL.unseen.apple);
  });

  it('ignores versions that were filled in from an archive', () => {
    const archive = entries(irregular(3, 40)).map((entry, i) => ({
      ...entry,
      detectedAt: iso(500 + (i % 2)),
    }));
    const { unseen } = trainForecastModel({ 'google:a': archive }, null, TRAINED);
    expect(unseen.google).toEqual(DEFAULT_MODEL.unseen.google);
  });

  it('learns which platform follows which', () => {
    const mac = irregular(11, 30, 6, 24);
    const history = {
      'mac:homebrew:app': entries(mac),
      'windows:winget:app': entries(mac.map((day) => day + 1)),
      'apple:9': entries(irregular(29, 30, 6, 24)),
    };
    const { listings } = trainForecastModel(history, null, {
      trainedAt: iso(mac[29]! + 3),
      apps: [Object.keys(history)],
    });
    expect(listings['windows:winget:app']?.follows).toEqual([
      { id: 'mac:homebrew:app', lift: [expect.any(Number), 0] },
    ]);
    expect(listings['windows:winget:app']!.follows![0]!.lift[0]).toBeGreaterThan(1);
    expect(listings['mac:homebrew:app']?.follows).toBeUndefined();
    expect(listings['apple:9']?.follows).toBeUndefined();
  });

  it('counts the real forecasts', () => {
    const forecast = {
      madeAt: iso(1),
      after: iso(0),
      from: iso(7),
      to: iso(8),
      point: iso(7),
      errorDays: 0,
      hit: true,
      actual: iso(7),
    };
    const log: ForecastLogFile = {
      schemaVersion: 1,
      listings: {
        'apple:1': {
          open: null,
          scored: [forecast, { ...forecast, hit: false, errorDays: 4, actual: iso(11) }],
        },
      },
    };
    const { live, listings } = trainForecastModel(HISTORY, log, TRAINED);
    expect(live).toEqual({ forecasts: 2, hits: 1, medianErrorDays: 2 });
    expect(listings['apple:1']!.live).toEqual(live);
  });

  it('falls back to the built-in settings without a history', () => {
    const empty = trainForecastModel({}, null, TRAINED);
    expect(validateForecastModelFile(empty)).toEqual([]);
    expect(empty.replay.forecasts).toBe(0);
    expect(empty.weekdays).toEqual(DEFAULT_MODEL.weekdays);
    expect(empty.effects).toEqual(DEFAULT_MODEL.effects);
  });
});

describe('forecast log', () => {
  const model = trainForecastModel(HISTORY, null, TRAINED);
  const made = new Date(BASE + (29 * 7 + 1) * DAY);
  const first = recordForecasts(EMPTY_LOG, HISTORY, model, made);

  it('records a forecast for listings with enough history', () => {
    expect(validateForecastLogFile(first)).toEqual([]);
    const open = first.listings['apple:1']!.open!;
    expect(open.madeAt).toBe(made.toISOString());
    expect(open.after).toBe(iso(29 * 7));
    // The start of the forecast's day: the next Monday.
    expect(open.point.slice(0, 10)).toBe(iso(30 * 7).slice(0, 10));
    expect(open.chance).toBeGreaterThanOrEqual(0.66);
    expect(first.listings['apple:short']).toBeUndefined();
  });

  it('scores it once the release lands, then records a new one', () => {
    const landed = { ...HISTORY, 'apple:1': weekly(31) };
    const scored = scoreForecasts(first, landed);
    const result = scored.listings['apple:1']!;
    expect(result.open).toBeNull();
    expect(result.scored).toEqual([
      expect.objectContaining({ actual: iso(30 * 7), hit: true, errorDays: 0 }),
    ]);

    const next = recordForecasts(scored, landed, model, new Date(BASE + (30 * 7 + 1) * DAY));
    expect(next.listings['apple:1']!.open!.after).toBe(iso(30 * 7));
    expect(next.listings['apple:1']!.scored).toHaveLength(1);
    expect(validateForecastLogFile(next)).toEqual([]);
  });

  it('counts by day, whatever the hour', () => {
    const open = {
      ...first.listings['apple:1']!.open!,
      to: first.listings['apple:1']!.open!.point,
    };
    const log: ForecastLogFile = {
      schemaVersion: 1,
      listings: { 'apple:1': { open, scored: [] } },
    };
    const evening = { ...weekly(31)[0]!, releaseDate: iso(30 * 7 + 0.55) };
    const { scored } = scoreForecasts(log, { 'apple:1': [evening, ...weekly(30)] }).listings[
      'apple:1'
    ]!;
    expect(scored[0]).toMatchObject({ hit: true, errorDays: 0 });
  });

  it('counts a release that was out already, but not visible yet, as today', () => {
    // Forecast on day 209 for "today"; the release from day 208 shows up later.
    const today = (offset: number) => iso(30 * 7 - 1 + offset);
    const open = {
      madeAt: today(0),
      after: iso(29 * 7),
      from: today(0),
      to: today(1),
      point: today(0),
    };
    const log: ForecastLogFile = {
      schemaVersion: 1,
      listings: { 'google:a': { open, scored: [] } },
    };
    const history = { 'google:a': entries([0, 29 * 7, 30 * 7 - 2]) };
    expect(scoreForecasts(log, history).listings['google:a']!.scored[0]).toMatchObject({
      hit: true,
      errorDays: 0,
    });
  });

  it('keeps waiting while no release has landed, and drops untracked listings', () => {
    expect(scoreForecasts(first, HISTORY).listings['apple:1']).toEqual(first.listings['apple:1']);
    const again = recordForecasts(first, HISTORY, model, new Date(made.getTime() + 3 * DAY));
    expect(again).toEqual(first);
    const { 'apple:2': _removed, ...rest } = HISTORY;
    expect(scoreForecasts(first, rest).listings['apple:2']).toBeUndefined();
  });

  it('discards a forecast whose starting release disappeared', () => {
    const corrected = { ...HISTORY, 'apple:1': weekly(29) };
    expect(scoreForecasts(first, corrected).listings['apple:1']).toBeUndefined();
  });

  it('still forecasts listings that are long overdue', () => {
    const later = new Date(BASE + 320 * DAY);
    expect(
      recordForecasts(EMPTY_LOG, HISTORY, model, later).listings['apple:1']?.open,
    ).toBeTruthy();
  });
});
