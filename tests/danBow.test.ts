import { describe, expect, it } from 'vitest';
import { createFireworks } from '../src/lib/seasonal/fireworks.ts';
import type { Doing, Gear } from '../src/lib/seasonal/dan.ts';
import {
  gripOnArrow,
  quiverEnds,
  restingBow,
  STEEPEST,
  stowing,
} from '../src/lib/seasonal/danBow.ts';
import { ARM, BARREL, OUTFITS, SHRUG } from '../src/lib/seasonal/danLooks.ts';
import { isPlay } from '../src/lib/seasonal/danPlays.ts';
import { FEELS } from '../src/lib/seasonal/ground.ts';
import {
  armsOf,
  cards,
  drawn,
  fingersOf,
  floorOf,
  onDuty,
  search,
  SIZE,
  steadyRandom,
  TICK,
  title,
} from './danWorld.ts';

/** The letter on which his launcher waits. */
const SHELF = 102;
const page = () => [title({ shelf: SHELF }), search(), cards(0), cards(1), cards(2)];
const WITH_BOW: Gear = { bow: true, rides: 'launcher' };
const onValentinesDay = (seed: number) => onDuty(seed, page(), WITH_BOW);
/** The title is at this height. */
const TITLE_Y = 130;

describe('Dan with his bow', () => {
  it('takes an arrow out of his quiver for every shot, nocks it, and pulls it back', () => {
    let [arrows, quivers] = [0, 0];
    for (const seed of [11, 12]) {
      const { dan, shots, run } = onValentinesDay(seed);
      /** What has happened to the arrow in his hand so far. */
      let steps: string[] = [];
      let fired = 0;
      run(90, () => {
        const { arrow, inside, strung, pull, stow } = dan.pose.bow!;
        if (shots.length > fired) {
          fired = shots.length;
          arrows++;
          expect(steps).toEqual(['takes it', 'has it out', 'nocks it', 'has pulled it back']);
          expect(arrow).toBe(0);
          steps = [];
          return;
        }
        if (arrow === 0) return void (steps = []);
        const now = strung
          ? pull < 0.95
            ? 'nocks it'
            : 'has pulled it back'
          : inside
            ? 'takes it'
            : 'has it out';
        if (steps.at(-1) !== now) steps.push(now);
        if (now !== 'takes it') return;
        // His hand is where the arrows stick out behind his shoulder, and the bow is in the other one.
        quivers++;
        const [, opening] = quiverEnds(dan.facing);
        const { holdAX, holdAY, lean } = dan.pose;
        expect(Math.abs(lean)).toBeLessThan(0.5);
        expect((holdAX - opening[0]) ** 2 + (holdAY - opening[1]) ** 2).toBeLessThan(45 ** 2);
        expect(holdAX * dan.facing).toBeLessThan(0);
        expect(stow).toBeLessThan(0.05);
      });
    }
    expect(arrows).toBeGreaterThan(15);
    expect(quivers).toBeGreaterThan(200);
  });

  it('has fingers around the bow, the arrow and the string, and for a kiss', () => {
    const seen = { 'takes it': 0, 'nocks it': 0, 'lets go': 0, kiss: 0 };
    for (const seed of [11, 12, 13]) {
      const { dan, run } = onValentinesDay(seed);
      let since = 0;
      let doing: Doing = 'away';
      run(90, () => {
        since = dan.doing === doing ? since + TICK : 0;
        doing = dan.doing;
        const { arrow, strung, stow, firm } = dan.pose.bow!;
        if (since < 0.7 || (doing !== 'kiss' && (doing !== 'aim' || stow > 0.01))) return;
        const step =
          doing === 'kiss' ? doing : strung ? 'nocks it' : arrow > 0.5 ? 'takes it' : 'lets go';
        seen[step]++;
        // From the middle of each hand, four fingers and a thumb.
        expect(fingersOf(dan, OUTFITS.valentines), step).toBeGreaterThanOrEqual(10);
        if (strung) expect(firm).toBeGreaterThan(0.95);
      });
    }
    for (const times of Object.values(seen)) expect(times).toBeGreaterThan(60);
  });

  it('holds it by its grip, and the string across his fingers', () => {
    const across = (angle: number, other: number) => Math.abs(Math.sin(angle - other));
    for (const turn of [-1, 1]) {
      for (const tilt of [-0.5, 0.2, STEEPEST]) {
        const { bow, grip } = stowing([20 * turn, -45], { stow: 0, tilt }, turn);
        const aims = Math.atan2(bow.ahead[1], bow.ahead[0]);
        expect(grip.firm).toBe(1);
        expect(across(grip.angle, aims)).toBeCloseTo(1);
        // His fingers go around the front of it, from where he is.
        const over = [-Math.sin(grip.angle) * grip.side, Math.cos(grip.angle) * grip.side];
        expect(over[0]! * bow.ahead[0] + over[1]! * bow.ahead[1]).toBeCloseTo(1);
        const pose = { ...restingBow(), firm: 1 };
        expect(across(gripOnArrow(tilt, turn, { ...pose, hooks: 0 }).angle, aims)).toBeCloseTo(0);
        expect(across(gripOnArrow(tilt, turn, { ...pose, hooks: 1 }).angle, aims)).toBeCloseTo(1);
      }
      // On his back it is out of his hand.
      expect(stowing([20 * turn, -45], { stow: 1, tilt: 0 }, turn).grip.firm).toBe(0);
    }
  });

  it('sends each one off from between his hands, exactly where it points', () => {
    const { shots, run } = onValentinesDay(11);
    run(400);
    expect(shots.length).toBeGreaterThan(30);
    for (const { from, to, seconds, size, x, facing, hands } of shots) {
      const sky = createFireworks(steadyRandom(3));
      sky.resize(1280, 800);
      sky.shoot(from, to, seconds, size);
      const { vx, vy } = sky.rockets[0]!;
      const [string, bow] = hands;
      const points = Math.atan2(string.y - bow.y, (bow.x - string.x) * facing);
      expect(Math.atan2(-vy, vx * facing)).toBeCloseTo(points, 1);
      expect(points).toBeGreaterThan(0);
      expect(points).toBeLessThan(STEEPEST + 0.03);
      expect((from.x - x) * facing).toBeGreaterThan(0);
      expect((to.x - x) * facing).toBeGreaterThan(100);
      expect(size).toBeCloseTo(SIZE, 1);
    }
  });

  it('keeps the bow in his hand, but for when he needs both of them', () => {
    let [held, stowed, total] = [0, 0, 0];
    for (const seed of [21, 22, 23]) {
      const { dan, run } = onValentinesDay(seed);
      run(10);
      let [before, since] = [dan.doing, 0];
      run(150, () => {
        since = dan.doing === before ? since + TICK : 0;
        before = dan.doing;
        const { stow } = dan.pose.bow!;
        total++;
        if (stow < 0.02) held++;
        // On his way to a climb it goes on his back already.
        if (since > 0.6 && ['aim', 'ride', 'wave'].includes(dan.doing)) {
          expect(stow).toBeLessThan(0.02);
        }
        if (['climb', 'hang', 'hoist'].includes(dan.doing) && since > 0.1) {
          stowed++;
          expect(stow).toBeGreaterThan(0.9);
        }
        if (
          since > 0.8 &&
          ['juggle', 'drink', 'photo', 'jacks', 'dance', 'read'].includes(dan.doing)
        ) {
          stowed++;
          expect(stow).toBeGreaterThan(0.97);
        }
      });
    }
    expect(held / total).toBeGreaterThan(0.6);
    expect(stowed).toBeGreaterThan(700);
  });

  it('never snaps from one pose to another', () => {
    for (const seed of [11, 12, 13]) {
      const { dan, run } = onValentinesDay(seed);
      run(1);
      // The most that each may change in a sixtieth of a second.
      const body = {
        ...{ turn: 0.15, walking: 0.4, lift: 0.12, crouch: 0.4, tuck: 0.2, lean: 0.09 },
        ...{ flail: 0.1, look: 0.25, gaze: 0.24, wink: 0.17, tilt: 0.04, gripA: 0.16 },
        ...{ gripB: 0.16, sit: 0.09, spread: 0.13, reach: 0.1, wave: 0.08 },
      };
      const own = { stow: 0.08, tilt: 0.1, over: 0.13, back: 0.16, next: 1.01 };
      const [poses, bows] = [Object.entries(body), Object.entries(own)] as [
        [keyof typeof body, number][],
        [keyof typeof own, number][],
      ];
      let last = { ...dan.pose, bow: { ...dan.pose.bow! } };
      const jumps = new Map<string, number>();
      const note = (name: string, change: number) =>
        jumps.set(name, Math.max(jumps.get(name) ?? 0, change));
      run(200, () => {
        for (const [name] of poses) note(name, Math.abs(dan.pose[name] - last[name]));
        for (const [name] of bows)
          note(`bow ${name}`, Math.abs(dan.pose.bow![name] - last.bow[name]));
        last = { ...dan.pose, bow: { ...dan.pose.bow! } };
      });
      for (const [name, limit] of poses) expect(jumps.get(name), name).toBeLessThan(limit);
      for (const [name, limit] of bows) expect(jumps.get(`bow ${name}`), name).toBeLessThan(limit);
    }
  });

  it('has arms that are never longer than they are, and never whip around', () => {
    const outfit = OUTFITS.valentines;
    const longest = new Map<Doing, number>();
    let quickest = 0;
    for (const seed of [31, 32]) {
      const { dan, run } = onValentinesDay(seed);
      let before: number[][][] = [];
      let moves: number[] = [];
      run(110, () => {
        if (dan.doing === 'away') return void (before = []);
        const arms = armsOf(drawn(dan, outfit), outfit);
        expect(arms).toHaveLength(2);
        const now: number[] = [];
        arms.forEach(([shoulder, elbow, hand], arm) => {
          const long =
            Math.hypot(elbow![0]! - shoulder![0]!, elbow![1]! - shoulder![1]!) +
            Math.hypot(hand![0]! - elbow![0]!, hand![1]! - elbow![1]!);
          longest.set(dan.doing, Math.max(longest.get(dan.doing) ?? 0, long));
          [elbow!, hand!].forEach(([x, y], part) => {
            const last = before[arm]?.[part + 1];
            const moved = last ? Math.hypot(x! - last[0]!, y! - last[1]!) : 0;
            now.push(moved);
            quickest = Math.max(quickest, moved - (moves[arm * 2 + part] ?? moved));
          });
        });
        [before, moves] = [arms, now];
      });
    }
    for (const [doing, long] of longest) expect(long, doing).toBeLessThan(ARM + SHRUG + 1);
    expect(quickest).toBeLessThan(17);
  });

  it('whistles for his launcher, rides on it, and sends it back up', () => {
    let [rides, waits] = [0, 0];
    for (const seed of [41, 42, 43]) {
      const { dan, run } = onValentinesDay(seed);
      let [before, since]: [Doing, number] = [dan.doing, 0];
      let last = dan.left;
      run(240, () => {
        // He never has it on him.
        expect(dan.pose.apart).toBe(1);
        const { left, doing } = dan;
        if (doing === 'ride' && before !== 'ride') {
          rides++;
          expect(before).toBe('call');
        }
        since = doing === before ? since + TICK : 0;
        before = doing;
        if (dan.y < 0 || !left) return void (last = left);
        if (last) expect(Math.hypot(left.x - last.x, left.y - last.y)).toBeLessThan(30);
        last = left;
        // From his feet to its lower end is half of it, and how thick it is.
        const far = Math.hypot(left.x - dan.x, left.y - dan.y);
        if (doing === 'ride' && since > 0.9 && since < 1.5) {
          expect(far).toBeLessThan((BARREL / 2 + 8) * dan.size);
        }
        if (doing === 'call' || doing === 'ride') waits = 0;
        else waits += TICK;
        if (waits < 6) return;
        expect(left.x).toBeCloseTo(SHELF);
        // The letter gives way a little when someone comes by.
        expect(Math.abs(left.y - TITLE_Y)).toBeLessThan(15);
      });
    }
    expect(rides).toBeGreaterThan(8);
  });

  it('blows a kiss now and then, and never stays right in front of his launcher', () => {
    let [kisses, closest] = [0, Infinity];
    for (const seed of [71, 72, 73]) {
      const { dan, run } = onValentinesDay(seed);
      let before: Doing = dan.doing;
      run(240, () => {
        const { doing } = dan;
        if (doing === 'kiss' && before !== 'kiss') kisses++;
        before = doing;
        const stays = isPlay(doing) || ['aim', 'wave'].includes(doing);
        if (!stays || Math.abs(dan.y - TITLE_Y) > 10) return;
        closest = Math.min(closest, Math.abs(dan.x - SHELF));
      });
    }
    expect(kisses).toBeGreaterThan(5);
    expect(closest).toBeGreaterThan(20);
    expect(closest).toBeLessThan(100);
  });

  it('shoots on a name that is too short to stand next to his launcher, too', () => {
    const letter = floorOf([[40, 84, 130, 160]], FEELS.letters, 3, { shelf: 62 });
    const { dan, shots, run } = onDuty(81, [letter], WITH_BOW);
    let still = 0;
    run(60, () => (still += Number(dan.doing !== 'walk')));
    expect(shots.length).toBeGreaterThan(3);
    expect(still * TICK).toBeGreaterThan(40);
  });

  it('copes with a page that changes while he shoots, calls or rides', () => {
    const during = new Map<Doing, number>();
    let broken = 0;
    for (let seed = 51; seed < 63; seed++) {
      const { dan, world, run } = onValentinesDay(seed);
      const [chance, all] = [steadyRandom(seed * 7), world.floors];
      for (let i = 0; i < 50; i++) {
        const doing = dan.doing;
        during.set(doing, (during.get(doing) ?? 0) + 1);
        const kind = Math.floor(chance() * 4);
        // Fewer cards, no title for his launcher, further down the page, and like at first.
        world.floors = kind === 0 ? all.slice(0, 3) : kind === 1 ? all.slice(1) : all;
        world.view = kind === 2 ? { top: 500, bottom: 1400 } : { top: 0, bottom: 900 };
        run(0.3 + chance() * 3, () => {
          const { bow, ...pose } = dan.pose;
          if (Object.values({ ...pose, ...bow }).some(Number.isNaN)) broken++;
        });
      }
      [world.floors, world.view] = [all, { top: 0, bottom: 900 }];
      // It may take him a moment, but then everything is where it belongs.
      let home = 0;
      run(40, () => (home += Number(dan.left !== null && Math.abs(dan.left.x - SHELF) < 1)));
      expect(home * TICK).toBeGreaterThan(8);
      expect(dan.doing).not.toBe('away');
    }
    expect(broken).toBe(0);
    for (const doing of ['aim', 'call', 'ride'] as const)
      expect(during.get(doing), doing).toBeGreaterThan(2);
  });

  it('comes back with his bow on his back, and without an arrow in his hand', () => {
    let returns = 0;
    for (const seed of [61, 62]) {
      const { dan, world, run } = onValentinesDay(seed);
      run(12);
      for (let i = 0; i < 10; i++) {
        const top = i % 2 === 0 ? 2600 : 0;
        world.view = { top, bottom: top + 900 };
        let before: Doing = dan.doing;
        run(5 + i * 0.7, () => {
          if (before === 'away' && dan.doing !== 'away') {
            returns++;
            const { stow, arrow, over, back, strung } = dan.pose.bow!;
            const { stow: resting } = restingBow();
            expect(stow).toBeCloseTo(resting);
            expect([arrow, over, back, strung]).toEqual([0, 0, 0, false]);
          }
          before = dan.doing;
        });
      }
    }
    expect(returns).toBeGreaterThan(4);
  });
});
