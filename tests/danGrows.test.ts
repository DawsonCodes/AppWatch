import { describe, expect, it } from 'vitest';
import type { Doing } from '../src/lib/seasonal/dan.ts';
import { BIG, bottom, home, IN_THE_AIR, onDuty, SIZE } from './danWorld.ts';

const onQuietDay = (seed: number, floors = bottom()) => {
  const visit = onDuty(seed, floors);
  visit.world.findTarget = null;
  visit.world.quiet = true;
  return visit;
};

describe('How Dan gets bigger at the bottom of the page, and smaller again', () => {
  it('is bit by bit, whichever way he goes there', () => {
    const ways = new Set<Doing>();
    let [grown, shrunk] = [0, 0];
    for (let seed = 1; seed <= 12; seed++) {
      const { dan, world, run } = onQuietDay(seed);
      let [last, before, settled] = [dan.size, dan.doing, 0];
      let ticks = 0;
      run(150, () => {
        // Now and then the page moves, and he has to jump off or gets left behind.
        if (++ticks % 1500 === 0) world.view = { top: 200 - world.view.top, bottom: 0 };
        world.view.bottom = world.view.top + 800;
        const { size, doing } = dan;
        if (doing !== 'away' && before !== 'away') {
          expect(Math.abs(size / last - 1)).toBeLessThan(0.025);
          if (size !== last) ways.add(before);
          const at = [SIZE, BIG].find((one) => Math.abs(size - one) < 0.001);
          if (at === BIG && settled === SIZE) grown++;
          if (at === SIZE && settled === BIG) shrunk++;
          settled = at ?? settled;
        } else settled = 0;
        [last, before] = [size, doing];
      });
    }
    expect(grown).toBeGreaterThan(20);
    expect(shrunk).toBeGreaterThan(20);
    for (const way of ['jump', 'climb', 'fly'] as const) expect(ways).toContain(way);
  });

  it('is over when he gets there', () => {
    let arrivals = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { dan, world, run } = onQuietDay(seed);
      let before = dan.doing;
      run(150, () => {
        const { doing, y, size } = dan;
        const lands = IN_THE_AIR.includes(before) && !IN_THE_AIR.includes(doing);
        before = doing;
        if (!lands || doing === 'away') return;
        const floor = world.floors.find((one) => Math.abs(one.y - y) < 1)!;
        expect(Math.abs(size / floor.size - 1)).toBeLessThan(0.01);
        arrivals++;
      });
    }
    expect(arrivals).toBeGreaterThan(150);
  });

  it('makes him show off, and only there', () => {
    let [shown, dust] = [0, 0];
    for (let seed = 1; seed <= 10; seed++) {
      const { dan, run } = onQuietDay(seed);
      // How long he has been big for the first time.
      let since: number | null = null;
      let first = false;
      let [last, before] = [SIZE, dan.doing];
      run(150, () => {
        const { size, doing } = dan;
        if (doing === 'flex') expect(size).toBeCloseTo(BIG, 2);
        if (since === null && size === BIG && last < BIG && IN_THE_AIR.includes(before)) since = 0;
        else if (since !== null) since += 1 / 60;
        if (since !== null && since < 0.1 && dan.scattered) dust++;
        if (!first && since !== null && doing === 'flex') {
          expect(since).toBeLessThan(6);
          first = true;
          shown++;
        }
        if (doing !== 'away') last = size;
        before = doing;
      });
    }
    expect(shown).toBeGreaterThan(5);
    expect(dust).toBeGreaterThan(5);
    const { dan, run } = onQuietDay(5, home());
    run(300, () => expect(dan.doing).not.toBe('flex'));
  });

  it('is the same for his launcher when it comes to him', () => {
    let calls = 0;
    for (let seed = 1; seed <= 30 && calls < 4; seed++) {
      const { dan, run } = onQuietDay(seed);
      let last: number | null = null;
      let from = 0;
      run(150, () => {
        const size = dan.left?.size ?? null;
        if (size !== null && last !== null) {
          expect(Math.abs(size / last - 1)).toBeLessThan(0.03);
          if (dan.left!.smokes && Math.abs(size - from) > 0.3) {
            calls++;
            from = size;
          }
        } else if (size !== null) from = size;
        last = size;
      });
    }
    expect(calls).toBeGreaterThan(0);
  });
});
