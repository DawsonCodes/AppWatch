import { describe, expect, it } from 'vitest';
import type { Stretch } from '../src/lib/seasonal/dan.ts';
import { createSnowballs } from '../src/lib/seasonal/snowballs.ts';
import { BITS } from '../src/lib/seasonal/snowman.ts';
import type { Bit } from '../src/lib/seasonal/snowman.ts';
import { createSnowPile } from '../src/lib/seasonal/snowPile.ts';
import { onDuty, search, SIZE, TICK } from './danWorld.ts';

describe('Dan in the snow', () => {
  function inTheSnow(seed: number, open: Stretch[] = [{ left: 238, right: 760 }]) {
    const pile = createSnowPile();
    pile.fit(522, 8);
    for (let x = 0; x < 522; x++) for (let i = 0; i < 12; i++) pile.add(x, 40);
    const balls = createSnowballs(pile);
    const floor = search();
    const { row } = floor;
    const depthAt = (x: number) => pile.depthAt(x - 238);
    floor.yard = { x: 238, y: 190, width: 522, depth: 14, depthAt, balls, open };
    floor.row = {
      ...{ pieces: row.pieces, step: row.step, press: row.press },
      heightAt: (x) => row.heightAt(x) - depthAt(x) * 0.5,
    };
    const guy = onDuty(seed, [floor]);
    const run = (seconds: number, each: () => void = () => undefined) =>
      guy.run(seconds, () => {
        pile.step(TICK);
        balls.step(TICK, { left: -238, right: 1200, floor: 700 });
        each();
      });
    return { ...guy, run, balls, pile };
  }

  it('builds a snowman, gives it a hat, and puts its nose back on', () => {
    const seen = { snowmen: 0, hats: 0, lost: 0, fixed: 0 };
    for (const seed of [1, 2, 3, 4]) {
      const { balls, run } = inTheSnow(seed);
      let [bare, noseless] = [true, false];
      run(200, () => {
        seen.snowmen = Math.max(seen.snowmen, balls.heads.length);
        if (bare && balls.heads.some(({ hat }) => hat)) seen.hats++;
        bare = !balls.heads.some(({ hat }) => hat);
        const missing = balls.heads.some((head) => head.missing);
        if (missing && !noseless) seen.lost++;
        if (!missing && noseless && balls.heads.length > 0) seen.fixed++;
        noseless = missing;
      });
    }
    expect(seen.snowmen).toBe(2);
    expect(seen.hats).toBeGreaterThan(2);
    expect(seen.lost).toBeGreaterThan(2);
    expect(seen.fixed).toBeGreaterThanOrEqual(seen.lost - 4);
  });

  it('puts back whatever comes off a snowman, and the hat on the side it hangs on', () => {
    const [lost, mended] = [new Set<Bit>(), new Set<Bit>()];
    let hats = 0;
    for (const seed of [5, 6, 7, 8, 9, 10]) {
      const { balls, world, dan, run } = inTheSnow(seed);
      world.findTarget = null;
      world.quiet = true;
      const missing = new Map<object, Bit | null>();
      const wearing = new Set<object>();
      run(300, () => {
        for (const head of balls.heads) {
          const before = missing.get(head);
          if (head.missing) lost.add(head.missing);
          else if (before) mended.add(before);
          missing.set(head, head.missing);
          if (head.hat && !wearing.has(head)) {
            hats++;
            wearing.add(head);
            expect(head.hatSide).toBe(-dan.facing);
          }
        }
      });
    }
    expect([...lost].sort()).toEqual([...BITS].sort());
    expect([...mended].sort()).toEqual([...BITS].sort());
    expect(hats).toBeGreaterThan(3);
  });

  it('throws snowballs, also at a snowman once there are two', () => {
    let [thrown, hits, landed, fullest] = [0, 0, 0, 0];
    for (const seed of [1, 2, 3, 4, 5]) {
      const { balls, world, run, shots, dan } = inTheSnow(seed);
      world.findTarget = null;
      world.quiet = true;
      let [flying, snowmen] = [0, 0];
      run(400, () => {
        const now = balls.all.filter((ball) => ball.thrown).length;
        if (now > flying) thrown++;
        if (now < flying) landed++;
        if (now < flying && balls.heads.length < snowmen) hits++;
        [flying, snowmen] = [now, balls.heads.length];
        // It stays on the tips of his fingers until he lets go of it, and never covers his eyes.
        for (const ball of balls.all) {
          if (!ball.kept || dan.doing !== 'throw') continue;
          const { holdBX, holdBY } = dan.pose;
          const hand = { x: dan.x + holdBX * dan.size - 238, y: dan.y + holdBY * dan.size - 190 };
          expect(Math.hypot(ball.x - hand.x, ball.y - hand.y)).toBeLessThan(7);
          expect(Math.abs(holdBX) > 12 || holdBY > -52 || holdBY < -72).toBe(true);
        }
      });
      expect(shots).toEqual([]);
      fullest = Math.max(fullest, balls.all.length);
    }
    expect(thrown).toBeGreaterThan(8);
    expect(landed).toBeGreaterThan(thrown - 3);
    expect(hits).toBeGreaterThan(0);
    // There is always room for more.
    expect(fullest).toBeLessThan(10);
  });

  it('only takes snow from where some lies', () => {
    let [taken, beside] = [0, 0];
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { balls, pile, world, dan, run } = inTheSnow(seed);
      world.findTarget = null;
      world.quiet = true;
      // He can also stand on what is next to the box with the snow on it.
      world.floors[0]!.left = 20;
      const known = new Set<object>();
      run(240, () => {
        // Someone keeps sweeping most of it off.
        for (let x = 120; x < 470; x += 6) pile.take(x, 6, 0.2);
        if (dan.x < 230) beside++;
        for (const ball of balls.all) {
          if (known.has(ball)) continue;
          known.add(ball);
          if (!ball.kept) continue;
          taken++;
          expect(ball.x).toBeGreaterThan(0);
          expect(pile.depthAt(ball.x), `seed ${seed}, at ${ball.x}`).toBeGreaterThan(0.7);
        }
      });
    }
    expect(beside).toBeGreaterThan(100);
    expect(taken).toBeGreaterThan(15);
  });

  it('never builds a snowman where his launcher stands', () => {
    let checked = 0;
    // Until he has done that often enough while it stands around.
    for (let seed = 1; checked <= 200 && seed < 40; seed++) {
      const { dan, balls, world, run } = inTheSnow(seed);
      world.findTarget = null;
      world.quiet = true;
      run(120, () => {
        if (dan.doing !== 'lift' || dan.pose.apart < 0.99) return;
        checked++;
        const at = dan.x + dan.pose.standX * SIZE - 238;
        for (const ball of balls.all) expect(Math.abs(ball.x - at)).toBeGreaterThan(20);
      });
    }
    expect(checked).toBeGreaterThan(200);
  });

  it('never builds a snowman behind something', () => {
    const open = [
      { left: 300, right: 420 },
      { left: 560, right: 700 },
      // Too narrow for one.
      { left: 730, right: 760 },
    ];
    const at = new Set<number>();
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { balls, run } = inTheSnow(seed, open);
      run(90, () => balls.heads.forEach(({ x }) => at.add(Math.round(x + 238))));
    }
    const isIn = ({ left, right }: Stretch) => [...at].filter((x) => x > left && x < right).length;
    expect(isIn(open[0]!)).toBeGreaterThan(0);
    expect(isIn(open[1]!)).toBeGreaterThan(0);
    expect(isIn(open[0]!) + isIn(open[1]!)).toBe(at.size);
  });

  it('builds none when there is something above all of the snow', () => {
    for (const seed of [1, 2, 3]) {
      const { balls, run } = inTheSnow(seed, []);
      run(90, () => expect(balls.heads).toHaveLength(0));
    }
  });

  it('gives up when someone takes his snowball', () => {
    const { dan, balls, run } = inTheSnow(1);
    let waited = 0;
    while (dan.doing !== 'roll' && waited++ < 60 * 200) run(TICK);
    run(0.5);
    const ball = balls.all.find(({ kept }) => kept)!;
    balls.grab(ball, ball.x, ball.y);
    run(0.1);
    expect(dan.doing).toBe('look');
    expect(dan.pose.brows).toBeGreaterThan(0);
    balls.drop();
    run(5);
    expect(balls.all.every(({ kept }) => !kept) || dan.doing === 'roll').toBe(true);
  });

  it('leaves no nose behind when the snowman falls over', () => {
    const { balls, run } = inTheSnow(2);
    let waited = 0;
    while (!balls.loose && waited++ < 60 * 400) run(TICK);
    const { head } = balls.loose!;
    balls.grab(head, head.x, head.y);
    run(2);
    // Another snowman may have lost its own by now.
    expect(balls.loose?.head).not.toBe(head);
    expect(head.missing).toBeNull();
  });
});
