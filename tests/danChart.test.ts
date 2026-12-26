import { describe, expect, it } from 'vitest';
import type { Floor } from '../src/lib/seasonal/dan.ts';
import { sidesOf } from '../src/lib/seasonal/danStage.ts';
import { FEELS } from '../src/lib/seasonal/ground.ts';
import { cards, floorOf, IN_THE_AIR, onDuty, search, TICK } from './danWorld.ts';
import type { Shape } from './danWorld.ts';

const [LEFT, SLOT, WIDTH, GROUND] = [500, 40, 24, 520];
/** Like the days of a week. */
const WEEK = [78, 90, 84, 89, 57, 16, 11];

const shapesOf = (heights: readonly number[]) =>
  heights.map((height, index): Shape => {
    const left = LEFT + index * SLOT;
    return [left, left + WIDTH, GROUND - height, GROUND, `column ${index}`];
  });
const sidesIn = (heights: readonly number[], index: number) => {
  const boxes = shapesOf(heights).map(([left, right, top, bottom, key]) => ({
    ...{ key, left, right, top, bottom },
  }));
  return sidesOf(boxes, index);
};

/** A chart on the page: what its columns stand on, and then the columns. */
function chart(heights: readonly number[]): Floor[] {
  const ground: Shape = [LEFT - 8, LEFT + heights.length * SLOT, GROUND, GROUND + 1, 'axis'];
  return [
    floorOf([ground], FEELS.solid, 0.8, { chart: 'week', flat: true, walls: [] }),
    ...shapesOf(heights).map((shape, index) =>
      floorOf([shape], FEELS.columns, 0.6, {
        ...{ chart: 'week', loose: true, walls: sidesIn(heights, index) },
        ...{ left: shape[0] + 7, right: shape[1] - 7 },
      }),
    ),
  ];
}

/** Him on an ordinary day, with a chart below the search box. */
function atTheChart(seed: number, heights = WEEK) {
  const others = [search(), cards(1)];
  const { dan, world, run } = onDuty(seed, [...others, ...chart(heights)]);
  Object.assign(world, { findTarget: null, quiet: true });
  const change = (next: readonly number[]) => (world.floors = [...others, ...chart(next)]);
  /** The column that he is on. */
  const column = () => {
    if (IN_THE_AIR.includes(dan.doing)) return null;
    const on = world.floors.find(
      ({ chart, flat, left, right, y }) =>
        chart && !flat && dan.x >= left && dan.x <= right && Math.abs(dan.y - y) < 0.01,
    );
    return on ? { ...on, index: Math.round((on.left - LEFT) / SLOT) } : null;
  };
  return { dan, run, change, column };
}

describe('Dan on a chart', () => {
  it('climbs a column only where the next one isn’t in the way', () => {
    const sides = WEEK.map((_, index) => sidesIn(WEEK, index).map(({ side }) => side));
    // The last two are too low to climb at all.
    expect(sides).toEqual([[-1], [], [], [1], [1], [], []]);
    expect(sidesIn(WEEK, 0)).toEqual([{ x: LEFT, side: -1, bottom: GROUND }]);
    expect(sidesIn([60, 10, 60], 0).map(({ side }) => side)).toEqual([-1, 1]);
  });

  it('climbs up, and then jumps from one column to the next', () => {
    const visited = new Set<number>();
    let [climbs, hops, others] = [0, 0, 0];
    for (const seed of [1, 2, 3, 4]) {
      const { dan, run, column } = atTheChart(seed);
      let [before, last]: [string, number | null] = ['', null];
      run(150, () => {
        const { doing } = dan;
        if (doing === 'hoist' && before === 'hang' && dan.y > GROUND - 60) climbs++;
        before = doing;
        const now = column()?.index ?? null;
        if (now !== null && now !== last) {
          visited.add(now);
          if (last !== null && Math.abs(now - last) === 1) hops++;
          else if (last !== null) others++;
        }
        // On the ground, or somewhere else.
        if (now !== null || !IN_THE_AIR.includes(doing)) last = now;
      });
    }
    expect([...visited].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(climbs).toBeGreaterThan(4);
    expect(hops).toBeGreaterThan(60);
    expect(others).toBeLessThan(hops / 20);
  });

  it('stays on his column, and puts nothing down there', () => {
    let on = 0;
    for (const seed of [5, 6, 7]) {
      const { dan, run, column } = atTheChart(seed);
      run(150, () => {
        const here = column();
        if (!here) return;
        on += TICK;
        expect(['run', 'jacks', 'putdown', 'takeup', 'slide']).not.toContain(dan.doing);
        // There his feet would be in the floor.
        if (dan.doing === 'sit') expect(GROUND - here.y).toBeGreaterThan(14);
      });
    }
    expect(on).toBeGreaterThan(60);
  });

  it('gets a start when a column changes under him, and lands on it as it is then', () => {
    const next = [40, 60, 110, 118, 90, 45, 30];
    let [starts, landed] = [0, 0];
    for (let seed = 1; seed <= 24; seed++) {
      const { dan, run, change, column } = atTheChart(seed);
      let waited = 0;
      // One that he won't fall off, which is what he does when it is a lot lower or higher.
      while (!(column() && dan.doing !== 'hoist') && waited++ < 400) run(0.25);
      const from = column();
      if (!from || Math.abs(next[from.index]! - WEEK[from.index]!) > 55) continue;
      let last = { x: dan.x, y: dan.y };
      change(next);
      run(1.2, () => {
        expect(Math.hypot(dan.x - last.x, dan.y - last.y)).toBeLessThan(13);
        last = { x: dan.x, y: dan.y };
      });
      starts++;
      if (column()) landed++;
    }
    expect(starts).toBeGreaterThan(12);
    expect(landed).toBeGreaterThan(starts * 0.6);
  });

  it('lands on what he jumps to as high as it is by then', () => {
    let changed = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const { dan, run, change, column } = atTheChart(seed);
      let [waited, last] = [0, { x: dan.x, y: dan.y }];
      const smooth = () => {
        expect(Math.hypot(dan.x - last.x, dan.y - last.y)).toBeLessThan(14);
        last = { x: dan.x, y: dan.y };
      };
      while (!column() && waited++ < 400) run(0.25, () => (last = { x: dan.x, y: dan.y }));
      const from = column();
      // In the air, on his way to another one.
      while (dan.doing !== 'jump' && waited++ < 2000) run(TICK, smooth);
      run(0.35 + (seed % 5) * 0.06, smooth);
      if (!from || !IN_THE_AIR.includes(dan.doing)) continue;
      const by = seed % 2 ? 24 : -14;
      change(WEEK.map((height) => Math.max(8, height + by)));
      changed++;
      run(1.5, smooth);
    }
    expect(changed).toBeGreaterThan(15);
  });
});
