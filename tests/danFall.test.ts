import { describe, expect, it } from 'vitest';
import type { Dan, Doing, World } from '../src/lib/seasonal/dan.ts';
import { ARM, dressedFor, SHRUG } from '../src/lib/seasonal/danLooks.ts';
import type { Visit } from '../src/lib/seasonal/danLooks.ts';
import { drawLight } from '../src/lib/seasonal/danNight.ts';
import { higherHand, STROKE_S, strokeAt } from '../src/lib/seasonal/danRake.ts';
import { createLitter, makeLeaf } from '../src/lib/seasonal/leafLitter.ts';
import type { Litter } from '../src/lib/seasonal/leafLitter.ts';
import {
  armsOf,
  cards,
  drawn,
  linesOf,
  onDuty,
  search,
  steadyRandom,
  TICK,
  title,
} from './danWorld.ts';

const [LEFT, TOP, WIDTH] = [238, 190, 522];

/** The home page with leaves on the search box, and more of them coming down there. */
function inTheFall(seed: number, more: Partial<World> = {}) {
  const box = search();
  const duty = onDuty(seed, [title(), box, cards(0), cards(1)]);
  const litter = createLitter(0.5, steadyRandom(seed + 40));
  litter.fit(WIDTH, 8, 60);
  const open = [{ left: LEFT, right: LEFT + WIDTH }];
  box.bed = { x: LEFT, y: TOP, width: WIDTH, leaves: litter, open };
  Object.assign(duty.world, { quiet: true, findTarget: null, ...more });
  const random = steadyRandom(seed + 80);
  let ticks = 0;
  const run = (seconds: number, each: () => void = () => undefined) =>
    duty.run(seconds, () => {
      if (++ticks % 40 === 0) {
        litter.settle(Object.assign(makeLeaf(0.5, random), { x: WIDTH * random(), y: 0 }), -1);
      }
      litter.step(TICK);
      each();
    });
  return { ...duty, litter, run };
}

/** What he does, one after the other. */
const listOf = () => {
  const list: Doing[] = [];
  return { list, note: (doing: Doing) => void (list.at(-1) !== doing && list.push(doing)) };
};

const countOf = ({ lying, air, held, pile, bunch }: Litter) =>
  lying.length +
  air.length +
  held.length +
  (pile?.leaves.length ?? 0) +
  (bunch?.leaves.length ?? 0);

/** The most that each may change in a sixtieth of a second. */
const LIMITS = {
  ...{ turn: 0.15, walking: 0.4, lift: 0.12, crouch: 0.4, tuck: 0.2, lean: 0.1 },
  ...{ look: 0.25, gaze: 0.24, wink: 0.17, tilt: 0.04, puff: 0.16, teeth: 0.16 },
  ...{ gripA: 0.2, gripB: 0.2, sit: 0.09, spread: 0.14, reach: 0.1, wave: 0.08 },
};
function expectNoSnaps(dan: Dan, run: (seconds: number, each: () => void) => void, time: number) {
  const names = Object.keys(LIMITS) as (keyof typeof LIMITS)[];
  let last = { ...dan.pose };
  const most = new Map<string, [number, Doing]>();
  run(time, () => {
    for (const name of names) {
      const by = Math.abs(dan.pose[name] - last[name]);
      if (by > (most.get(name)?.[0] ?? 0)) most.set(name, [by, dan.doing]);
    }
    last = { ...dan.pose };
  });
  for (const name of names) {
    const [by, doing] = most.get(name) ?? [0, 'look'];
    expect(by, `${name}, ${doing}`).toBeLessThan(LIMITS[name]);
  }
}

/** How long his arms get, for everything that he does. */
function longest(dan: Dan, visit: Visit, night: boolean, all: Map<Doing, number>): void {
  if (dan.doing === 'away') return;
  const outfit = dressedFor(visit, night);
  for (const [shoulder, elbow, hand] of armsOf(drawn(dan, outfit), outfit)) {
    const long =
      Math.hypot(elbow![0]! - shoulder![0]!, elbow![1]! - shoulder![1]!) +
      Math.hypot(hand![0]! - elbow![0]!, hand![1]! - elbow![1]!);
    all.set(dan.doing, Math.max(all.get(dan.doing) ?? 0, long));
  }
}

describe('Dan in the fall', () => {
  it('rakes the leaves into a pile, looks at it, and jumps in', () => {
    let [raked, jumped] = [0, 0];
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { dan, litter, run } = inTheFall(seed);
      const { list, note } = listOf();
      let last: Doing = 'away';
      run(150, () => {
        const { doing } = dan;
        note(doing);
        if (doing === 'admire' && last !== doing) {
          raked++;
          // A real one, that he stands next to and faces.
          const pile = litter.pile!;
          expect(pile.leaves.length).toBeGreaterThan(20);
          const far = LEFT + pile.x - dan.x;
          expect(Math.abs(far)).toBeGreaterThan(pile.wide * 0.7);
          expect(Math.sign(far)).toBe(dan.facing);
        }
        if (doing === 'buried' && last !== doing) {
          jumped++;
          expect(litter.air.length).toBeGreaterThan(8);
          expect(Math.abs(LEFT + litter.pile!.x - dan.x)).toBeLessThan(litter.pile!.wide);
        }
        // Until he has jumped out of it.
        if (doing === 'buried') expect(litter.dug).toBe(true);
        else if (litter.dug) expect(doing).toBe('jump');
        last = doing;
      });
      // Always in this order.
      list.forEach((doing, i) => {
        if (doing === 'dash') expect(list[i - 1]).toBe('ready');
        if (doing === 'buried') expect(list.slice(i - 2, i)).toEqual(['dash', 'jump']);
        if (doing === 'shake') expect(list.slice(i - 2, i)).toEqual(['buried', 'jump']);
        if (doing === 'admire' || doing === 'clonk') expect(list.slice(0, i)).toContain('rake');
      });
    }
    expect(raked).toBeGreaterThan(5);
    expect(jumped).toBeGreaterThan(3);
  });

  it('holds the rake the right way around, clear of himself', () => {
    let pulled = Infinity;
    for (let time = 0; time < STROKE_S; time += 1 / 60) {
      const { rake, tips, pulls } = strokeAt(time);
      const [ahead, up] = [Math.sin(rake.angle), Math.cos(rake.angle)];
      // The tines come out of the end of the handle, and are bent back to him, down on the ground.
      const bend = { x: rake.x + ahead * rake.far, y: rake.y - up * rake.far };
      expect(tips).toBeLessThan(bend.x - 1);
      expect(bend.y).toBeLessThan(-3);
      if (pulls) {
        expect(bend.y).toBeGreaterThan(-9);
        // And that way they go.
        expect(tips).toBeLessThanOrEqual(pulled);
        pulled = tips;
      }
      // Both of his hands are in front of him, and he can reach that far.
      const higher = higherHand(rake, 1);
      for (const hand of [rake, higher]) {
        expect(hand.x).toBeGreaterThan(9);
        expect(hand.x).toBeLessThan(42);
        expect(hand.y).toBeGreaterThan(-54);
        expect(hand.y).toBeLessThan(-18);
      }
      expect(higher.y).toBeLessThan(rake.y);
    }
  });

  it('does not make a pile bigger and bigger, or lose any leaves', () => {
    const { dan, litter, run } = inTheFall(2);
    let [most, before] = [0, countOf(litter)];
    run(400, () => {
      most = Math.max(most, countOf(litter));
      // A second layer shows up under the ones that he rakes or picks up. Some blow away.
      const now = countOf(litter);
      if (['walk', 'look', 'admire', 'read'].includes(dan.doing)) {
        expect(now - before).toBeLessThan(2);
      }
      before = now;
    });
    expect(most).toBeLessThan(230);
    expect(countOf(litter)).toBeGreaterThan(20);
  });

  it('puts his launcher down for it, and never has it on his back in there', () => {
    for (const seed of [1, 2, 3]) {
      const { dan, run } = inTheFall(seed);
      run(150, () => {
        if (!['ready', 'dash', 'buried'].includes(dan.doing)) return;
        expect(dan.left).not.toBeNull();
        expect(dan.pose.apart).toBeGreaterThan(0.99);
      });
    }
  });

  it('leaves everything as it is when he has to go in the middle of it', () => {
    for (const doing of ['rake', 'admire', 'clonk', 'dash', 'buried', 'toss'] as const) {
      let found = false;
      for (let seed = 1; seed <= 12 && !found; seed++) {
        const { dan, litter, world, run } = inTheFall(seed);
        for (let i = 0; i < 150 * 60 && dan.doing !== doing; i++) run(TICK);
        if (dan.doing !== doing) continue;
        found = true;
        run(0.7);
        // The page has changed: there is no box with leaves any more.
        world.floors = [title(), cards(0)];
        run(20, () => expect(Number.isFinite(dan.x) && Number.isFinite(dan.y)).toBe(true));
        expect(litter.dug, doing).toBe(false);
        expect(litter.held, doing).toHaveLength(0);
        expect(['rake', 'admire', 'dash', 'buried', 'toss']).not.toContain(dan.doing);
      }
      expect(found, doing).toBe(true);
    }
  });

  it('never snaps from one pose to another', () => {
    for (const seed of [1, 2, 3, 4]) {
      const { dan, run } = inTheFall(seed);
      run(1);
      expectNoSnaps(dan, run, 150);
    }
  });

  it('has arms that are never longer than they are', () => {
    const all = new Map<Doing, number>();
    for (const seed of [1, 2, 3, 4, 5]) {
      const { dan, run } = inTheFall(seed);
      run(120, () => longest(dan, 'fall', false, all));
    }
    const his: Doing[] = ['rake', 'admire', 'clonk', 'ready', 'dash', 'buried', 'shake', 'toss'];
    expect([...all.keys()]).toEqual(expect.arrayContaining(his));
    for (const [doing, long] of all) expect(long, doing).toBeLessThan(ARM + SHRUG + 1);
  });
});

describe('Dan at night', () => {
  /** On an ordinary day. */
  const atNight = (seed: number, more: Partial<World> = {}) => {
    const duty = onDuty(seed);
    Object.assign(duty.world, { quiet: true, findTarget: null, night: true, ...more });
    return duty;
  };

  it('yawns, looks at the moon, and falls asleep sooner', () => {
    /** Whether he does these things, and how long he is asleep. */
    const nights = [false, true].map((night) => {
      const all = new Set<Doing>();
      let asleep = 0;
      for (let seed = 1; seed <= 12; seed++) {
        const { dan, run } = atNight(seed, { night });
        run(200, () => {
          all.add(dan.doing);
          if (dan.doing === 'nap') asleep += TICK;
        });
      }
      return { all, asleep };
    });
    const [day, night] = nights as [(typeof nights)[0], (typeof nights)[0]];
    expect([...night.all]).toEqual(expect.arrayContaining(['yawn', 'stargaze', 'swing', 'nap']));
    expect(day.all).not.toContain('yawn');
    expect(day.all).not.toContain('stargaze');
    expect(day.all).not.toContain('swing');
    expect(night.asleep).toBeGreaterThan(day.asleep * 1.5);
    // But there is more to him than that.
    expect(night.asleep).toBeLessThan(12 * 200 * 0.3);
  });

  it('leaves its light behind when he runs off without it', () => {
    const around = { room: 79, below: 29, ground: 1 };
    for (const x of [-400, -120, -80, 0, 80, 120, 400]) {
      for (const y of [-60, -20, 60, 200]) {
        const lamp = { x, y, swing: 0, tilt: 0, lies: 0 };
        expect(
          () => linesOf((ctx) => drawLight(ctx, lamp, 3, 1, around)),
          `${x}, ${y}`,
        ).not.toThrow();
      }
    }
  });

  it('swings his lantern back and forth, and never lets go of it for that', () => {
    let [times, widest] = [0, 0];
    for (let seed = 1; seed <= 6; seed++) {
      const { dan, run } = atNight(seed);
      let last: Doing = 'away';
      let [left, right] = [Infinity, -Infinity];
      run(200, () => {
        if (dan.doing === 'swing') {
          if (last !== 'swing') times++;
          const light = lightOf(dan);
          expect(light?.reach ?? 0, `${seed}`).toBeGreaterThan(30);
          [left, right] = [Math.min(left, light!.x - dan.x), Math.max(right, light!.x - dan.x)];
        } else if (last === 'swing') {
          widest = Math.max(widest, right - left);
          [left, right] = [Infinity, -Infinity];
        }
        last = dan.doing;
      });
    }
    expect(times).toBeGreaterThan(3);
    expect(widest).toBeGreaterThan(22);
  });

  it('never snaps from one pose to another', () => {
    for (const seed of [11, 12, 13]) {
      const { dan, run } = atNight(seed);
      run(1);
      expectNoSnaps(dan, run, 150);
    }
    const { dan, run } = inTheFall(14, { night: true });
    run(1);
    expectNoSnaps(dan, run, 150);
  });

  it('has arms that are never longer than they are', () => {
    const all = new Map<Doing, number>();
    for (const seed of [11, 12, 13]) {
      const { dan, run } = atNight(seed);
      run(120, () => longest(dan, 'everyday', true, all));
    }
    for (const seed of [14, 15]) {
      const { dan, run } = inTheFall(seed, { night: true });
      run(120, () => longest(dan, 'fall', true, all));
    }
    expect([...all.keys()]).toEqual(expect.arrayContaining(['yawn', 'stargaze', 'walk', 'jump']));
    for (const [doing, long] of all) expect(long, doing).toBeLessThan(ARM + SHRUG + 1);
  });

  /** Where the light of his lantern is on the page, and how far it reaches. */
  function lightOf(dan: Dan): { x: number; y: number; reach: number } | null {
    let light: ReturnType<typeof lightOf> = null;
    let [a, b, c, d, e, f] = [1, 0, 0, 1, 0, 0];
    const kept: number[][] = [];
    const moves: Record<string, (...args: number[]) => unknown> = {
      save: () => kept.push([a, b, c, d, e, f]),
      restore: () =>
        ([a, b, c, d, e, f] = kept.pop() as [number, number, number, number, number, number]),
      translate: (x, y) => ([e, f] = [e + a * x! + c * y!, f + b * x! + d * y!]),
      scale: (x, y) => ([a, b, c, d] = [a * x!, b * x!, c * y!, d * y!]),
      rotate: (by) => {
        const [sin, cos] = [Math.sin(by!), Math.cos(by!)];
        [a, b, c, d] = [a * cos + c * sin, b * cos + d * sin, c * cos - a * sin, d * cos - b * sin];
      },
      createRadialGradient: (x, y, from, _x, _y, reach) => {
        if (x === 0 && y === 0 && from === 2) light = { x: e, y: f, reach: reach! };
        return { addColorStop: () => undefined };
      },
    };
    const canvas = new Proxy(moves, { get: (all, name: string) => all[name] ?? (() => undefined) });
    dan.draw(canvas as unknown as CanvasRenderingContext2D, dressedFor('everyday', true));
    return light;
  }

  it('has his lantern with him from the start, in his hand or next to him', () => {
    const { dan, run } = atNight(21);
    const { list, note } = listOf();
    let time = 0;
    run(8, () => {
      note(dan.doing);
      time += TICK;
      const light = lightOf(dan);
      if (time < 0.4) return;
      expect(light, `${dan.doing} ${time}`).not.toBeNull();
      expect(light!.reach).toBeGreaterThan(30);
      expect(Math.abs(light!.x - dan.x)).toBeLessThan(40);
    });
    expect(list.slice(0, 4)).toEqual(['lounge', 'walk', 'takeup', 'wave']);
  });

  it('never lets it jump, and has it for whatever he does with his feet on the ground', () => {
    const lit = new Map<Doing, [with_: number, all: number]>();
    for (let seed = 1; seed <= 8; seed++) {
      const { dan, world, run } = atNight(seed);
      let last: ReturnType<typeof lightOf> = null;
      let [x, y] = [0, 0];
      let time = 0;
      run(120, () => {
        time += TICK;
        // Now and then he has something to tell.
        if (time % 40 < TICK) {
          const said = { spot: null, seconds: 4, prompt: true, held: false };
          const done = () => (world.errand = null);
          world.errand = { at: { x: dan.x + 90, y: dan.y + 60 }, ...said, done };
        }
        const light = lightOf(dan);
        if (light && last && Math.min(light.reach, last.reach) > 8) {
          // As he walks along, or jumps, it goes with him.
          const his = Math.hypot(dan.x - x, dan.y - y);
          const far = Math.hypot(light.x - last.x, light.y - last.y);
          expect(far, `${seed}, ${dan.doing}`).toBeLessThan(his + 5);
        }
        const count = lit.get(dan.doing) ?? [0, 0];
        lit.set(dan.doing, [count[0] + Number((light?.reach ?? 0) > 20), count[1] + 1]);
        last = light;
        [x, y] = [dan.x, dan.y];
      });
    }
    for (const doing of [
      'walk',
      'look',
      'wave',
      'point',
      'sit',
      'yawn',
      'stargaze',
      'swing',
    ] as const) {
      const [withIt, all] = lit.get(doing) ?? [0, 0];
      expect(withIt / all, doing).toBeGreaterThan(0.9);
    }
  });

  it('goes on as if nothing had happened when the night starts, and when it is over', () => {
    const { dan, world, run } = atNight(21, { night: false });
    run(1);
    let time = 0;
    expectNoSnaps(
      dan,
      (seconds, each) =>
        run(seconds, () => {
          time += TICK;
          world.night = time % 10 > 5;
          each();
        }),
      200,
    );
  });
});
