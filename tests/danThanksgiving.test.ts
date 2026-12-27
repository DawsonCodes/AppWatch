import { describe, expect, it } from 'vitest';
import {
  BAG_FLIES_AT,
  bagAt,
  FEED_S,
  feedingHands,
  HANDFULS_AT,
} from '../src/lib/seasonal/cornBag.ts';
import type { Doing } from '../src/lib/seasonal/dan.ts';
import { heldAt, HUG_S, POUNCE_S, pounceAt } from '../src/lib/seasonal/danChase.ts';
import { DAYS } from '../src/lib/seasonal/danDays.ts';
import { FEASTS, feastingPose } from '../src/lib/seasonal/danFeasts.ts';
import { ARM } from '../src/lib/seasonal/danLooks.ts';
import { createTurkey } from '../src/lib/seasonal/turkey.ts';
import type { Turkey, TurkeyDoing } from '../src/lib/seasonal/turkey.ts';
import { cards, drawn, IN_THE_AIR, onDuty, search, steadyRandom, TICK, title } from './danWorld.ts';

/** The home page on Thanksgiving, with the turkey on it. */
function onThanksgiving(seed: number) {
  const floors = [title(), search(), cards(0), cards(1)];
  const duty = onDuty(seed, floors, { ...DAYS.thanksgiving });
  const turkey = createTurkey(steadyRandom(seed + 90));
  Object.assign(duty.world, { quiet: true, findTarget: null, turkey });
  const run = (seconds: number, each: () => void = () => undefined) =>
    duty.run(seconds, () => {
      const { dan, world } = duty;
      const him = dan.doing === 'away' ? null : dan;
      turkey.step(TICK, { floors: world.floors, view: world.view, dan: him });
      each();
    });
  return { ...duty, turkey, run };
}

/** Runs until that is true, and says whether it ever was. */
function until(
  run: (seconds: number, each?: () => void) => void,
  seconds: number,
  is: () => boolean,
) {
  for (let i = 0; i < seconds * 10; i++) {
    if (is()) return true;
    run(0.1);
  }
  return is();
}

describe('Dan and the turkey', () => {
  it('runs after it soon, dives for it, and never gets it like that', () => {
    let [dives, chases, attacks] = [0, 0, 0];
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { dan, turkey, run } = onThanksgiving(seed);
      expect(until(run, 40, () => dan.doing === 'chase')).toBe(true);
      let last: Doing = 'away';
      run(90, () => {
        if (dan.doing !== last) {
          dives += Number(dan.doing === 'pounce');
          chases += Number(dan.doing === 'chase');
          attacks += Number(dan.doing === 'flee');
          if (turkey.doing === 'held') expect(dan.doing).toBe('hug');
        }
        last = dan.doing;
      });
    }
    expect(chases).toBeGreaterThan(12);
    expect(dives).toBeGreaterThan(4);
    expect(attacks).toBeGreaterThan(0);
  });

  it('lies on his belly after that, on the floor and on nothing else', () => {
    let flattest = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { dan, run } = onThanksgiving(seed);
      run(100, () => {
        const { flat, hop } = dan.pose;
        flattest = Math.max(flattest, flat);
        if (flat < 0.9 || hop > 1) return;
        const { left, right } = dan.floor!;
        // All of him has room there.
        expect(dan.x + dan.facing * 40 * dan.size).toBeGreaterThan(left - 12);
        expect(dan.x + dan.facing * 40 * dan.size).toBeLessThan(right + 12);
      });
    }
    expect(flattest).toBeGreaterThan(0.95);
    // He is on his feet again when that is over.
    expect(pounceAt(0).flat).toBe(0);
    expect(pounceAt(POUNCE_S)).toMatchObject({ flat: 0, speed: 0 });
  });

  it('gets it with a bag of corn, puts a ribbon on it, and has a friend from then on', () => {
    let friends = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { dan, turkey, run } = onThanksgiving(seed);
      let [fed, most] = [false, 0];
      const all = new Set<TurkeyDoing>();
      run(240, () => {
        fed ||= dan.doing === 'feed';
        most = Math.max(most, turkey.corn);
        // There is no other way.
        if (turkey.tame) expect(fed).toBe(true);
        if (turkey.tame) all.add(turkey.doing);
      });
      if (!turkey.tame) continue;
      friends++;
      expect(most).toBeGreaterThan(6);
      expect(turkey.pose.ribbon).toBeCloseTo(1);
      expect(all).toContain('follow');
      expect(all).not.toContain('charge');
    }
    expect(friends).toBeGreaterThan(3);
  });

  it('digs into the bag twice, throws all of it then, and holds on to it until that', () => {
    expect(bagAt(BAG_FLIES_AT - 0.01)).not.toBeNull();
    expect(bagAt(BAG_FLIES_AT)).toBeNull();
    expect(FEED_S).toBeGreaterThan(BAG_FLIES_AT);
    for (const at of HANDFULS_AT) {
      const [inside, bag] = [feedingHands(at - 0.42)![1]!, bagAt(at - 0.42)!];
      // His hand is deep in it, and ahead of him when it opens.
      expect(Math.abs(inside.x - bag.x)).toBeLessThan(4);
      expect(inside.y).toBeGreaterThan(bag.y - 5);
      expect(feedingHands(at)![1]!.x).toBeGreaterThan(18);
    }
    for (let time = 0.4; time < BAG_FLIES_AT; time += 0.02) {
      const [far] = feedingHands(time)!;
      const bag = bagAt(time)!;
      expect(Math.hypot(far.x - bag.x, far.y - bag.y)).toBeLessThan(14);
    }
  });

  it('takes it from the floor into his arms, and puts it down again', () => {
    expect(heldAt(0, HUG_S).y).toBeCloseTo(0);
    expect(heldAt(HUG_S / 2, HUG_S).y).toBeLessThan(-25);
    expect(heldAt(HUG_S, HUG_S).y).toBeCloseTo(0);
  });

  it('is fine without a turkey, and when it goes away', () => {
    const { dan, world, run } = onThanksgiving(3);
    run(20);
    until(run, 40, () => dan.doing === 'chase');
    world.turkey = null;
    run(30, () => expect(Number.isFinite(dan.x + dan.y)).toBe(true));
    expect(['chase', 'pounce', 'flee', 'hug', 'feed']).not.toContain(dan.doing);
  });

  it('never tears off his arms, and stands on something', () => {
    for (const seed of [7, 8, 9]) {
      const { dan, run } = onThanksgiving(seed);
      run(100, () => {
        if (dan.doing === 'away') return;
        const { x, y, size, doing, floor } = dan;
        expect(Number.isFinite(x + y + size)).toBe(true);
        if (!IN_THE_AIR.includes(doing) && floor) {
          expect(Math.abs(floor.row.heightAt(x) - y)).toBeLessThan(30);
        }
      });
      expect(drawn(dan).length).toBeGreaterThan(5);
    }
  });
});

describe("Dan's games on Thanksgiving", () => {
  const now = { winter: false, egg: null as never };
  it('keep his hands within reach', () => {
    for (const [name, { seconds, hands, face }] of Object.entries(FEASTS)) {
      for (let time = 0; time < seconds[1]; time += 0.05) {
        const both = hands(time, seconds[1] - time, now);
        both.forEach((hand, i) => {
          if (!hand) return;
          const far = Math.hypot(hand.x - (i ? 1 : -1) * 6, hand.y + 48);
          expect(far, `${name} at ${time.toFixed(2)}`).toBeLessThan(ARM * 1.25);
        });
        for (const part of Object.values(face(time, now))) {
          expect(Number.isFinite(part), name).toBe(true);
        }
      }
    }
  });

  it('start and end with both of his feet on the ground', () => {
    for (const [name, { seconds }] of Object.entries(FEASTS)) {
      for (const time of [0, seconds[1]]) {
        expect(feastingPose(name, time).hop).toBeCloseTo(0);
        expect(feastingPose(name, time).bent).toBeCloseTo(0);
      }
    }
    expect(feastingPose('football', 4.23).hop).toBeGreaterThan(6);
  });
});

describe('The turkey', () => {
  /** Without Dan it has nothing to run away from. */
  const alone = (seed: number) => {
    const floors = [title(), search(), cards(0), cards(1)];
    const turkey: Turkey = createTurkey(steadyRandom(seed));
    const view = { left: 0, top: 0, right: 1280, bottom: 900 };
    const dan = {
      x: 300,
      y: floors[0]!.y,
      size: 1,
      facing: 1,
      doing: 'look' as Doing,
      floor: floors[0]!,
    };
    const run = (seconds: number, each: () => void = () => undefined) => {
      for (let i = 0; i < seconds / TICK; i++) {
        turkey.step(TICK, { floors, view, dan });
        each();
      }
    };
    return { turkey, floors, dan, run };
  };

  it('stays on what is there, and flies from one to another', () => {
    for (const seed of [1, 2, 3]) {
      const { turkey, run } = alone(seed);
      const all = new Set<TurkeyDoing>();
      run(120, () => {
        all.add(turkey.doing);
        expect(Number.isFinite(turkey.x + turkey.y)).toBe(true);
        if (turkey.doing === 'flap' || !turkey.floor) return;
        const { left, right, row } = turkey.floor;
        expect(turkey.x).toBeGreaterThan(left - 3);
        expect(turkey.x).toBeLessThan(right + 3);
        expect(Math.abs(turkey.y - row.heightAt(turkey.x))).toBeLessThan(3);
      });
      for (const doing of ['strut', 'peck', 'show', 'flap'] as const) expect(all).toContain(doing);
      // Nobody is after it.
      for (const doing of ['run', 'charge', 'eat'] as const) expect(all).not.toContain(doing);
    }
  });

  it('eats all of the corn, also what falls out of the bag, and that goes away then', () => {
    const { turkey, floors, dan, run } = alone(4);
    run(6);
    const from = { x: 500, y: floors[1]!.y - 50 };
    turkey.feed(from, 580, floors[1]!);
    turkey.catchBag(from, 570, floors[1]!);
    dan.x = 1200;
    run(1.2);
    expect(turkey.corn).toBeGreaterThan(6);
    const seen = new Set<TurkeyDoing>();
    run(18, () => seen.add(turkey.doing));
    expect(seen).toContain('eat');
    expect(turkey.corn).toBe(0);
    run(6);
    expect(turkey.litters).toBe(false);
    expect(turkey.litterBox).toBeNull();
  });

  it('jumps up when someone presses it, and leaves a few feathers', () => {
    const { turkey, run } = alone(5);
    run(5);
    until(run, 10, () => turkey.doing !== 'flap' && turkey.doing !== 'away');
    expect(turkey.isAt({ x: turkey.x, y: turkey.y - 15 })).toBe(true);
    expect(turkey.isAt({ x: turkey.x + 200, y: turkey.y - 15 })).toBe(false);
    turkey.startle();
    run(0.1);
    expect(turkey.doing).toBe('flap');
    expect(turkey.litters).toBe(true);
    expect(turkey.litterBox!.right).toBeGreaterThan(turkey.litterBox!.left);
  });
});
