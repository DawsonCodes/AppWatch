import { describe, expect, it } from 'vitest';
import { createLitter, flutter, makeLeaf, moundAt, sweep } from '../src/lib/seasonal/leafLitter.ts';
import type { Leaf, Litter } from '../src/lib/seasonal/leafLitter.ts';
import { TINTS, tintFor } from '../src/lib/seasonal/leafShapes.ts';
import { steadyRandom, TICK } from './danWorld.ts';

const WIDTH = 520;

function litterOf(seed = 3, width = WIDTH, room = 60): Litter {
  const litter = createLitter(0.5, steadyRandom(seed));
  litter.fit(width, 8, room);
  return litter;
}

const run = (litter: Litter, seconds: number, each: () => void = () => undefined) => {
  for (let i = 0; i < Math.round(seconds / TICK); i++) {
    litter.step(TICK);
    each();
  }
};

/** All of them, wherever they are. */
const allOf = ({ lying, air, held, pile, bunch }: Litter): Leaf[] => [
  ...[...lying, ...air, ...held],
  ...[...(pile?.leaves ?? []), ...(bunch?.leaves ?? [])],
];

/** Rake from one side to `to`, and put it on the pile there. */
function rakeUp(litter: Litter, from: number, to: number): void {
  const way = Math.sign(to - from);
  for (let x = from; (to - x) * way > 0 && !litter.reaches(to); x += way * 2) {
    litter.rake(x, way);
    litter.step(TICK);
  }
  litter.heapUp(to);
}

describe('A falling leaf', () => {
  it('swings from side to side on its way down, and never falls like a stone', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const leaf = makeLeaf(0.5, steadyRandom(seed));
      let [left, right, turns, last] = [0, 0, 0, 0];
      for (let time = 0; time < 12; time += TICK) {
        flutter(leaf, TICK);
        if (Math.sign(leaf.vx) !== last) turns++;
        last = Math.sign(leaf.vx);
        [left, right] = [Math.min(left, leaf.x), Math.max(right, leaf.x)];
        expect(leaf.vy).toBeLessThan(110);
      }
      expect(turns).toBeGreaterThan(4);
      expect(right - left).toBeGreaterThan(14);
      expect(right - left).toBeLessThan(120);
      // It takes that long for the height of a window or so.
      expect(leaf.y).toBeGreaterThan(300);
      expect(leaf.y).toBeLessThan(800);
    }
  });

  it('is green early in the fall, and red or brown late', () => {
    const shares = (late: number) => {
      const random = steadyRandom(7);
      const counts = TINTS.map(() => 0);
      for (let i = 0; i < 3000; i++) counts[tintFor(late, random)]! += 1 / 3000;
      return counts;
    };
    const [early, late] = [shares(0), shares(1)];
    expect(early[0]).toBeGreaterThan(0.2);
    expect(late[0]).toBeLessThan(0.03);
    expect(late[4]! + late[5]!).toBeGreaterThan(0.3);
    expect(early[4]! + early[5]!).toBeLessThan(0.1);
  });
});

describe('Leaves on a box', () => {
  it('are there from the start, but not on a narrow one or over its round corners', () => {
    const { lying } = litterOf();
    expect(lying.length).toBeGreaterThan(25);
    expect(lying.length).toBeLessThan(45);
    for (const { x, y } of lying) {
      expect(x).toBeGreaterThanOrEqual(6);
      expect(x).toBeLessThanOrEqual(WIDTH - 6);
      expect(y).toBeLessThan(0);
    }
    expect(litterOf(3, 60).lying).toHaveLength(0);
  });

  it('come down on it, unless it is full', () => {
    const litter = litterOf();
    const random = steadyRandom(9);
    const drop = (x: number, fromY = -1) =>
      litter.settle(Object.assign(makeLeaf(0.5, random), { x, y: 1 }), fromY);
    const before = litter.lying.length;
    expect(drop(200)).toBe(true);
    expect(litter.lying).toHaveLength(before + 1);
    // Next to it, on a corner, and already below its edge:
    expect(drop(-20)).toBe(false);
    expect(drop(2)).toBe(false);
    expect(drop(200, 3)).toBe(false);
    for (let i = 0; i < 200; i++) drop(20 + ((i * 37) % 480));
    expect(litter.lying.length).toBeLessThan(60);
    expect(drop(200)).toBe(false);
    // They lie flat after a moment, on the box and not in it.
    run(litter, 2);
    for (const { y, tilt } of litter.lying) {
      expect(y).toBeLessThan(0);
      expect(y).toBeGreaterThan(-6);
      expect(Math.abs(tilt)).toBeLessThan(0.3);
    }
  });

  it('are blown away by strong wind only, and by a quick pointer that is on them', () => {
    const [calm, windy] = [litterOf(), litterOf()];
    const count = calm.lying.length;
    for (let i = 0; i < 60 * 30; i++) {
      calm.step(TICK, () => [40, 0]);
      windy.step(TICK, () => [220, 0]);
    }
    expect(calm.lying).toHaveLength(count);
    expect(windy.lying.length).toBeLessThan(count * 0.8);

    const swept = litterOf();
    sweep(swept, 260, -200, 30, 0, 0.016);
    sweep(swept, 260, -4, 1, 0, 0.016);
    expect(swept.air).toHaveLength(0);
    for (let x = 100; x < 400; x += 20) sweep(swept, x, -4, 20, 0, 0.016);
    expect(swept.air.length).toBeGreaterThan(5);
    // Up, and to where the pointer goes.
    const { air } = swept;
    expect(air.every(({ vy }) => vy < 0)).toBe(true);
    expect(air.filter(({ vx }) => vx > 0).length).toBeGreaterThan(air.length * 0.8);
  });

  it('stay in their places when the box gets another width, and are gone when it is cleared', () => {
    const litter = litterOf();
    const parts = litter.lying.map(({ x }) => x / WIDTH);
    litter.fit(260, 8, 60);
    expect(litter.lying.map(({ x }) => x / 260)).toEqual(parts.map((part) => expect.closeTo(part)));
    rakeUp(litter, 20, 130);
    litter.grab(130, 20, 5);
    litter.clear();
    expect(allOf(litter)).toHaveLength(0);
    litter.step(TICK);
    expect(allOf(litter)).toHaveLength(0);
  });
});

describe('A pile of leaves', () => {
  it('is raked together from both sides, and what was lying there is in it', () => {
    const litter = litterOf();
    const { length } = litter.lying;
    rakeUp(litter, 20, 260);
    const once = litter.pile!.leaves.length;
    expect(litter.bunch).toBeNull();
    expect(litter.count(20, 200)).toBe(0);
    rakeUp(litter, WIDTH - 20, 260);
    run(litter, 2);
    const pile = litter.pile!;
    expect(pile.leaves.length).toBeGreaterThan(once);
    // There was a second layer under them.
    expect(pile.leaves.length).toBeGreaterThan(length * 1.2);
    expect(pile.x).toBe(260);
    expect(pile.high).toBeGreaterThan(20);
    expect(pile.wide).toBeGreaterThan(pile.high);
    for (const { x, y } of pile.leaves) {
      expect(Math.abs(x - 260)).toBeLessThan(pile.wide);
      expect(y).toBeLessThan(0);
      expect(-y).toBeLessThan(pile.high + 8);
    }
    // More of them are low and in the middle than up there or far out.
    const low = pile.leaves.filter(({ y }) => -y < pile.high / 2);
    expect(low.length).toBeGreaterThan(pile.leaves.length / 2);
  });

  it('is never higher than the free space above the box', () => {
    const litter = litterOf(3, WIDTH, 24);
    rakeUp(litter, 20, 260);
    rakeUp(litter, WIDTH - 20, 260);
    run(litter, 3);
    expect(litter.pile!.high).toBeLessThanOrEqual(19);
  });

  it('flies up when someone lands in it, gets a hollow, and gets most of them back', () => {
    const litter = litterOf();
    rakeUp(litter, 20, 260);
    rakeUp(litter, WIDTH - 20, 260);
    run(litter, 2);
    const count = litter.pile!.leaves.length;
    litter.splash(260, 0.6, 1);
    expect(litter.air.length).toBeGreaterThan(count * 0.35);
    expect(litter.air.every(({ vy }) => vy < 0)).toBe(true);
    expect(litter.pile!.dent).toBeGreaterThan(0.9);
    expect(moundAt(0, 1)).toBeLessThan(moundAt(0, 0) * 0.5);
    expect(moundAt(0.6, 1)).toBeGreaterThan(moundAt(0.6, 0));
    let high = 0;
    const stays = () => {
      litter.dug = true;
      high = Math.min(high, ...litter.air.map(({ y }) => y));
    };
    run(litter, 1.5, stays);
    expect(high).toBeLessThan(-50);
    expect(litter.pile!.dent).toBeGreaterThan(0.6);
    run(litter, 14, stays);
    expect(litter.air.length).toBeLessThan(count * 0.12);
    // Without anyone in there it is round again.
    litter.dug = false;
    run(litter, 3);
    expect(litter.pile!.dent).toBeLessThan(0.02);
  });

  it('is flat again after a while, unless someone takes care of it', () => {
    const [left, tended] = [litterOf(), litterOf()];
    for (const litter of [left, tended]) {
      rakeUp(litter, 20, 260);
      rakeUp(litter, WIDTH - 20, 260);
    }
    run(left, 70);
    expect(left.pile).not.toBeNull();
    run(left, 10);
    expect(left.pile).toBeNull();
    run(tended, 100, () => tended.tend());
    expect(tended.pile).not.toBeNull();
    // They have slid apart, and nobody has to rake up any more than before.
    run(left, 60);
    expect(left.lying.length).toBeLessThan(80);
  });

  it('lets him take an armful of it, and throw that into the air', () => {
    const litter = litterOf();
    litter.hold(260, -10);
    const held = litter.grab(260, 60, 12);
    expect(held).toBeGreaterThan(4);
    expect(held).toBeLessThanOrEqual(12);
    run(litter, 0.6, () => litter.hold(260, -40));
    for (const { x, y } of litter.held) expect(Math.hypot(x - 260, y + 40)).toBeLessThan(16);
    litter.toss(0, -300);
    expect(litter.held).toHaveLength(0);
    expect(litter.air).toHaveLength(held);
    let high = 0;
    run(litter, 0.8, () => (high = Math.min(high, ...litter.air.map(({ y }) => y))));
    expect(high).toBeLessThan(-90);
  });

  it('comes apart by itself when he is gone all of a sudden', () => {
    const litter = litterOf();
    // While he rakes,
    for (let x = 20; x < 120; x += 2) {
      litter.rake(x, 1);
      litter.step(TICK);
    }
    expect(litter.bunch).not.toBeNull();
    run(litter, 5);
    expect(litter.bunch).toBeNull();
    expect(litter.pile!.leaves.length).toBeGreaterThan(5);
    // is in there,
    litter.dug = true;
    litter.splash(litter.pile!.x, 0.2, 1);
    run(litter, 0.2);
    expect(litter.dug).toBe(true);
    run(litter, 0.4);
    expect(litter.dug).toBe(false);
    // or has some of them in his hands.
    expect(litter.grab(400, 60, 8)).toBeGreaterThan(3);
    litter.hold(400, -40);
    run(litter, 0.3);
    expect(litter.held.length).toBeGreaterThan(3);
    run(litter, 0.3);
    expect(litter.held).toHaveLength(0);
  });

  it('never has a leaf jump from one place to another', () => {
    const litter = litterOf();
    const last = new Map<Leaf, [number, number]>();
    let most = 0;
    const watch = () => {
      for (const leaf of allOf(litter)) {
        const [x, y] = last.get(leaf) ?? [leaf.x, leaf.y];
        most = Math.max(most, Math.hypot(leaf.x - x, leaf.y - y));
        last.set(leaf, [leaf.x, leaf.y]);
      }
    };
    watch();
    for (const [from, way] of [
      [20, 1],
      [WIDTH - 20, -1],
    ] as const) {
      for (let x = from; (260 - x) * way > 0 && !litter.reaches(260); x += way * 2) {
        litter.rake(x, way);
        litter.step(TICK);
        watch();
      }
      litter.heapUp(260);
      run(litter, 1, watch);
    }
    litter.splash(260, 0.6, 1);
    run(litter, 3, () => {
      litter.dug = true;
      watch();
    });
    litter.dug = false;
    run(litter, 80, watch);
    expect(litter.pile).toBeNull();
    expect(most).toBeLessThan(11);
  });
});
