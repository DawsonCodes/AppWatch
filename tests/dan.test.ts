import { describe, expect, it } from 'vitest';
import { createFireworks } from '../src/lib/seasonal/fireworks.ts';
import type { Point } from '../src/lib/seasonal/fireworks.ts';
import { createDan } from '../src/lib/seasonal/dan.ts';
import type { Dan, Doing, Errand, Floor, World } from '../src/lib/seasonal/dan.ts';
import { inRows, wallsOf } from '../src/lib/seasonal/danStage.ts';
import type { Box } from '../src/lib/seasonal/danStage.ts';
import { GAMES } from '../src/lib/seasonal/danPlays.ts';
import {
  ARM,
  BARREL_WIDTH,
  HANG,
  launcherAt,
  OUTFITS,
  SHRUG,
} from '../src/lib/seasonal/danLooks.ts';
import { atRest, createRow, FEELS } from '../src/lib/seasonal/ground.ts';
import type { Feel } from '../src/lib/seasonal/ground.ts';
import { createSnowballs } from '../src/lib/seasonal/snowballs.ts';
import { BITS } from '../src/lib/seasonal/snowman.ts';
import type { Bit } from '../src/lib/seasonal/snowman.ts';
import { COLUMN_PX, createSnowPile } from '../src/lib/seasonal/snowPile.ts';

const TICK = 1 / 60;
const SIZE = 0.94;
const VIEW = { top: 0, bottom: 900 };

/** Always the same "random" numbers, so he does the same things. */
function steadyRandom(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** A line that was drawn: where it goes for each step, without how he leans, and how solid it is. */
interface Line {
  color: string;
  solid: number;
  points: number[][];
}

/** The lines that he is drawn with, in their order. */
function drawn(dan: Dan): Line[] {
  const lines: Line[] = [];
  let points: number[][] = [];
  const kept: number[] = [];
  const ctx: Record<string, unknown> = {
    globalAlpha: 1,
    save: () => kept.push(ctx.globalAlpha as number),
    restore: () => (ctx.globalAlpha = kept.pop()),
    beginPath: () => (points = []),
    moveTo: (...at: number[]) => points.push(at),
    lineTo: (...at: number[]) => points.push(at),
    quadraticCurveTo: (...at: number[]) => points.push(at),
    stroke: () =>
      lines.push({ color: ctx.strokeStyle as string, solid: ctx.globalAlpha as number, points }),
  };
  const canvas = new Proxy(ctx, { get: (all, name: string) => all[name] ?? (() => undefined) });
  dan.draw(canvas as unknown as CanvasRenderingContext2D, OUTFITS.december);
  return lines;
}

/** His arms are the only lines in the colour of his shirt with one bend: shoulder, elbow and hand. */
const isArm = ({ color, points }: Line) => color === OUTFITS.december.shirt && points.length === 3;
const armsOf = (lines: Line[]) => lines.filter(isArm).map(({ points }) => points);

type Shape = [left: number, right: number, top: number, bottom: number];

function floorOf(shapes: Shape[], feel: Feel, charm: number, more: Partial<Floor> = {}): Floor {
  const boxes: Box[] = shapes.map(([left, right, top, bottom]) => ({
    ...{ left, right, top, bottom },
    key: `${left} ${top}`,
  }));
  const pieces = boxes.map(({ key, left, right, top }) => ({
    ...{ key, left, right, top },
    give: atRest(),
  }));
  return {
    left: boxes[0]!.left + 11,
    right: boxes.at(-1)!.right - 11,
    y: boxes[0]!.top,
    size: SIZE,
    row: createRow(pieces, feel, SIZE),
    walls: feel === FEELS.letters ? [] : wallsOf(boxes),
    charm,
    ...more,
  };
}

const title = () =>
  floorOf(
    Array.from({ length: 11 }, (_, i): Shape => [40 + i * 18, 57 + i * 18, 130, 160]),
    FEELS.letters,
    3,
  );
const search = (more: Partial<Floor> = {}) =>
  floorOf(
    [
      [30, 222, 190, 230],
      [238, 760, 190, 230],
    ],
    FEELS.tiles,
    2.5,
    { lean: { x: 254, side: -1 }, ...more },
  );
const cards = (row: number) =>
  floorOf(
    [0, 1, 2, 3].map((i): Shape => [30 + i * 334, 350 + i * 334, 340 + row * 234, 560 + row * 234]),
    FEELS.tiles,
    1,
  );
/** The top of the home page. */
const home = () => [title(), search(), cards(0), cards(1), cards(2)];

function onDuty(seed = 11, floors: readonly Floor[] = home()) {
  const random = steadyRandom(seed);
  const shots: { from: Point; to: Point; seconds: number; x: number; facing: number }[] = [];
  const dan = createDan(
    (from, to, seconds) => shots.push({ from, to, seconds, x: dan.x, facing: dan.facing }),
    random,
  );
  const world: World = {
    floors,
    view: { ...VIEW },
    findTarget: () => ({ x: random() * 1400, y: 20 + random() * 200 }),
  };
  /** `each` is called after every step. */
  const run = (seconds: number, each: () => void = () => undefined) => {
    for (let i = 0; i < Math.round(seconds / TICK); i++) {
      dan.step(TICK, world);
      for (const { row } of world.floors) row.step(TICK);
      each();
    }
  };
  return { dan, shots, world, run };
}

const IN_THE_AIR: Doing[] = ['jump', 'climb', 'hang', 'hoist', 'fall', 'fly'];

describe('Dan', () => {
  it('leans on the word at first, with his launcher next to him, and then gets to work', () => {
    const { dan, shots, run } = onDuty();
    run(2);
    expect(dan.doing).toBe('lounge');
    expect(dan.x).toBeCloseTo(254);
    expect(dan.y).toBe(190);
    expect(dan.pose.fold).toBeGreaterThan(0.95);
    expect(dan.pose.apart).toBe(1);
    const done = new Set<Doing>();
    run(14, () => done.add(dan.doing));
    expect([...done]).toEqual(expect.arrayContaining(['takeup', 'wave', 'aim']));
    expect(shots.length).toBeGreaterThan(0);
  });

  it('just watches while the number is up', () => {
    const { dan, shots, world, run } = onDuty();
    const { findTarget } = world;
    world.findTarget = null;
    run(12);
    expect(dan.doing).toBe('lounge');
    expect(dan.pose.gaze).toBeGreaterThan(0.8);
    world.findTarget = findTarget;
    run(14);
    expect(shots.length).toBeGreaterThan(0);
  });

  describe('when there is something to tell', () => {
    const about = (at: Point, spot: Floor | null, more: Partial<Errand> = {}): Errand => ({
      ...{ at, seconds: 5, prompt: false, held: false, done: () => undefined, ...more },
      spot: spot && { floor: spot, left: spot.left, right: spot.right },
    });
    const onDutyFor = (seed: number, make: (floors: readonly Floor[]) => Errand) => {
      const all = onDuty(seed);
      const { world, run } = all;
      world.findTarget = null;
      world.quiet = true;
      run(6);
      let told = 0;
      const errand = make(world.floors);
      errand.done = () => {
        told++;
        world.errand = null;
      };
      world.errand = errand;
      return { ...all, errand, told: () => told };
    };

    it('goes there, points at it, and says it once', () => {
      for (const [seed, row, x] of [
        ...[[1, 2, 420] as const, [2, 3, 90] as const, [3, 2, 1200] as const],
        ...[[4, 1, 60] as const, [5, 3, 760] as const],
      ]) {
        const { dan, run, errand, told } = onDutyFor(seed, (floors) =>
          about({ x, y: floors[row]!.y + 40 }, floors[row]!),
        );
        let said = 0;
        run(40, () => {
          if (dan.telling !== errand) return;
          said += TICK;
          expect(dan.y).toBe(errand.spot!.floor.y);
          expect(Math.abs(dan.x - x)).toBeLessThan(110);
          expect(dan.facing).toBe(Math.sign(x - dan.x));
          if (said < 1) return;
          // His arm goes there, with one finger out.
          expect(dan.pose.finger).toBeGreaterThan(0.9);
          expect(dan.pose.holdAX * dan.facing).toBeGreaterThan(8);
          expect(dan.pose.holdAY).toBeGreaterThan(-48);
        });
        expect(told()).toBe(1);
        expect(said).toBeCloseTo(5, 0);
        expect(dan.telling).toBeNull();
      }
    });

    it('says it from wherever he is when it is out of view', () => {
      const { dan, run, errand, told } = onDutyFor(6, () => about({ x: 700, y: 2600 }, null));
      const floors = new Set<number>();
      run(25, () => dan.telling === errand && floors.add(dan.y));
      expect(told()).toBe(1);
      expect(floors.size).toBe(1);
    });

    it('drops what he plays with when it cannot wait', () => {
      const waited = (prompt: boolean) => {
        const { dan, world, run } = onDuty(8);
        world.findTarget = null;
        world.quiet = true;
        let time = 0;
        while (dan.doing !== 'read' && time++ < 60 * 900) run(TICK);
        world.errand = about({ x: dan.x + 100, y: 400 }, null, { prompt });
        for (time = 0; !dan.telling && time < 60 * 30; time++) run(TICK);
        return time / 60;
      };
      expect(waited(true)).toBeLessThan(1);
      expect(waited(false)).toBeGreaterThan(2);
    });

    it('goes on for as long as someone is about to press it', () => {
      const { dan, run, errand, told } = onDutyFor(9, (floors) =>
        about({ x: 500, y: 380 }, floors[2]!, { held: true }),
      );
      run(40);
      expect(dan.telling).toBe(errand);
      errand.held = false;
      run(1.5);
      expect(told()).toBe(1);
    });

    it('forgets about it when it is gone', () => {
      const { dan, world, run, errand } = onDutyFor(10, (floors) =>
        about({ x: 500, y: 380 }, floors[2]!),
      );
      let waited = 0;
      while (dan.telling !== errand && waited++ < 60 * 40) run(TICK);
      run(1);
      world.errand = null;
      run(0.1);
      expect(dan.telling).toBeNull();
      expect(dan.doing).not.toBe('point');
    });
  });

  it('only warms his hands and catches snow when it is cold', () => {
    const done = new Set<Doing>();
    for (const seed of [51, 52]) {
      const { dan, world, run } = onDuty(seed);
      world.findTarget = null;
      world.quiet = true;
      run(300, () => done.add(dan.doing));
    }
    expect(done).not.toContain('warm');
    expect([...done]).toEqual(expect.arrayContaining(['read', 'magnify']));
  });

  it('never fires on a quiet day, and keeps the launcher on his back or puts it down', () => {
    const done = new Set<Doing>();
    let [away, total] = [0, 0];
    for (const seed of [21, 22, 23]) {
      const { dan, shots, world, run } = onDuty(seed);
      world.findTarget = null;
      world.quiet = true;
      run(10);
      run(290, () => {
        done.add(dan.doing);
        total++;
        if (dan.pose.sling > 0.95 || dan.pose.apart > 0.95) away++;
      });
      expect(shots).toEqual([]);
    }
    expect(done).not.toContain('aim');
    expect([...done]).toEqual(expect.arrayContaining(['climb', 'jump', 'walk', 'dance', 'wave']));
    expect(away / total).toBeGreaterThan(0.85);
  });

  describe('and the hat on the logo', () => {
    function withLogo(seed: number, floors = home()) {
      const guy = onDuty(seed, floors);
      const { world } = guy;
      world.findTarget = null;
      world.quiet = true;
      let puts = 0;
      const put = () => {
        puts++;
        world.crown = null;
      };
      world.crown = { x: 40, y: 20, size: 0.8, angle: -0.35, put };
      return { ...guy, puts: () => puts };
    }

    it('puts it on first thing, and only once', () => {
      for (let seed = 1; seed < 20; seed++) {
        const { dan, world, run, puts } = withLogo(seed);
        let waited = 0;
        while (puts() === 0 && waited++ < 60 * 40) run(TICK);
        expect(waited / 60).toBeLessThan(25);
        // Right below it.
        expect(Math.abs(dan.x - 40)).toBeLessThan(45);
        run(1);
        expect(dan.doing).toBe('dance');
        run(60);
        expect(puts()).toBe(1);
        expect(world.crown).toBeNull();
      }
    });

    it('tosses it from further away, as on an app page', () => {
      const name = floorOf(
        Array.from({ length: 6 }, (_, i): Shape => [122 + i * 18, 139 + i * 18, 170, 200]),
        FEELS.letters,
        3,
      );
      const { run, puts } = withLogo(3, [name, cards(0), cards(1)]);
      run(40);
      expect(puts()).toBe(1);
    });

    it('starts over when the page changes under him', () => {
      const { dan, world, run, puts } = withLogo(5);
      let waited = 0;
      while (dan.doing !== 'crown' && waited++ < 60 * 40) run(TICK);
      world.floors = [cards(2)];
      run(3);
      expect(puts()).toBe(0);
      world.floors = home();
      run(60);
      expect(puts()).toBe(1);
    });

    it('goes on without one when the logo is out of reach', () => {
      const { world, run, puts, dan } = withLogo(7);
      world.view = { top: 300, bottom: 1200 };
      const done = new Set<Doing>();
      run(60, () => done.add(dan.doing));
      expect(puts()).toBe(0);
      expect(done.size).toBeGreaterThan(6);
    });
  });

  it('does everything he can, in another order for everyone', () => {
    const days = [1, 22, 333, 4444].map((seed) => {
      const { dan, run } = onDuty(seed);
      const done: Doing[] = [];
      run(500, () => {
        if (dan.doing !== done.at(-1)) done.push(dan.doing);
      });
      return done;
    });
    // Everyone sees the most of him, and everything happens to someone.
    const most: Doing[] = [
      'aim',
      'fetch',
      'hang',
      'hoist',
      'jump',
      'look',
      'pick',
      'takeup',
      'walk',
    ];
    for (const done of days) {
      expect([...new Set(done)]).toEqual(expect.arrayContaining(most));
      expect(new Set(done).size).toBeGreaterThan(15);
    }
    const all: Doing[] = ['call', 'climb', 'dance', 'fly', 'putdown', 'slide', 'stumble', 'wave'];
    expect([...new Set(days.flat())]).toEqual(expect.arrayContaining(all));
    expect(new Set(days.map((done) => done.slice(0, 30).join())).size).toBe(days.length);
  }, 30_000);

  it('never goes long without firing', () => {
    for (const seed of [5, 66, 777]) {
      const { shots, run } = onDuty(seed);
      let [quiet, fired] = [0, 0];
      run(240, () => {
        quiet = shots.length > fired ? 0 : quiet + TICK;
        fired = shots.length;
        expect(quiet).toBeLessThan(35);
      });
      expect(shots.length).toBeGreaterThan(45);
    }
  });

  it('gets around on foot and by climbing, without a gap', () => {
    const { dan, world, run } = onDuty(3);
    const stoodOn = new Set<number>();
    run(TICK);
    let last = { x: dan.x, y: dan.y };
    run(500, () => {
      expect(Math.abs(dan.x - last.x)).toBeLessThan(8);
      expect(Math.abs(dan.y - last.y)).toBeLessThan(28);
      if (!IN_THE_AIR.includes(dan.doing)) {
        const floor = world.floors.find(({ y }) => y === dan.y)!;
        stoodOn.add(floor.y);
        expect(dan.x).toBeGreaterThanOrEqual(floor.left);
        expect(dan.x).toBeLessThanOrEqual(floor.right);
      }
      last = { x: dan.x, y: dan.y };
    });
    expect(stoodOn.size).toBe(5);
  });

  it('pushes everything he is on down, and it goes back up', () => {
    const { world, run } = onDuty(4);
    const deepest = new Map<Floor, number>();
    run(200, () => {
      for (const floor of world.floors) {
        const offsets = floor.row.pieces.map(({ give }) => give.offset);
        deepest.set(floor, Math.max(deepest.get(floor) ?? 0, ...offsets));
      }
    });
    expect(deepest.get(world.floors[0]!)).toBeGreaterThan(5);
    for (const depth of deepest.values()) {
      expect(depth).toBeGreaterThan(3);
      expect(depth).toBeLessThanOrEqual(9 * SIZE);
    }
    for (const { row } of world.floors) {
      for (let i = 0; i < 300; i++) row.step(TICK);
      for (const { give } of row.pieces) expect(give).toEqual(atRest());
    }
  });

  it('falls when what he stands on goes away, and lands on something else', () => {
    for (let seed = 1; seed < 12; seed++) {
      const { dan, world, run } = onDuty(seed);
      run(25);
      while (IN_THE_AIR.includes(dan.doing)) run(TICK);
      const from = dan.y;
      world.floors = world.floors.filter(({ y }) => Math.abs(y - from) > 15);
      run(TICK);
      if (from < 800) expect(dan.doing).toBe('fall');
      // Or off the page, and back in from the top.
      run(5);
      expect(dan.doing).not.toBe('fall');
      expect(dan.doing).not.toBe('away');
      expect(dan.pose.apart).toBeLessThanOrEqual(1);
    }
  });

  it('copes with someone who keeps changing the page', () => {
    const { dan, world, run } = onDuty(8);
    const all = home();
    for (let i = 0; i < 400; i++) {
      // The words and the search box are always there.
      world.floors = [all[0]!, all[1]!, ...[cards(0), cards(1), cards(2)].slice(0, i % 4)];
      run(0.2);
      for (const value of Object.values(dan.pose)) expect(Number.isFinite(value)).toBe(true);
      expect(dan.x).toBeGreaterThan(0);
      expect(dan.x).toBeLessThan(1400);
    }
    run(3);
    expect(dan.doing).not.toBe('away');
  });

  it('comes along when the page is scrolled', () => {
    const { dan, world, run } = onDuty(6, [...home(), cards(3), cards(4), cards(5), cards(6)]);
    run(10);
    for (const top of [700, 1000, 0, 900, 200]) {
      world.view = { top, bottom: top + 700 };
      run(4);
      while (IN_THE_AIR.includes(dan.doing)) run(TICK);
      expect(dan.y - 60).toBeGreaterThan(top);
      expect(dan.y).toBeLessThan(top + 700);
    }
  });

  it('is never out of view for long', () => {
    const floors = [...home(), cards(3), cards(4), cards(5), cards(6)];
    for (let seed = 1; seed < 9; seed++) {
      const { dan, world, run } = onDuty(seed, floors);
      run(8);
      let [gone, longest] = [0, 0];
      for (let i = 0; i < 25; i++) {
        const top = Math.round(steadyRandom(seed * 100 + i)() * 1100);
        world.view = { top, bottom: top + 700 };
        run(5, () => {
          const seen = dan.doing !== 'away' && dan.y > top + 20 && dan.y - 60 < top + 700;
          gone = seen ? 0 : gone + TICK;
          longest = Math.max(longest, gone);
        });
      }
      expect(longest).toBeLessThan(2.6);
    }
  });

  it('gets out of the way of the mouse', () => {
    const { dan, world, run } = onDuty(2);
    run(20);
    while (dan.doing !== 'look' || dan.hat.state !== 'on') run(TICK);
    const from = dan.x;
    world.pointer = { x: from + 4, y: dan.y - 40 };
    run(2);
    expect(Math.abs(dan.x - from)).toBeGreaterThan(25);
  });

  it('has his launcher in his hands, on his back, or left standing somewhere', () => {
    const [seen, climbed] = [{ down: 0, back: 0, hands: 0 }, new Set<Doing>()];
    for (const seed of [33, 34, 35]) {
      const { dan, run } = onDuty(seed);
      run(1);
      let last = dan.left && { x: dan.left.x, y: dan.left.y };
      run(300, () => {
        const { apart, sling, flash } = dan.pose;
        const { left } = dan;
        if (left) {
          seen.down++;
          climbed.add(dan.doing);
          // It never jumps from one place to another, and is next to him when he puts it down.
          const from = last ?? { x: dan.x + dan.facing * 20, y: dan.y };
          expect(Math.hypot(left.x - from.x, left.y - from.y)).toBeLessThan(16);
        } else if (last) expect(dan.doing).toBe('takeup');
        else if (sling > 0.95) seen.back++;
        else if (sling < 0.02) seen.hands++;
        if (flash === 1) expect(apart + sling).toBeLessThan(0.02);
        last = left && { x: left.x, y: left.y };
      });
    }
    for (const count of Object.values(seen)) expect(count).toBeGreaterThan(300);
    // He climbs without it, and whistles for it when he needs it.
    expect([...climbed]).toEqual(expect.arrayContaining(['climb', 'hoist', 'call']));
  });

  it('has his launcher come to him when what it stands on goes away', () => {
    const { dan, world, run } = onDuty(4);
    run(2);
    expect(dan.left).not.toBeNull();
    world.floors = [cards(0), cards(1)];
    let away = 0;
    run(8, () => {
      const { left } = dan;
      if (!left || dan.doing === 'fall') return;
      away = left.y < world.floors[0]!.y - 40 ? away + 1 : away;
    });
    expect(away).toBeGreaterThan(10);
    const { left } = dan;
    // What it stands on may give way a bit.
    if (left) expect(world.floors.some(({ y }) => Math.abs(y - left.y) < 10)).toBe(true);
  });

  it('flies up when there is no other way', () => {
    for (let seed = 1; seed < 12; seed++) {
      // A short page: the footer is far below the only row of cards.
      const { dan, world, run } = onDuty(seed, [cards(0)]);
      const footer = floorOf([[30, 150, 990, 1010]], FEELS.letters, 3, { size: 1.3 });
      const ground = floorOf([[300, 1300, 1004, 1010]], FEELS.solid, 1, { size: 1.3, flat: true });
      world.floors = [footer, ground];
      world.view.bottom = 1010;
      world.findTarget = null;
      world.quiet = true;
      run(12);
      expect(dan.y).toBeGreaterThan(900);
      world.floors = [cards(0), footer, ground];
      const done = new Set<Doing>();
      let waited = 0;
      while (dan.y !== 340 && waited++ < 60 * 60) run(TICK, () => done.add(dan.doing));
      expect(done).toContain('fly');
      expect(waited / 60).toBeLessThan(60);
    }
  });

  it('has a lot to do when there is nothing to do', () => {
    const done = new Set<Doing>();
    let flips = 0;
    for (const seed of [41, 42, 43, 44]) {
      const { dan, world, run } = onDuty(seed);
      world.findTarget = null;
      world.quiet = true;
      world.cold = true;
      run(300, () => {
        done.add(dan.doing);
        if (Math.abs(dan.pose.flip) > 3) flips++;
        // He sits down only where he stays.
        if (dan.pose.sit > 0.5) expect(IN_THE_AIR).not.toContain(dan.doing);
      });
    }
    const plays = Object.keys(GAMES) as Doing[];
    expect([...done]).toEqual(expect.arrayContaining([...plays, 'slide', 'fly']));
    expect(flips).toBeGreaterThan(0);
  });

  it('dozes off only when nobody is there, and wakes up when someone is', () => {
    const { dan, world, run } = onDuty(45);
    world.findTarget = null;
    world.quiet = true;
    world.pointer = { x: 1300, y: 800 };
    run(200, () => expect(dan.doing).not.toBe('nap'));
    world.pointer = null;
    let waited = 0;
    while (dan.doing !== 'nap' && waited++ < 60 * 900) run(TICK);
    run(3);
    expect(dan.doing).toBe('nap');
    expect(dan.pose.eyes).toBeLessThan(0.05);
    world.pointer = { x: 1300, y: 800 };
    run(0.4);
    expect(dan.doing).toBe('look');
    expect(dan.pose.eyes).toBeGreaterThan(1);
  });

  it('has it bounce on his back, more when he runs, but not into him', () => {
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

  it('has a face that never stays the same for long', () => {
    const { dan, run } = onDuty();
    const seen = { eyes: new Set(), brows: new Set(), quirk: new Set(), open: new Set() };
    let [winks, blinks] = [0, 0];
    run(120, () => {
      for (const name of ['eyes', 'brows', 'quirk', 'open'] as const) {
        seen[name].add(Math.round(dan.pose[name] * 4));
      }
      if (dan.pose.wink > 0.9) winks++;
      if (dan.pose.blink > 0.8) blinks++;
    });
    expect([...seen.eyes]).toEqual(expect.arrayContaining([2, 3, 4, 5]));
    expect([...seen.brows]).toEqual(expect.arrayContaining([-1, 0, 2, 4]));
    expect([...seen.quirk]).toEqual(expect.arrayContaining([-3, 0, 3]));
    expect([...seen.open]).toEqual(expect.arrayContaining([0, 1, 2, 3]));
    expect(winks).toBeGreaterThan(0);
    expect(blinks).toBeGreaterThan(10);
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
    for (const seed of [7, 8, 9]) {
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
    const seen = new Set<Doing>();
    for (const seed of [41, 42, 43]) {
      const { dan, world, run } = onDuty(seed);
      world.findTarget = null;
      world.quiet = true;
      run(300, () => {
        const { turn, gripA, gripB } = dan.pose;
        if (!['jacks', 'drink', 'juggle', 'sit', 'photo', 'read'].includes(dan.doing)) return;
        if (Math.abs(turn) > 0.3 || gripB < 0.98 || (dan.doing !== 'drink' && gripA < 0.98)) return;
        seen.add(dan.doing);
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
    expect(seen.size).toBe(6);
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
      { x: 0, y: -65, r: 10.5 },
      { x: 11.5, y: -73, r: 1.4 },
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

  describe('in the snow', () => {
    function inTheSnow(seed: number) {
      const pile = createSnowPile();
      pile.fit(522, 8);
      for (let x = 0; x < 522; x++) for (let i = 0; i < 12; i++) pile.add(x, 40);
      const balls = createSnowballs(pile);
      const floor = search();
      const { row } = floor;
      const depthAt = (x: number) => pile.heights[Math.round((x - 238) / COLUMN_PX)] ?? 0;
      floor.yard = { x: 238, y: 190, width: 522, depth: 14, balls };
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
          // He never lets go of a ball far from his hand.
          for (const ball of balls.all) {
            if (ball.kept && dan.doing === 'throw') {
              expect(Math.abs(ball.x + 238 - dan.x)).toBeLessThan(28);
            }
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

    it('never builds a snowman where his launcher stands', () => {
      let checked = 0;
      for (const seed of [1, 2, 3, 4, 5]) {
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
      expect(checked).toBeGreaterThan(60);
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
      expect(balls.loose).toBeNull();
      expect(head.missing).toBeNull();
    });
  });

  it('groups what is next to each other into floors, with sides to climb', () => {
    const box = (left: number, right: number, top: number): Box => ({
      ...{ key: `${left}`, left, right, top },
      bottom: top + 200,
    });
    const rows = inRows([
      box(330, 620, 101),
      box(20, 310, 100),
      box(20, 310, 320),
      box(700, 900, 100),
    ]);
    expect(rows.map((row) => row.map(({ left }) => left))).toEqual([[20, 330], [700], [20]]);
    expect(wallsOf(rows[0]!)).toEqual([
      { x: 20, side: -1, bottom: 300 },
      { x: 310, side: 1, bottom: 300 },
      { x: 330, side: -1, bottom: 301 },
      { x: 620, side: 1, bottom: 301 },
    ]);
  });
});
