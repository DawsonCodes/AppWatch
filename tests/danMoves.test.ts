import { describe, expect, it } from 'vitest';
import { createFireworks } from '../src/lib/seasonal/fireworks.ts';
import type { Dan, Doing } from '../src/lib/seasonal/dan.ts';
import { drawHat } from '../src/lib/seasonal/danHats.ts';
import {
  ARM,
  BARREL_WIDTH,
  HAIR,
  HANG,
  HAT_Y,
  INK,
  launcherAt,
  OUTFITS,
  SHRUG,
  SKIN,
  SKIN_SHADE,
} from '../src/lib/seasonal/danLooks.ts';
import { armsOf, drawn, isArm, linesOf, onDuty, SIZE, steadyRandom, TICK } from './danWorld.ts';

describe('How Dan looks and moves', () => {
  it('has the launcher bounce on his back, more when he runs, but not into him', () => {
    const { dan, run } = onDuty(12);
    const [walking, running]: number[][] = [[], []];
    run(400, () => {
      const { swing, sling, walking: pace } = dan.pose;
      expect(swing).toBeGreaterThanOrEqual(0);
      if (sling < 0.99 || dan.doing !== 'walk') return;
      if (pace > 1.25) running!.push(swing);
      else if (pace > 0.5 && pace < 1) walking!.push(swing);
    });
    const average = (list: number[]) => list.reduce((sum, one) => sum + one, 0) / list.length;
    expect(average(walking!)).toBeGreaterThan(0.03);
    expect(average(running!)).toBeGreaterThan(average(walking!) * 1.6);
  });

  it('has his hat hop at every shot, and gets it back when it falls off', () => {
    const { dan, shots, run } = onDuty();
    let [falls, returns, fired, last] = [0, 0, 0, 'on'];
    run(400, () => {
      const { state } = dan.hat;
      if (last === 'on' && state === 'falling') falls++;
      if (last !== 'on' && state === 'on') returns++;
      last = state;
      fired = shots.length;
    });
    expect(fired).toBeGreaterThan(60);
    expect(falls).toBeGreaterThan(4);
    expect(returns).toBeGreaterThanOrEqual(falls - 1);
  });

  it('has the tip of his hat behind him, and swinging all the time', () => {
    const { dan, run } = onDuty(14);
    let [behind, total, most, least] = [0, 0, 0, 1];
    let last = dan.hat.flop;
    run(200, () => {
      const { flop, state } = dan.hat;
      expect(Math.abs(flop - last)).toBeLessThan(0.3);
      last = flop;
      if (state !== 'on') return;
      total++;
      if (flop * dan.facing < 0) behind++;
      most = Math.max(most, Math.abs(flop));
      least = Math.min(least, Math.abs(flop));
    });
    expect(behind / total).toBeGreaterThan(0.9);
    expect(most).toBeGreaterThan(1.05);
    expect(least).toBeLessThan(0.15);
  });

  it('turns the peak of a cap around bit by bit', () => {
    // It is drawn last: its edge, its lower side and a seam. Where it ends on the left, and
    // on the right:
    const peakAt = (flop: number) => {
      const lines = linesOf((ctx) => drawHat(ctx, OUTFITS.everyday, flop)).slice(-3);
      const ends = lines.flatMap(({ points }) => points.map((point) => point.at(-2)!));
      return [Math.min(...ends), Math.max(...ends)] as const;
    };
    expect(peakAt(-1)[1]).toBeCloseTo(18.6);
    expect(peakAt(1)[0]).toBeCloseTo(-18.6);
    for (let flop = -1; flop < 1; flop += 0.02) {
      const [now, next] = [peakAt(flop), peakAt(flop + 0.02)];
      expect(Math.abs(next[0] - now[0])).toBeLessThan(1);
      expect(Math.abs(next[1] - now[1])).toBeLessThan(1);
    }
  });

  it('has his hat pressed down when he lands, and springing back', () => {
    const { dan, run } = onDuty(14);
    let [least, most, still] = [0, 0, 0];
    let last = 0;
    run(200, () => {
      const { bob } = dan.hat;
      expect(Math.abs(bob - last)).toBeLessThan(0.25);
      last = bob;
      [least, most] = [Math.min(least, bob), Math.max(most, bob)];
      still = dan.pose.sit > 0.99 && dan.doing !== 'dance' ? still + TICK : 0;
      if (still > 1) expect(Math.abs(bob)).toBeLessThan(0.05);
    });
    expect(least).toBeLessThan(-0.35);
    expect(most).toBeGreaterThan(0.15);
  });

  /** Whatever he does in his first minute, and a bit more, for as many of him as there are seeds. */
  const inHisFirstMinute = (each: (dan: Dan) => void) => {
    for (let seed = 1; seed <= 10; seed++) {
      const { dan, run } = onDuty(seed);
      run(70, () => each(dan));
    }
  };

  it('waves with an open hand, from an elbow that stays where it is', () => {
    const heights: number[] = [];
    let waves = 0;
    let seen: { elbow: number[]; hand: number[] }[] = [];
    const swept = (spots: number[]) => Math.max(...spots) - Math.min(...spots);
    inHisFirstMinute((dan) => {
      if (dan.doing === 'wave' && dan.pose.wave > 0.97) {
        const lines = drawn(dan);
        const [, elbow, hand] = armsOf(lines)[0]!;
        seen.push({ elbow: elbow!, hand: hand! });
        heights.push(hand![1]!);
        expect(hand![1]).toBeLessThan(elbow![1]! - 8);
        // Beside his face, also on his way in.
        expect(hand![0]).toBeLessThan(-11.4 - 3.3);
        // From the middle of his hand.
        const fingers = lines.filter(({ color, points: [from, to] }) => {
          return (
            color === SKIN && Math.hypot(...(from as [number, number])) < 3 && to!.length === 2
          );
        });
        // And as many on the other one, that hangs there.
        expect(fingers).toHaveLength(10);
        return;
      }
      if (seen.length > 50) {
        waves++;
        const [across, up] = [0, 1].map((at) => swept(seen.map(({ elbow }) => elbow[at]!)));
        expect(across! + up!).toBeLessThan(5);
        const hands = seen.map(({ hand }) => hand[0]!);
        expect(swept(hands)).toBeGreaterThan(10);
        // In and out again, more than once.
        const turns = hands.filter((x, i) => {
          const [before, after] = [hands[i - 1] ?? x, hands[i + 1] ?? x];
          return (x > before && x > after) || (x < before && x < after);
        });
        expect(turns.length).toBeGreaterThan(2);
      }
      seen = [];
    });
    expect(waves).toBeGreaterThan(9);
    // Next to his face, or high up.
    expect(Math.max(...heights)).toBeGreaterThan(-66);
    expect(Math.min(...heights)).toBeLessThan(-72);
  });

  it('has fingers on both hands, whatever he does with them', () => {
    const fewest = new Map<Doing, number>();
    for (const seed of [3, 12, 41, 42]) {
      const { dan, world, run } = onDuty(seed);
      Object.assign(world, { findTarget: null, quiet: true });
      let since = 0;
      let doing: Doing = 'away';
      run(200, () => {
        since = dan.doing === doing ? since + TICK : 0;
        doing = dan.doing;
        // Turned to us, so that none of them is behind him, and with both where they belong.
        if (Math.abs(dan.pose.turn) > 0.3 || since < 0.7) return;
        const fingers = drawn(dan).filter(({ color, points }) => {
          const [from] = points as [number, number][];
          return color === SKIN && points.length < 4 && Math.hypot(...from!) < 3.6;
        });
        fewest.set(doing, Math.min(fewest.get(doing) ?? Infinity, fingers.length));
      });
    }
    for (const doing of [
      ...(['walk', 'look', 'jump', 'hoist', 'wave', 'greet', 'sit'] as const),
      ...(['juggle', 'yoyo', 'jacks', 'magnify'] as const),
    ]) {
      expect(fewest.get(doing), doing).toBeGreaterThanOrEqual(10);
    }
    // With one hand he points at the sky.
    expect(fewest.get('dance')).toBeGreaterThanOrEqual(5);
  });

  it('turns to us before he waves, with the launcher on his back', () => {
    let [waves, last] = [0, 0];
    inHisFirstMinute((dan) => {
      const { wave, turn, sling, apart } = dan.pose;
      if (dan.doing === 'wave' && wave > last) {
        if (last < 0.01) waves++;
        expect(Math.abs(turn)).toBeLessThan(0.65);
        expect(Math.max(sling, apart)).toBeGreaterThan(0.9);
      }
      last = wave;
    });
    expect(waves).toBeGreaterThan(9);
  });

  it('has a face that never stays the same for long', () => {
    const seen = { eyes: new Set(), brows: new Set(), quirk: new Set(), open: new Set() };
    let [winks, blinks] = [0, 0];
    for (const seed of [11, 12, 13, 14]) {
      const { dan, run } = onDuty(seed);
      run(60, () => {
        for (const name of ['eyes', 'brows', 'quirk', 'open'] as const) {
          seen[name].add(Math.round(dan.pose[name] * 4));
        }
        if (dan.pose.wink > 0.9) winks++;
        if (dan.pose.blink > 0.8) blinks++;
      });
    }
    expect([...seen.eyes]).toEqual(expect.arrayContaining([2, 3, 4, 5]));
    expect([...seen.brows]).toEqual(expect.arrayContaining([-1, 0, 2, 4]));
    expect([...seen.quirk]).toEqual(expect.arrayContaining([-3, 0, 3]));
    expect([...seen.open]).toEqual(expect.arrayContaining([0, 1, 2, 3]));
    expect(winks).toBeGreaterThan(0);
    expect(blinks).toBeGreaterThan(20);
  });

  it('has eyes of the same size, clear of his mouth, and eyebrows below his hat', () => {
    /** Along a line that is one curve after the other. */
    const spotsOn = ([start, ...curves]: number[][]) => {
      let from = start!;
      return curves.map((curve) => {
        const stops = [
          from,
          ...Array.from({ length: curve.length / 2 }, (_, i) => curve.slice(2 * i)),
        ];
        from = curve.slice(-2);
        return Array.from({ length: 13 }, (_, step) => {
          let spots = stops;
          const mix = (a: number, b: number) => a + ((b - a) * step) / 12;
          while (spots.length > 1) {
            spots = spots
              .slice(1)
              .map((to, i) => [mix(spots[i]![0]!, to[0]!), mix(spots[i]![1]!, to[1]!)]);
          }
          return spots[0]!;
        });
      });
    };
    let [checked, closest] = [0, Infinity];
    for (const seed of [11, 12, 13]) {
      const { dan, run } = onDuty(seed);
      let step = 0;
      run(120, () => {
        if (step++ % 5 !== 0) return;
        const lines = drawn(dan);
        const eyes = lines
          .filter(({ color, points }) => color === SKIN_SHADE && points[1]?.length === 6)
          .map(({ points }) => spotsOn(points));
        const mouth = lines.find(({ color, points }) => color === INK && points[2]?.length === 4);
        if (!mouth) return;
        checked++;
        expect(eyes).toHaveLength(2);
        const [lip] = spotsOn(mouth.points);
        const sizes = eyes.map(([upper, lower]) => {
          for (const [x, y] of lower!) {
            for (const to of lip!)
              closest = Math.min(closest, Math.hypot(to[0]! - x!, to[1]! - y!));
          }
          return [upper!.at(-1)![0]! - upper![0]![0]!, lower![6]![1]! - upper![6]![1]!];
        });
        expect(sizes[0]![0]).toBeCloseTo(sizes[1]![0]!);
        if (dan.pose.wink === 0) expect(sizes[0]![1]).toBeCloseTo(sizes[1]![1]!);
        const brows = lines.filter(({ color, points }) => color === HAIR && points.length === 2);
        expect(brows).toHaveLength(2);
        for (const { points } of brows) {
          // Half as thick as they are, and as much as a hat goes down from the middle of its brim.
          for (const [, y] of spotsOn(points)[0]!) expect(y! - 0.85).toBeGreaterThan(HAT_Y + 2.6);
        }
      });
    }
    expect(checked).toBeGreaterThan(2000);
    // From the middle of one line to the middle of the other.
    expect(closest).toBeGreaterThan(1.5);
  });

  it('never snaps from one pose to another', () => {
    for (const seed of [11, 12, 13]) {
      const { dan, run } = onDuty(seed);
      run(1);
      // The most that each may change in a sixtieth of a second.
      const most = {
        ...{ turn: 0.15, walking: 0.4, lift: 0.12, shoulder: 0.11, sling: 0.1, recoil: 0.35 },
        ...{ wave: 0.08, reach: 0.1, crouch: 0.4, tuck: 0.2, open: 0.2, wide: 0.14, smile: 0.2 },
        ...{ lean: 0.09, flail: 0.1, look: 0.25, gaze: 0.24, eyes: 0.25, wink: 0.17, fold: 0.1 },
        ...{ brows: 0.27, frown: 0.27, quirk: 0.2, scarf: 0.35, scarfTip: 0.5, tilt: 0.04 },
        ...{ gripA: 0.16, gripB: 0.16, perch: 0.12, apart: 0.1, swing: 0.09, bounce: 2.2 },
        ...{ strapX: 1.6, strapY: 2.6, sit: 0.09, spread: 0.12, hop: 0.9, jet: 0.08 },
      };
      const limits = Object.entries(most) as [keyof typeof most, number][];
      const jumps = new Map<string, number>();
      let [last, hat] = [{ ...dan.pose }, { ...dan.hat }];
      const note = (name: string, change: number) => {
        if (change > (jumps.get(name) ?? 0)) jumps.set(name, change);
      };
      run(200, () => {
        for (const [name] of limits) note(name, Math.abs(dan.pose[name] - last[name]));
        note('hat', Math.hypot(dan.hat.x - hat.x, dan.hat.y - hat.y));
        [last, hat] = [{ ...dan.pose }, { ...dan.hat }];
      });
      for (const [name, limit] of limits) expect(jumps.get(name) ?? 0, name).toBeLessThan(limit);
      // He falls at up to 22 px a step, and the hat comes off his head on top of that.
      expect(jumps.get('hat')).toBeLessThan(31);
    }
  });

  it('has his hands on the edge when he hangs from it', () => {
    let checked = 0;
    for (const seed of [7, 8, 9, 10]) {
      const { dan, world, run } = onDuty(seed);
      let hung = 0;
      run(300, () => {
        // Time to get hold of it.
        hung = dan.doing === 'hang' ? hung + TICK : 0;
        if (hung < 0.3) return;
        checked++;
        const { holdAX, holdAY, holdBX, turn } = dan.pose;
        const hand = dan.y + holdAY * dan.size;
        expect(Math.min(...world.floors.map(({ y }) => Math.abs(y - hand)))).toBeLessThan(13);
        expect(Math.abs(holdAY + HANG)).toBeLessThan(15);
        // His arms don't cross.
        if (Math.abs(turn) < 0.5) expect(holdAX).toBeLessThan(holdBX);
      });
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('has arms that are never longer than they are, and never whip around', () => {
    const longest = new Map<Doing, number>();
    const quickest = new Map<Doing, number>();
    const note = (all: Map<Doing, number>, doing: Doing, value: number) => {
      if (value > (all.get(doing) ?? 0)) all.set(doing, value);
    };
    for (const seed of [21, 22]) {
      const { dan, world, run } = onDuty(seed);
      world.quiet = seed === 22;
      if (world.quiet) world.findTarget = null;
      let before: number[][][] = [];
      let moves: number[] = [];
      run(130, () => {
        if (dan.doing === 'away') return void (before = []);
        const arms = armsOf(drawn(dan));
        const now: number[] = [];
        arms.forEach(([shoulder, elbow, hand], arm) => {
          const long =
            Math.hypot(elbow![0]! - shoulder![0]!, elbow![1]! - shoulder![1]!) +
            Math.hypot(hand![0]! - elbow![0]!, hand![1]! - elbow![1]!);
          note(longest, dan.doing, long);
          [elbow!, hand!].forEach(([x, y], part) => {
            const last = before[arm]?.[part + 1];
            const moved = last ? Math.hypot(x! - last[0]!, y! - last[1]!) : 0;
            now.push(moved);
            // Quick is fine, but not from one moment to the next.
            note(quickest, dan.doing, moved - (moves[arm * 2 + part] ?? moved));
          });
        });
        [before, moves] = [arms, now];
      });
    }
    expect(longest.size).toBeGreaterThan(20);
    for (const [doing, long] of longest) expect(long, doing).toBeLessThan(ARM + SHRUG + 1);
    for (const [doing, jump] of quickest) expect(jump, doing).toBeLessThan(13);
  });

  it('never has his scarf in between his arms', () => {
    const { wool } = OUTFITS.december.scarf!;
    const seen = { front: 0, side: 0, between: 0 };
    for (const seed of [31, 32]) {
      const { dan, world, run } = onDuty(seed);
      world.findTarget = null;
      world.quiet = true;
      run(90, () => {
        if (dan.doing === 'away') return;
        const turned = Math.abs(dan.pose.turn);
        if (turned > 0.35 && turned < 0.75) return;
        // Of its loose end, the last one drawn is what can be seen.
        const lines = drawn(dan);
        const end = lines
          .map(
            ({ color, solid, points }) =>
              solid === 1 && color === wool && points.at(-1)!.length === 4,
          )
          .lastIndexOf(true);
        const arms = lines.flatMap((line, index) => (isArm(line) ? [index] : []));
        const front = turned <= 0.35;
        const clear = front ? end < Math.min(...arms) : end > Math.max(...arms);
        if (arms.length !== 2 || end < 0 || !clear) seen.between++;
        seen[front ? 'front' : 'side']++;
      });
    }
    expect(seen.between).toBe(0);
    expect(Math.min(seen.front, seen.side)).toBeGreaterThan(500);
  });

  it('comes back without anything of how he looked when he left', () => {
    let returns = 0;
    for (const seed of [51, 52, 53, 54]) {
      const { dan, world, run } = onDuty(seed);
      run(12);
      for (let i = 0; i < 12; i++) {
        // Down the page all of a sudden, and up again.
        const top = i % 2 === 0 ? 2600 : 0;
        world.view = { top, bottom: top + 900 };
        let before: Doing = dan.doing;
        run(5 + i, () => {
          if (before === 'away' && dan.doing !== 'away') {
            returns++;
            const { sit, fold, flail, spread, gripA, gripB, reach, wave, lean, flip } = dan.pose;
            for (const left of [sit, fold, flail, spread, gripA, gripB, reach, wave, lean, flip]) {
              expect(Math.abs(left)).toBeLessThan(0.1);
            }
          }
          before = dan.doing;
        });
      }
    }
    expect(returns).toBeGreaterThan(8);
  });

  it('keeps his elbows on their own sides and out of his face when he is turned to us', () => {
    const seen = new Set<string>();
    for (const [seed, cold] of [
      [41, false],
      [42, false],
      [43, true],
      [44, true],
    ] as const) {
      const { dan, world, run } = onDuty(seed);
      Object.assign(world, { findTarget: null, quiet: true, cold });
      run(300, () => {
        const { turn, gripA, gripB } = dan.pose;
        if (!['jacks', 'drink', 'juggle', 'sit', 'photo', 'read'].includes(dan.doing)) return;
        // In winter he has both hands around a mug, and a cup with a straw takes only one.
        const free = dan.doing === 'drink' && !cold;
        if (Math.abs(turn) > 0.3 || gripB < 0.98 || (!free && gripA < 0.98)) return;
        seen.add(free ? 'straw' : dan.doing);
        const [far, near] = armsOf(drawn(dan)).map(([, elbow]) => elbow!) as [number[], number[]];
        expect(far[0]).toBeLessThan(0);
        expect(near[0]).toBeGreaterThan(0);
        if (dan.doing === 'jacks' || dan.doing === 'photo') return;
        // They hang down next to him, instead of sticking out.
        for (const elbow of [far, near]) {
          expect(Math.abs(elbow[0]!)).toBeLessThan(17);
          expect(elbow[1]).toBeGreaterThan(-47);
        }
      });
    }
    expect(seen.size).toBe(7);
  });

  it('fires from his launcher, the way he faces', () => {
    const { shots, run } = onDuty();
    run(120);
    expect(shots.length).toBeGreaterThan(12);
    for (const { from, to, seconds, x, facing } of shots) {
      expect((from.x - x) * facing).toBeGreaterThan(0);
      expect((to.x - x) * facing).toBeGreaterThanOrEqual(0);
      expect(Math.abs(from.x - x)).toBeLessThan(70);
      expect(seconds).toBeGreaterThan(0.7);
      expect(seconds).toBeLessThan(2.4);
    }
  });

  it('carries the launcher clear of his body, face and hat at any angle', () => {
    // Circles around him, as drawn: his body, his head and the brim of his hat.
    const body = [
      { x: 0, y: -33, r: 7.5 },
      { x: 0, y: -45, r: 7.5 },
      { x: 0, y: -65.8, r: 11.4 },
      { x: 0, y: -68.2, r: 11.4 },
      { x: 11.8, y: -74.5, r: 1.4 },
    ];
    const check = (lift: number, kick: number, sling: number, parts = body) => {
      const { back, front } = launcherAt(lift, kick, sling, sling);
      for (let along = 0; along <= 1; along += 0.05) {
        const x = back.x + (front.x - back.x) * along;
        const y = back.y + (front.y - back.y) * along;
        for (const part of parts) {
          expect(Math.hypot(x - part.x, y - part.y)).toBeGreaterThan(part.r + BARREL_WIDTH / 2 - 2);
        }
      }
    };
    for (let lift = 0; lift <= Math.PI / 2; lift += 0.02) {
      for (const kick of [0, 0.5, 1]) check(lift, kick, 0);
    }
    // And on his back.
    check(0.55, 0, 1);
  });

  it('sends each rocket off exactly where the launcher points', () => {
    const { shots, run } = onDuty();
    run(400);
    for (const { from, to, seconds, x, facing } of shots) {
      const sky = createFireworks(steadyRandom(3));
      sky.resize(1280, 800);
      sky.shoot(from, to, seconds);
      const { vx, vy } = sky.rockets[0]!;
      const { front } = launcherAt(Math.atan2(-vy, vx * facing), 0, 1);
      expect(from.x).toBeCloseTo(x + facing * front.x * SIZE, 1);
    }
  });

  it('shoots while the other fireworks go on', () => {
    const fireworks = createFireworks(steadyRandom(5));
    fireworks.resize(1280, 800);
    fireworks.shoot({ x: 300, y: 700 }, { x: 980, y: 200 }, 1.5);
    let launched = 0;
    for (let i = 0; i < 60 * 12; i++) {
      const before = fireworks.rockets.length;
      fireworks.step(TICK);
      if (fireworks.rockets.length > before) launched++;
    }
    expect(launched).toBeGreaterThan(3);
  });
});
