import { describe, expect, it } from 'vitest';
import type { Doing, Gourd } from '../src/lib/seasonal/dan.ts';
import { BROOM } from '../src/lib/seasonal/danBroom.ts';
import { DAYS } from '../src/lib/seasonal/danDays.ts';
import { ARM, COSTUMES, dressedFor, mountAt } from '../src/lib/seasonal/danLooks.ts';
import { GAMES } from '../src/lib/seasonal/danPlays.ts';
import {
  CHANGED_AT,
  hatJumps,
  KINDLE_S,
  LIT_AT,
  spookedPose,
} from '../src/lib/seasonal/danSpooks.ts';
import { EGG_LOOKS } from '../src/lib/seasonal/eggs.ts';
import { createLitter, makeLeaf } from '../src/lib/seasonal/leafLitter.ts';
import { cards, drawn, IN_THE_AIR, onDuty, search, steadyRandom, TICK, title } from './danWorld.ts';

/** The home page on Halloween, with three pumpkins on it, and leaves on the search box. */
function onHalloween(seed: number) {
  const floors = [title({ shelf: 102 }), search(), cards(0), cards(1)];
  const duty = onDuty(seed, floors, { ...DAYS.halloween });
  const pumpkins = [
    { id: 'box', floor: floors[1]!, x: 600, size: 1 },
    { id: 'card', floor: floors[2]!, x: 300, size: 1.1 },
    { id: 'low', floor: floors[3]!, x: 1000, size: 1 },
  ].map((one): Gourd => ({ ...one, lit: false }));
  const lit: { id: string; doing: Doing; since: number; far: number }[] = [];
  const box = floors[1]!;
  const wide = box.right - box.left;
  const leaves = createLitter(0.5, steadyRandom(seed + 40));
  leaves.fit(wide, 8, 60);
  const open = [{ left: box.left, right: box.right }];
  box.bed = { x: box.left, y: box.y, width: wide, leaves, open };
  const random = steadyRandom(seed + 80);
  let [since, ticks] = [0, 0];
  Object.assign(duty.world, {
    ...{ quiet: true, findTarget: null },
    patch: {
      pumpkins,
      light(id: string) {
        const one = pumpkins.find((pumpkin) => pumpkin.id === id)!;
        lit.push({ id, doing: duty.dan.doing, since, far: Math.abs(one.x - duty.dan.x) });
        one.lit = true;
      },
    },
  });
  const run = (seconds: number, each: () => void = () => undefined) => {
    let last: Doing | null = null;
    duty.run(seconds, () => {
      since = duty.dan.doing === last ? since + TICK : 0;
      last = duty.dan.doing;
      if (++ticks % 45 === 0) {
        const leaf = Object.assign(makeLeaf(0.5, random), { x: wide * random(), y: 0 });
        leaves.settle(leaf, -1);
      }
      leaves.step(TICK);
      each();
    });
  };
  return { ...duty, run, pumpkins, lit, since: () => since };
}

describe("Dan's costumes", () => {
  it('are four, each with another hat', () => {
    expect(COSTUMES).toHaveLength(4);
    expect(new Set(COSTUMES.map(({ hat }) => hat)).size).toBe(4);
    COSTUMES.forEach((outfit, i) => {
      // His nightcap can wait.
      for (const night of [false, true]) expect(dressedFor('halloween', night, i)).toBe(outfit);
      expect(outfit.mount).toBe('broom');
    });
  });

  it('are not the same for everyone', () => {
    const first = new Set(
      Array.from({ length: 30 }, (_, i) => onHalloween((i + 1) * 7e7).dan.costume),
    );
    expect([...first].sort()).toEqual([0, 1, 2, 3]);
    // On any other day there is only one thing that he can wear.
    for (let i = 1; i < 10; i++) expect(onDuty(i).dan.costume).toBe(0);
  });

  it('are changed where nobody can see it: in the smoke', () => {
    let changes = 0;
    for (const seed of [1, 2, 3, 4]) {
      const { dan, run, since } = onHalloween(seed);
      let before = dan.costume;
      run(200, () => {
        if (dan.costume === before) return;
        changes++;
        expect(dan.doing).toBe('disguise');
        expect(since()).toBeGreaterThan(CHANGED_AT - 2 * TICK);
        // He may have to put something away first.
        expect(since()).toBeLessThan(CHANGED_AT + 0.6);
        before = dan.costume;
      });
    }
    expect(changes).toBeGreaterThan(5);
  });
});

describe("Dan's broom", () => {
  it('is what he sits on whenever he flies', () => {
    let [rides, astride] = [0, 0];
    for (const seed of [5, 6, 7]) {
      const { dan, run, since } = onHalloween(seed);
      let last: Doing = dan.doing;
      run(200, () => {
        const { pose, doing } = dan;
        expect(doing).not.toBe('fly');
        if (doing === 'ride' && last !== 'ride') rides++;
        if (doing === 'ride' && pose.astride > 0.95) {
          astride += TICK;
          // One hand on the handle at least, and his arms are as long as ever.
          expect(Math.max(pose.gripA, pose.gripB)).toBeGreaterThan(0.5);
        }
        // Not when he has been back on his feet for a while.
        if (doing !== 'ride' && !IN_THE_AIR.includes(doing) && since() > 1) {
          expect(pose.astride, doing).toBeLessThan(0.05);
        }
        last = doing;
      });
    }
    expect(rides).toBeGreaterThan(8);
    expect(astride / rides).toBeGreaterThan(1);
  });

  it('comes every time he whistles, and soon, also after he has raked and jumped around', () => {
    let whistles = 0;
    const seen = new Set<Doing>();
    for (let seed = 10; seed < 18; seed++) {
      const { dan, run, since } = onHalloween(seed);
      let last: Doing = dan.doing;
      run(240, () => {
        if (dan.doing === 'call' && last !== 'call') whistles++;
        if (dan.doing === 'call') expect(since()).toBeLessThan(4);
        seen.add(dan.doing);
        last = dan.doing;
      });
    }
    expect(whistles).toBeGreaterThan(10);
    for (const doing of ['rake', 'buried', 'strap', 'ride'] as const) expect(seen).toContain(doing);
    // He has no launcher that he could put down.
    expect(seen).not.toContain('putdown');
  });

  it('never jumps on its way to his back, or off it, and stays out of the ground', () => {
    let steps = 0;
    for (const seed of [21, 22, 23]) {
      const { dan, run } = onHalloween(seed);
      let last: { x: number; y: number; lean: number } | null = null;
      run(200, () => {
        const { doing, pose, size, x, y } = dan;
        const at = mountAt(pose, 'broom');
        const low = Math.max(at.y, at.y - Math.cos(at.lean) * BROOM * at.long);
        const now = { x: x + at.x * size, y: y + at.y * size, lean: at.lean };
        const moves = doing === 'strap' || doing === 'unstrap';
        if (moves && last) {
          steps++;
          expect(Math.hypot(now.x - last.x, now.y - last.y)).toBeLessThan(10);
          const turned = Math.abs(now.lean - last.lean) % (2 * Math.PI);
          expect(Math.min(turned, 2 * Math.PI - turned)).toBeLessThan(0.22);
        }
        if (pose.apart < 1 && !IN_THE_AIR.includes(doing)) expect(low, doing).toBeLessThan(1.5);
        last = moves ? now : null;
      });
    }
    expect(steps).toBeGreaterThan(300);
  });
});

describe('Dan and the pumpkins', () => {
  it('lights all of them, one after the other, and right next to them', () => {
    const { dan, run, pumpkins, lit } = onHalloween(31);
    run(400, () => {
      if (dan.doing !== 'kindle') return;
      expect(Math.abs(dan.pose.turn)).toBeGreaterThan(0.6);
    });
    expect(pumpkins.every((one) => one.lit)).toBe(true);
    expect(lit.map(({ id }) => id).sort()).toEqual(['box', 'card', 'low']);
    for (const { doing, since, far } of lit) {
      expect(doing).toBe('kindle');
      expect(Math.abs(since - LIT_AT)).toBeLessThan(3 * TICK);
      expect(far).toBeLessThan(45);
    }
    expect(LIT_AT).toBeLessThan(KINDLE_S);
  });

  it('is glad when someone else is faster', () => {
    let beaten = 0;
    for (const seed of [31, 32, 33, 34, 35]) {
      const { dan, run, pumpkins, lit, since } = onHalloween(seed);
      run(120, () => {
        if (dan.doing !== 'kindle' || since() < 0.5 || beaten > seed - 31) return;
        beaten++;
        for (const one of pumpkins) one.lit = true;
      });
      expect(lit).toHaveLength(0);
      expect(dan.doing).not.toBe('kindle');
    }
    expect(beaten).toBeGreaterThan(2);
  });

  it('goes on with something else when a pumpkin is gone all of a sudden', () => {
    const { dan, run, world, since } = onHalloween(31);
    let gone = false;
    run(200, () => {
      if (dan.doing !== 'kindle' || gone || since() < 0.8) return;
      gone = true;
      world.patch = null;
    });
    expect(gone).toBe(true);
    expect(dan.doing).not.toBe('kindle');
  });
});

describe('What Dan plays on Halloween', () => {
  const SPOOKY = ['haunt', 'treat', 'spider', 'disguise'] as const;

  it('keeps his hands where his arms can be', () => {
    for (const play of SPOOKY) {
      const { seconds, hands } = GAMES[play];
      const lasts = seconds[1];
      for (let time = 0; time < lasts; time += TICK) {
        for (const spot of hands(time, lasts - time, { winter: false, egg: EGG_LOOKS[0]! })) {
          if (!spot) continue;
          const far = Math.hypot(Math.abs(spot.x) - 6, spot.y + 51);
          expect(far, `${play} at ${time.toFixed(2)}`).toBeLessThan(ARM + 4);
        }
      }
    }
  });

  it('starts and ends on his feet', () => {
    for (const play of SPOOKY) {
      const lasts = GAMES[play].seconds[0];
      for (const time of [0, lasts]) {
        const { hop, bent } = spookedPose(play, time);
        expect(hop).toBeCloseTo(0, 1);
        expect(bent).toBeCloseTo(0, 1);
      }
      for (const at of hatJumps(play).at) expect(at).toBeLessThan(lasts);
    }
  });

  it('is all drawn in place, in each of his costumes', () => {
    for (const seed of [41, 42]) {
      const { dan, run } = onHalloween(seed);
      const seen = new Set<Doing>();
      let ticks = 0;
      run(160, () => {
        if (!(SPOOKY as readonly Doing[]).includes(dan.doing) || ++ticks % 9 !== 0) return;
        seen.add(dan.doing);
        for (const { points } of drawn(dan, COSTUMES[dan.costume])) {
          expect(points.flat().every(Number.isFinite), dan.doing).toBe(true);
        }
      });
      expect(seen.size).toBeGreaterThan(1);
    }
  });
});
