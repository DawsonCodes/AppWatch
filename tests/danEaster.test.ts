import { describe, expect, it } from 'vitest';
import type { Doing, Meadow, Nest } from '../src/lib/seasonal/dan.ts';
import { CARROT, drawBunny, drawPainted, paintingTime } from '../src/lib/seasonal/danEggs.ts';
import { ARM, mountAt, OUTFITS, SHRUG } from '../src/lib/seasonal/danLooks.ts';
import { isPlay } from '../src/lib/seasonal/danPlays.ts';
import { EGG_LOOKS } from '../src/lib/seasonal/eggs.ts';
import {
  armsOf,
  cards,
  drawn,
  fingersOf,
  IN_THE_AIR,
  onDuty,
  search,
  TICK,
  title,
} from './danWorld.ts';

/** The letter that his carrot is in, and the height of the title. */
const SHELF = 102;
const TITLE_Y = 130;

/** The home page with some grass, and `held` eggs for him to hide in it. */
function atEaster(seed: number, held = 3) {
  const floors = [title({ shelf: SHELF }), search(), cards(0), cards(1), cards(2)] as const;
  const duty = onDuty(seed, floors, { rides: 'carrot' });
  const nest = (row: number, x: number, free: boolean): Nest => ({
    ...{ place: `${row}/${x}`, floor: floors[row]!, x, free, deep: 6, angle: 0.2 },
  });
  /** Where he has put them, and what he was doing before each of them. */
  const hidden: string[] = [];
  const garden: Meadow = {
    ...{ next: held > 0 ? EGG_LOOKS[0]! : null, waits: false, basket: [], chicks: 0 },
    nests: [
      ...[nest(1, 600, false), nest(2, 120, true), nest(2, 520, false), nest(2, 1120, true)],
      ...[nest(3, 860, true), nest(3, 1190, false), nest(4, 480, true)],
    ],
    hide(place) {
      hidden.push(place);
      garden.nests = garden.nests.map((one) =>
        one.place === place ? { ...one, free: false } : one,
      );
      garden.next = hidden.length < held ? EGG_LOOKS[hidden.length]! : null;
    },
  };
  Object.assign(duty.world, { garden, quiet: true, findTarget: null });
  return { ...duty, garden, hidden };
}
/** What he does, one after the other. */
const listOf = () => {
  const list: Doing[] = [];
  return { list, note: (doing: Doing) => void (list.at(-1) !== doing && list.push(doing)) };
};

describe('Dan at Easter', () => {
  it('paints eggs and hides them in the grass, and nobody is to tell', () => {
    let painted = 0;
    for (const seed of [11, 12, 13, 14]) {
      const { dan, garden, hidden, run } = atEaster(seed);
      const free = garden.nests.filter((nest) => nest.free);
      const { list, note } = listOf();
      let count = 0;
      run(170, () => {
        note(dan.doing);
        if (hidden.length === count) return;
        count = hidden.length;
        // He bends down next to that grass, and faces it.
        const nest = free.find(({ place }) => place === hidden.at(-1))!;
        expect(dan.doing).toBe('hide');
        expect(dan.y).toBeCloseTo(nest.floor.y, -1);
        expect(dan.facing).toBe(Math.sign(nest.x - dan.x));
        expect(Math.abs(nest.x - dan.x)).toBeGreaterThan(15);
        expect(Math.abs(nest.x - dan.x)).toBeLessThan(30);
      });
      expect(new Set(hidden).size).toBe(3);
      for (const [index, doing] of list.entries()) {
        if (doing === 'hide') expect(list[index + 1]).toBe('hush');
        // What he has painted is what he hides next.
        const next = list.slice(index + 1).find((one) => ['dye', 'hide'].includes(one));
        if (doing === 'dye') expect(next).toBe('hide');
      }
      painted += list.filter((doing) => doing === 'dye').length;
      // Without any more of them there is nothing left to paint or to hide.
      expect(list.filter((doing) => doing === 'hide')).toHaveLength(3);
      expect(list.filter((doing) => doing === 'dye').length).toBeLessThan(4);
    }
    expect(painted).toBeGreaterThan(5);
  });

  it('hides them right away when nothing else is left to find', () => {
    for (const seed of [21, 22, 23]) {
      const { dan, garden, hidden, run } = atEaster(seed);
      garden.waits = true;
      const { list, note } = listOf();
      run(75, () => note(dan.doing));
      expect(hidden).toHaveLength(3);
      expect(list).not.toContain('dye');
    }
  });

  it('has his carrot on his back, and swings it off to ride on it', () => {
    /** What came right before each ride, and what he did with it after that. */
    const [before, after]: [Set<Doing>, Doing[]] = [new Set(), []];
    let worn = 0;
    for (const seed of [41, 42, 43, 44]) {
      const { dan, run } = atEaster(seed);
      const { list, note } = listOf();
      run(1);
      expect(dan.pose.apart).toBe(0);
      expect(dan.left).toBeFalsy();
      run(240, () => {
        note(dan.doing);
        const { apart } = dan.pose;
        if (dan.doing === 'ride') expect(apart).toBe(1);
        // It is never in two places.
        if (apart < 1) expect(dan.left).toBeFalsy();
        if (apart === 0) worn += TICK / (4 * 240);
      });
      list.forEach((doing, i) => {
        if (doing !== 'ride' || !list[i + 1]) return;
        before.add(list[i - 1]!);
        after.push(list[i + 1]!);
      });
    }
    // Off his back, or out of its letter.
    expect([...before].sort()).toEqual(['call', 'unstrap']);
    expect(after.length).toBeGreaterThan(8);
    const kept = after.filter((doing) => doing === 'strap').length / after.length;
    expect(kept).toBeGreaterThan(0.4);
    expect(kept).toBeLessThan(1);
    // That is where it is for most of the day.
    expect(worn).toBeGreaterThan(0.5);
  });

  it('sends his carrot into its letter now and then, and whistles for it', () => {
    let [waited, called] = [0, 0];
    for (const seed of [41, 42, 43, 44]) {
      const { dan, run } = atEaster(seed);
      let [before, since]: [Doing, number] = [dan.doing, 0];
      let last = dan.left;
      let waits = 0;
      run(240, () => {
        const { left, doing } = dan;
        since = doing === before ? since + TICK : 0;
        if (doing === 'call' && before !== 'call') called++;
        before = doing;
        if (dan.y < 0 || !left) return void ([last, waits] = [left, 0]);
        if (last) expect(Math.hypot(left.x - last.x, left.y - last.y)).toBeLessThan(30);
        last = left;
        // From his feet to its tip is half of it, and how thick it is.
        const far = Math.hypot(left.x - dan.x, left.y - dan.y);
        if (doing === 'ride' && since > 0.9 && since < 1.5) {
          expect(far).toBeLessThan((CARROT / 2 + 9) * dan.size);
        }
        waits = ['call', 'ride', 'strap', 'unstrap'].includes(doing) ? 0 : waits + TICK;
        if (waits < 6) return;
        waited += TICK;
        expect(left.x).toBeCloseTo(SHELF);
        // Its tip is in there, and its leaves are up in the air.
        const up = (TITLE_Y - left.y) / dan.size;
        expect(up).toBeGreaterThan(CARROT * 0.6);
        expect(up).toBeLessThan(CARROT * 0.95);
      });
    }
    expect(waited).toBeGreaterThan(5);
    expect(called).toBeGreaterThan(3);
  });

  it('never lets go of his carrot on its way to his back, or off it', () => {
    let steps = 0;
    /** Where its leaves are, and how far its tip is off the ground. */
    const placeOf = ({ pose, size, x, y }: ReturnType<typeof onDuty>['dan']) => {
      const at = mountAt(pose, 'carrot');
      const low = Math.max(at.y, at.y - Math.cos(at.lean) * CARROT * at.long);
      return { x: x + at.x * size, y: y + at.y * size, low, lean: at.lean };
    };
    for (const seed of [41, 42, 43, 44]) {
      const { dan, run } = atEaster(seed);
      let last: ReturnType<typeof placeOf> | null = null;
      run(240, () => {
        const moves = dan.doing === 'strap' || dan.doing === 'unstrap';
        const now = placeOf(dan);
        if (moves && last) {
          steps++;
          expect(Math.hypot(now.x - last.x, now.y - last.y)).toBeLessThan(9);
          const turned = Math.abs(now.lean - last.lean) % (2 * Math.PI);
          expect(Math.min(turned, 2 * Math.PI - turned)).toBeLessThan(0.2);
        }
        // Its tip isn't in what he stands on, however he moves.
        if (dan.pose.apart < 1 && !IN_THE_AIR.includes(dan.doing)) {
          expect(now.low, dan.doing).toBeLessThan(1);
        }
        last = moves ? now : null;
      });
    }
    expect(steps).toBeGreaterThan(400);
  });

  it('hops along like a bunny, over the eggs and never onto one', () => {
    let [hops, over] = [0, 0];
    for (const seed of [31, 32, 33, 34]) {
      const { dan, garden, run } = atEaster(seed, 0);
      let [last, inTheAir] = [0, false];
      run(200, () => {
        const isBunny = dan.pose.teeth > 0.5 && ['jump', 'look'].includes(dan.doing);
        const eggs = garden.nests.filter(({ free, floor }) => !free && floor.y === dan.y);
        const lands = inTheAir && eggs.length > 0;
        inTheAir = isBunny && dan.doing === 'jump' && !garden.nests.some(isLevel);
        function isLevel({ floor }: Nest) {
          return Math.abs(floor.y - dan.y) < 0.01;
        }
        if (!isBunny || !lands) return;
        hops++;
        for (const { x } of eggs) {
          expect(Math.abs(dan.x - x)).toBeGreaterThan(14);
          if (last && (last - x) * (dan.x - x) < 0) over++;
        }
        last = dan.x;
      });
    }
    expect(hops).toBeGreaterThan(20);
    expect(over).toBeGreaterThan(0);
  });

  it('never stays in front of an egg', () => {
    let closest = Infinity;
    for (const seed of [51, 52, 53]) {
      const { dan, garden, run } = atEaster(seed);
      run(200, () => {
        if (!(isPlay(dan.doing) || dan.doing === 'wave')) return;
        for (const { free, floor, x } of garden.nests) {
          if (free || Math.abs(floor.y - dan.y) > 12) continue;
          closest = Math.min(closest, Math.abs(dan.x - x));
        }
      });
    }
    expect(closest).toBeGreaterThan(18);
  });

  it('nibbles a chocolate bunny now and then', () => {
    let nibbles = 0;
    for (const seed of [61, 62, 63, 64, 65]) {
      const { dan, run } = atEaster(seed);
      const { list, note } = listOf();
      run(200, () => note(dan.doing));
      nibbles += list.filter((doing) => doing === 'nibble').length;
    }
    expect(nibbles).toBeGreaterThan(2);
  });

  it('never snaps from one pose to another', () => {
    /** The most that each may change in a sixtieth of a second. */
    const limits = {
      ...{ turn: 0.15, walking: 0.4, lift: 0.12, crouch: 0.4, tuck: 0.2, lean: 0.1 },
      ...{ look: 0.25, gaze: 0.24, wink: 0.17, tilt: 0.04, puff: 0.16, teeth: 0.16 },
      ...{ gripA: 0.2, gripB: 0.2, sit: 0.09, spread: 0.14, reach: 0.1, wave: 0.08 },
    };
    const names = Object.keys(limits) as (keyof typeof limits)[];
    for (const seed of [71, 72, 73]) {
      const { dan, garden, run } = atEaster(seed);
      run(1);
      let last = { ...dan.pose };
      const most = Object.fromEntries(names.map((name) => [name, 0]));
      let time = 0;
      run(200, () => {
        // Someone finds one every now and then.
        time += TICK;
        if (time % 17 < TICK) {
          const landing = dan.catchEgg({ x: 700, y: 300 });
          if (landing) garden.basket = [...garden.basket, EGG_LOOKS[garden.basket.length]!];
        }
        for (const name of names) {
          most[name] = Math.max(most[name]!, Math.abs(dan.pose[name] - last[name]));
        }
        last = { ...dan.pose };
      });
      for (const name of names) expect(most[name], name).toBeLessThan(limits[name]);
    }
  });

  it('has arms that are never longer than they are', () => {
    const outfit = OUTFITS.easter;
    const longest = new Map<Doing, number>();
    for (const seed of [81, 82, 83]) {
      const { dan, run } = atEaster(seed);
      run(120, () => {
        if (dan.doing === 'away') return;
        for (const [shoulder, elbow, hand] of armsOf(drawn(dan, outfit), outfit)) {
          const long =
            Math.hypot(elbow![0]! - shoulder![0]!, elbow![1]! - shoulder![1]!) +
            Math.hypot(hand![0]! - elbow![0]!, hand![1]! - elbow![1]!);
          longest.set(dan.doing, Math.max(longest.get(dan.doing) ?? 0, long));
        }
      });
    }
    expect([...longest.keys()]).toEqual(
      expect.arrayContaining(['hide', 'hush', 'dye', 'ride', 'unstrap', 'strap']),
    );
    for (const [doing, long] of longest) expect(long, doing).toBeLessThan(ARM + SHRUG + 1);
  });

  it('has nothing to do with eggs on any other day', () => {
    for (const seed of [91, 92]) {
      const { dan, world, run } = onDuty(seed);
      Object.assign(world, { quiet: true, findTarget: null });
      run(200, () => {
        const never: Doing[] = ['dye', 'hide', 'hush', 'nibble', 'catch', 'marvel'];
        expect(never).not.toContain(dan.doing);
        expect(dan.pose.teeth).toBe(0);
      });
      expect(dan.catchEgg({ x: 0, y: 0 })).toBeNull();
      expect(dan.watch({ x: 0, y: 0 })).toBeNull();
    }
  });
});

describe('An egg that someone has found', () => {
  /** He stands around somewhere, with nothing else to take care of. */
  const waiting = (seed: number) => {
    const all = atEaster(seed, 0);
    all.run(20);
    for (let i = 0; i < 3000 && !['look', 'wave'].includes(all.dan.doing); i++) all.run(TICK);
    return all;
  };

  it('is caught in his basket', () => {
    for (const [seed, way] of [
      [101, -1],
      [102, 1],
    ] as const) {
      const { dan, garden, run } = waiting(seed);
      const from = { x: dan.x + way * 200, y: dan.y + 120 };
      const landing = dan.catchEgg(from)!;
      expect(landing.seconds).toBeGreaterThan(1);
      expect(landing.seconds).toBeLessThan(2.1);
      run(landing.seconds);
      expect(dan.doing).toBe('catch');
      expect(dan.facing).toBe(way);
      // It is in front of him, and lower than his face.
      const ahead = (landing.x - dan.x) * way;
      expect(ahead).toBeGreaterThan(8);
      expect(ahead).toBeLessThan(32);
      expect(dan.y - landing.y).toBeGreaterThan(35);
      expect(dan.y - landing.y).toBeLessThan(62);
      garden.basket = [EGG_LOOKS[3]!];
      run(0.5);
      expect(dan.doing).toBe('catch');
      // Both of his hands are under it, and have fingers.
      expect(fingersOf(dan, OUTFITS.easter)).toBeGreaterThan(9);
      // Then it goes around his hip and behind his back, without his elbows flying up.
      run(3, () => {
        if (dan.doing !== 'catch') return;
        for (const [shoulder, elbow] of armsOf(drawn(dan, OUTFITS.easter), OUTFITS.easter)) {
          expect(elbow![1]! - shoulder![1]!).toBeGreaterThan(-2);
        }
      });
      expect(dan.doing).not.toBe('catch');
    }
  });

  it('can come with others: there is a place for each of them', () => {
    const { dan, garden, run } = waiting(103);
    const landings = [0, 1, 2, 3].map((i) => {
      const landing = dan.catchEgg({ x: dan.x + 150, y: dan.y + 60 + i * 40 })!;
      run(0.2);
      return landing;
    });
    const spots = new Set(landings.map(({ x, y }) => `${x.toFixed(0)} ${y.toFixed(0)}`));
    expect(spots.size).toBe(4);
    for (let i = 1; i <= 4; i++) {
      garden.basket = EGG_LOOKS.slice(0, i);
      run(0.3);
      expect(dan.doing).toBe('catch');
    }
    run(3);
    expect(dan.doing).not.toBe('catch');
  });

  it('flies somewhere else while he has his hands full, or is on his way', () => {
    const caught = new Set<Doing>();
    for (const seed of [111, 112]) {
      const { dan, run } = atEaster(seed);
      run(120, () => {
        const { doing } = dan;
        if (![...IN_THE_AIR, 'away', 'hide', 'call'].includes(doing)) return;
        caught.add(doing);
        expect(dan.catchEgg({ x: 400, y: 400 }), doing).toBeNull();
        expect(dan.doing).toBe(doing);
      });
    }
    expect([...caught]).toEqual(expect.arrayContaining(['ride', 'call', 'hide', 'jump']));
  });

  it('may never arrive, and then he goes on with his day', () => {
    const { dan, run } = waiting(104);
    expect(dan.catchEgg({ x: 500, y: 500 })).not.toBeNull();
    run(6);
    expect(dan.doing).not.toBe('catch');
  });

  it('is the last one: he watches it hatch, and the chick sits down on his hat', () => {
    const { dan, garden, run } = waiting(105);
    const at = { x: dan.x + 180, y: dan.y - 20 };
    let perch = dan.watch(at)!;
    expect(dan.doing).toBe('marvel');
    // Between the ears.
    const isOnHat = () => {
      expect(Math.abs(perch.x - dan.x)).toBeLessThan(14);
      expect(dan.y - perch.y).toBeGreaterThan(70);
      expect(dan.y - perch.y).toBeLessThan(100);
    };
    isOnHat();
    for (let i = 0; i < 150; i++) {
      run(TICK);
      // It flies around him to the other side.
      perch = dan.watch({ x: at.x - i * 2.4, y: at.y - i * 0.5 })!;
      isOnHat();
      expect(dan.doing).toBe('marvel');
    }
    run(0.3);
    expect(dan.facing).toBe(-1);
    garden.chicks = 1;
    dan.watch(null);
    run(0.5);
    expect(dan.doing).toBe('marvel');
    run(4);
    expect(dan.doing).not.toBe('marvel');
    // The next one sits on top of it.
    const second = dan.watch(at)!;
    expect(dan.hat.y - second.y).toBeGreaterThan(18);
  });
});

describe('What he has with him', () => {
  it('can be drawn at any time, painted or eaten', () => {
    const nothing = () => ({ addColorStop: () => undefined });
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get: (all, name: string) => all[name] ?? nothing,
    }) as unknown as CanvasRenderingContext2D;
    const at = { x: 0, y: 0, size: 1, angle: 0 };
    for (const look of EGG_LOOKS) {
      for (let time = 0; time < paintingTime(look) + 1; time += 0.2) {
        drawPainted(ctx, look, time, at);
      }
    }
    for (let part = 0; part <= 1; part += 0.25) drawBunny(ctx, [1, part]);
  });
});
