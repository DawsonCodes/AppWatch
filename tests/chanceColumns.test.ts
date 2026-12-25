import { describe, expect, it } from 'vitest';
import { columnsFor } from '../src/components/RhythmCharts.tsx';
import type { NextRelease } from '../src/lib/cadence.ts';
import { windowOf } from '../src/shared/forecast.ts';

/** A forecast with these chances for the days from today. */
function forecast(chances: number[]): NextRelease {
  const start = (day: number) => new Date(2026, 7, 3 + day).getTime();
  const window = windowOf(chances)!;
  return {
    days: chances.map((chance, day) => ({ start: start(day), chance })),
    out: 0,
    later: 0,
    from: start(window.from),
    to: start(window.to),
    chance: window.chance,
    likely: start(window.likely),
    likelyChance: chances[window.likely]!,
    wide: false,
  };
}

/** One bell of chances around `peak`, with some weekdays likelier than others. */
const WORKING = [1, 1, 1, 1, 1, 0.3, 0.3];
const ONE_DAY = [2, 1, 1, 1, 1, 1, 1];
const bell = (peak: number, spread: number, pace = WORKING) => {
  const raw = Array.from(
    { length: 60 },
    (_, day) => Math.exp(-(((day - peak) / spread) ** 2) / 2) * pace[day % 7]!,
  );
  const total = raw.reduce((sum, chance) => sum + chance, 0);
  return raw.map((chance) => chance / total);
};

describe('columnsFor', () => {
  it('stands out where the named day is, which is the tallest column', () => {
    for (const pace of [WORKING, ONE_DAY]) {
      for (let peak = 3; peak < 34; peak++) {
        const next = forecast(bell(peak, 1 + peak / 6, pace));
        for (const width of [264, 700, 1180]) {
          const { unit, columns } = columnsFor(next, width, false);
          const tallest = Math.max(...columns.map(({ chance }) => chance));
          const likely = columns.filter((column) => column.likely);
          expect(likely, `peak ${peak}, ${unit}`).toHaveLength(1);
          expect(likely[0]!.chance, `peak ${peak}, ${unit}`).toBeCloseTo(tallest, 9);
        }
      }
    }
  });

  it('shows days for the next two weeks and weeks after that, on every screen', () => {
    for (const width of [264, 700, 1180]) {
      expect(columnsFor(forecast(bell(7, 2)), width, false).unit).toBe('day');
      expect(columnsFor(forecast(bell(24, 3)), width, false).unit).toBe('week');
    }
  });
});
