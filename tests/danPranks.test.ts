import { describe, expect, it } from 'vitest';
import type { Dan, Doing, Floor } from '../src/lib/seasonal/dan.ts';
import { DAYS } from '../src/lib/seasonal/danDays.ts';
import { ARM, OUTFITS } from '../src/lib/seasonal/danLooks.ts';
import {
  drawBang,
  PEEL_LIES_AT,
  PRANKS,
  prankPose,
  SLIP_S,
  slipPose,
  wearsGlasses,
} from '../src/lib/seasonal/danPranks.ts';
import { cards, drawn, linesOf, onDuty, search, TICK, title } from './danWorld.ts';

/** The home page on April Fools' Day, where nobody has touched anything for a while. */
function onAprilFools(seed: number, floors: Floor[] = [title(), search(), cards(0), cards(1)]) {
  const duty = onDuty(seed, floors, { ...DAYS['april-fools'] });
  const turned: unknown[] = [];
  const pies: { x: number; y: number }[] = [];
  Object.assign(duty.world, {
    ...{ quiet: true, findTarget: null },
    turnOver: (letter: unknown) => turned.push(letter),
    splat: (from: { x: number; y: number }) => pies.push(from),
  });
  return { ...duty, turned, pies };
}

const look = (dan: Dan) => drawn(dan, OUTFITS['april-fools']);
/** Whether anything has this color. */
const has = (dan: Dan, color: string) => look(dan).some((line) => line.color === color);
const PEEL = '#ffd23c';

describe('Dan on April Fools’ Day', () => {
  it('flies with his hat: both hands at its brim, no smoke, and the launcher may be elsewhere', () => {
    let [flights, alone, flown] = [0, 0, 0];
    // He seldom leaves his launcher somewhere, so that can take a while.
    for (let seed = 1; seed < 5 || (alone === 0 && seed < 120); seed++) {
      const { dan, run } = onAprilFools(seed);
      let last: Doing = 'away';
      run(150, () => {
        if (dan.doing === 'fly' && last !== 'fly') {
          flights++;
          if (dan.left) alone++;
        }
        last = dan.doing;
        if (dan.doing !== 'fly' || dan.floor) return;
        flown++;
        expect(dan.pose.jet).toBeLessThan(0.05);
        // Not more than he can reach.
        const { holdAX, holdAY, holdBX, holdBY, gripA, gripB } = dan.pose;
        if (Math.min(gripA, gripB) < 0.95) return;
        expect(holdAX).toBeLessThan(holdBX);
        for (const [x, y] of [
          [holdAX, holdAY],
          [holdBX, holdBY],
        ] as const) {
          expect(Math.hypot(x, y + 47)).toBeLessThan(2.2 * ARM);
        }
      });
    }
    expect(flights).toBeGreaterThan(8);
    expect(alone).toBeGreaterThan(0);
    expect(flown).toBeGreaterThan(300);
  });

  it('shoots nothing but a flag, and puts it away again', () => {
    const cloth = '#d3222f';
    let [flags, longest] = [0, 0];
    for (const seed of [1, 2, 3, 4]) {
      const { dan, shots, run } = onAprilFools(seed);
      let [out, last] = [0, false];
      run(90, () => {
        const isOut = dan.doing === 'aim' && linesHave(dan, cloth);
        flags += Number(isOut && !last);
        last = isOut;
        out = isOut ? out + TICK : 0;
        longest = Math.max(longest, out);
        if (dan.doing !== 'aim' && dan.pose.apart > 0.5) expect(linesHave(dan, cloth)).toBe(false);
      });
      expect(shots).toHaveLength(0);
    }
    expect(flags).toBeGreaterThan(3);
    expect(longest).toBeGreaterThan(2.5);
    expect(longest).toBeLessThan(4);
  });

  it('can be read on both sides, whatever the launcher points at', () => {
    for (const angle of [-0.3, -0.6, Math.PI + 0.3, -Math.PI + 0.6]) {
      const turns: number[] = [];
      const ctx = new Proxy({} as Record<string | symbol, unknown>, {
        get: (all, name) =>
          name === 'rotate' ? (by: number) => turns.push(by) : (all[name] ?? (() => undefined)),
        set: (all, name, value) => ((all[name] = value), true),
      });
      drawBang(ctx as never, { text: 'BANG!', out: 1, time: 0 }, angle);
      const turned = turns.reduce((sum, by) => sum + by, 0);
      expect(Math.cos(turned)).toBeGreaterThan(0.7);
    }
  });

  it('eats a banana, throws its peel behind him, and is the one who slips on it', () => {
    let slips = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { dan, run } = onAprilFools(seed);
      let [last, since, lowest, crowned] = ['away' as Doing, 0, 0, false];
      let start = { x: 0, facing: 1 };
      run(120, () => {
        const { doing } = dan;
        since = doing === last ? since + TICK : 0;
        if (doing === 'slip') {
          if (last !== 'slip') {
            expect(last).toBe('banana');
            [lowest, crowned, start] = [0, false, { x: dan.x, facing: dan.facing }];
          }
          // Not for long, whatever happens.
          expect(since).toBeLessThan(STROLL_S + SLIP_S + 0.5);
          lowest = Math.max(lowest, dan.pose.floored);
          crowned ||= dan.pose.floored > 0.95 && has(dan, PEEL);
          if (dan.pose.floored > 0.9) {
            // On the floor, and with room for his legs.
            const { left, right } = dan.floor!;
            expect(dan.x + dan.facing * 20 * dan.size).toBeGreaterThan(left - 12);
            expect(dan.x + dan.facing * 20 * dan.size).toBeLessThan(right + 12);
            // He went back for it.
            expect((dan.x - start.x) * start.facing).toBeLessThan(0);
          }
        } else if (last === 'slip' && ['look', 'walk', 'dance'].includes(doing)) {
          slips++;
          expect(lowest).toBeGreaterThan(0.95);
          expect(crowned).toBe(true);
          expect(dan.pose.floored).toBeLessThan(0.2);
        }
        last = doing;
      });
    }
    expect(slips).toBeGreaterThan(4);
  });

  it('only throws the peel where there is room to slip', () => {
    // Nothing but a small card.
    const small = [{ ...search(), left: 300, right: 380 } as Floor];
    for (const seed of [1, 2, 3]) {
      const { dan, run } = onAprilFools(seed, small);
      run(60, () => expect(['banana', 'slip']).not.toContain(dan.doing));
    }
  });

  it('throws one pie at whoever watches, and none while they do something', () => {
    let thrown = 0;
    for (const seed of [1, 2, 3, 4]) {
      const { dan, pies, run } = onAprilFools(seed);
      let pointed = 0;
      run(100, () => (pointed += Number(dan.doing === 'creampie')));
      expect(pies.length).toBeLessThan(2);
      expect(pointed > 0).toBe(pies.length > 0);
      thrown += pies.length;
    }
    expect(thrown).toBeGreaterThan(1);
    const { dan, world, run } = onAprilFools(1);
    world.pointer = { x: 2000, y: 2000 };
    run(100, () => expect(dan.doing).not.toBe('creampie'));
  });

  it('knocks letters over when he lands on a title, and on nothing else', () => {
    let landings = 0;
    for (const seed of [1, 2, 3, 4]) {
      const { dan, turned, run } = onAprilFools(seed);
      let last: Floor | null = null;
      run(60, () => {
        const before = turned.length;
        if (dan.floor && !last && dan.floor.charm > 1) landings++;
        last = dan.floor;
        expect(turned.length).toBe(before);
      });
      const letters = [...title().row.pieces, ...search().row.pieces].map(({ key }) => key);
      for (const letter of turned) expect(letters).toContain(letter);
    }
    expect(landings).toBeGreaterThan(0);
  });

  it('does none of that on another day', () => {
    const { dan, world, run } = onDuty(3, [title(), search(), cards(0)], { ...DAYS.everyday });
    const turned: unknown[] = [];
    Object.assign(world, { quiet: true, findTarget: null, turnOver: () => turned.push(1) });
    run(90, () => {
      expect(Object.keys(PRANKS)).not.toContain(dan.doing);
      expect(['slip', 'aim']).not.toContain(dan.doing);
    });
    expect(turned).toHaveLength(0);
  });

  it('can always be drawn, from the start of a prank to its end', () => {
    for (const [name, { seconds, hands, face, draw }] of Object.entries(PRANKS)) {
      const now = { winter: false, egg: 0 } as never;
      let before = prankPose(name, 0);
      let spots = hands(0, seconds[1], now);
      for (let time = 0; time <= seconds[1]; time += TICK) {
        const next = hands(time, seconds[1] - time, now);
        for (const [index, spot] of next.entries()) {
          expect(spot, name).not.toBeNull();
          // Nothing jumps from one place to another.
          const [a, b] = [spots[index]!, spot!];
          expect(Math.hypot(a.x - b.x, a.y - b.y), `${name} ${time.toFixed(2)}`).toBeLessThan(6.5);
        }
        spots = next;
        const pose = prankPose(name, time);
        expect(Math.abs(pose.hop - before.hop), name).toBeLessThan(1.6);
        before = pose;
        for (const value of Object.values(face(time, now))) expect(value).toBeTypeOf('number');
        linesOf((ctx) => draw!(ctx, time, next as never, 1, now));
      }
    }
    expect([wearsGlasses(0), wearsGlasses(3), wearsGlasses(7)]).toEqual([false, true, false]);
  });

  it('gets up the way he went down', () => {
    let before = slipPose(-1);
    expect(before.floored).toBe(0);
    for (let step = 0; step <= SLIP_S; step += TICK) {
      const next = slipPose(step);
      expect(next.floored).toBeGreaterThanOrEqual(0);
      expect(next.floored).toBeLessThanOrEqual(1);
      if (step > TICK) expect(Math.abs(next.hop - before.hop)).toBeLessThan(2.2);
      before = next;
    }
    expect(before.floored).toBeCloseTo(0, 1);
    expect(before.hop).toBeCloseTo(0, 5);
  });
});

/** Until he has thrown it, waited, and walked back to it. */
const STROLL_S = PEEL_LIES_AT + 4.5;

/** Whether something of this color is drawn, text too. */
function linesHave(dan: Dan, color: string): boolean {
  let found = false;
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (all, name) =>
      name in all
        ? all[name]
        : name === 'measureText'
          ? () => ({ width: 10 })
          : () => ({ addColorStop: () => undefined }),
    set: (all, name, value) => {
      if (value === color) found = true;
      all[name] = value;
      return true;
    },
  });
  dan.draw(ctx as never, OUTFITS['april-fools']);
  return found;
}
