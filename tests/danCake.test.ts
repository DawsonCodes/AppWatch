import { describe, expect, it } from 'vitest';
import type { Doing, Floor } from '../src/lib/seasonal/dan.ts';
import { bake, createFlames, drawCake, STAND } from '../src/lib/seasonal/danCake.ts';
import { ARM, OUTFITS, SHRUG } from '../src/lib/seasonal/danLooks.ts';
import { FEELS } from '../src/lib/seasonal/ground.ts';
import { armsOf, cards, drawn, floorOf, home, onDuty, TICK, title } from './danWorld.ts';

const onBirthday = (seed: number, candles = 1, floors: readonly Floor[] = home()) =>
  onDuty(seed, floors, { candles });
/** All that he does, one after the other. */
const listOf = () => {
  const list: Doing[] = [];
  return { list, note: (doing: Doing) => void (list.at(-1) !== doing && list.push(doing)) };
};

describe('The cake', () => {
  it('has one candle for every year, and all of them stand on it', () => {
    for (let years = 1; years <= 120; years++) {
      const { candles, tiers, wide, spread, high } = bake(years);
      expect(candles).toHaveLength(years);
      for (const { x, y, tier } of candles) {
        const { wide: half, top } = tiers[tier]!;
        expect(Math.hypot(x, (y - top) / 0.24)).toBeLessThan(half);
        // The next tier isn't in its way.
        const next = tiers[tier + 1];
        if (next) expect(Math.hypot(x, (y - top) / 0.24)).toBeGreaterThan(next.wide);
      }
      expect(tiers[0]!.bottom).toBe(-STAND);
      expect(wide).toBeGreaterThan(tiers[0]!.wide);
      expect(spread).toBeLessThan(wide);
      expect(high).toBeLessThan(75);
      // What is closer is drawn last.
      expect(candles.map(({ y }) => y)).toEqual(candles.map(({ y }) => y).sort((a, b) => a - b));
    }
  });

  it('gets another tier when there are many of them', () => {
    const tiersOf = (years: number) => bake(years).tiers.length;
    expect([1, 9, 10, 29, 30, 100].map(tiersOf)).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it('can be drawn with any number of them, burning or not', () => {
    const nothing = () => ({ addColorStop: () => undefined });
    const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get: (all, name: string) => all[name] ?? nothing,
    }) as unknown as CanvasRenderingContext2D;
    for (const years of [1, 2, 9, 10, 33, 108]) {
      const cake = bake(years);
      const flames = createFlames(cake);
      drawCake(ctx, cake, flames, 1);
      flames.blow(1, years, 0.5);
      for (let i = 0; i < 60; i++) flames.step(TICK, 0.2);
      drawCake(ctx, cake, flames, 2);
    }
  });
});

describe('Its candles', () => {
  const lit = (years: number) => {
    const cake = bake(years);
    const flames = createFlames(cake);
    const run = (seconds: number) => {
      for (let i = 0; i < Math.round(seconds / TICK); i++) flames.step(TICK, 0);
    };
    return { cake, flames, run };
  };

  it('go out one after the other, those next to him first', () => {
    for (const side of [-1, 1]) {
      const { cake, flames, run } = lit(12);
      expect(flames.burning).toBe(12);
      flames.blow(side, 5, 0.8);
      run(0.1);
      expect(flames.burning).toBe(12);
      // They lean away from him.
      expect(Math.sign(flames.lean)).toBe(-side);
      run(1);
      expect(flames.burning).toBe(7);
      const far = (isLit: boolean) =>
        cake.candles.filter((_, i) => flames.all[i]!.lit === isLit).map(({ x }) => x * side);
      expect(Math.min(...far(false))).toBeGreaterThanOrEqual(Math.max(...far(true)));
      flames.blow(side, 7, 0.8);
      run(1);
      expect(flames.burning).toBe(0);
      expect(flames.all.every(({ size }) => size === 0)).toBe(true);
    }
  });

  it('go on again', () => {
    const { flames, run } = lit(3);
    flames.blow(1, 3, 0.5);
    run(1);
    flames.light(0.5);
    run(0.1);
    expect(flames.burning).toBeGreaterThan(0);
    run(1);
    expect(flames.burning).toBe(3);
    expect(flames.all.every(({ size }) => size > 0.9)).toBe(true);
  });
});

describe('Dan on AppWatch’s birthday', () => {
  it('flies in with a cake, puts it down, makes a wish and blows out the candles', () => {
    for (const [seed, candles] of [
      [11, 1],
      [12, 2],
      [13, 10],
      [14, 33],
    ] as const) {
      const { dan, shots, world, run } = onBirthday(seed, candles);
      const { list, note } = listOf();
      let put = 0;
      let out = 0;
      let time = 0;
      run(45, () => {
        time += TICK;
        note(dan.doing);
        if (dan.cake && !put) put = time;
        if (dan.cake && dan.cake.burning === 0 && !out) {
          out = time;
          expect(dan.doing).toBe('blow');
        }
      });
      expect(list[0]).toBe('fly');
      const [serve, wish, blow] = (['serve', 'wish', 'blow'] as const).map((one) =>
        list.indexOf(one),
      );
      expect(serve).toBeGreaterThan(0);
      expect(wish).toBeGreaterThan(serve!);
      expect(blow).toBe(wish! + 1);
      expect(put).toBeGreaterThan(2);
      expect(put).toBeLessThan(12);
      expect(out).toBeGreaterThan(put + 3);
      expect(out).toBeLessThan(35);
      // It stands on something, with all of its plate.
      const { x, y, wide, floor } = dan.cake!;
      expect(world.floors).toContain(floor);
      expect(Math.abs(y - floor!.y)).toBeLessThan(12);
      expect(x - wide).toBeGreaterThan(floor!.left - 12);
      expect(x + wide).toBeLessThan(floor!.right + 12);
      // Confetti for that.
      expect(shots.length).toBeGreaterThan(0);
    }
  });

  it('never stretches his arms for it, and stays clear of the flames', () => {
    const outfit = OUTFITS.birthday;
    const longest = new Map<Doing, number>();
    for (const [seed, candles] of [
      [21, 1],
      [22, 12],
      [23, 60],
    ] as const) {
      const { dan, run } = onBirthday(seed, candles);
      run(30, () => {
        if (dan.doing === 'away') return;
        for (const [shoulder, elbow, hand] of armsOf(drawn(dan, outfit), outfit)) {
          const long =
            Math.hypot(elbow![0]! - shoulder![0]!, elbow![1]! - shoulder![1]!) +
            Math.hypot(hand![0]! - elbow![0]!, hand![1]! - elbow![1]!);
          longest.set(dan.doing, Math.max(longest.get(dan.doing) ?? 0, long));
        }
        if (dan.doing !== 'blow' || !dan.cake) return;
        expect(Math.abs(dan.x - dan.cake.x)).toBeGreaterThan(dan.cake.wide * 0.8);
      });
    }
    expect([...longest.keys()]).toEqual(expect.arrayContaining(['fly', 'serve', 'wish', 'blow']));
    for (const [doing, long] of longest) expect(long, doing).toBeLessThan(ARM + SHRUG + 1);
  });

  it('cheers when the last one is out, and dances next to it', () => {
    for (const candles of [1, 12]) {
      const { dan, run } = onBirthday(11, candles);
      const { list, note } = listOf();
      let cheers = 0;
      let steps = 0;
      run(45, () => {
        note(dan.doing);
        if (dan.cake && list.at(-2) === 'cheer' && dan.doing === 'walk') {
          // The launcher on his back would hit it, so he doesn't turn around right away.
          const away = Math.sign(dan.x - dan.cake.x);
          const gap = (Math.abs(dan.x - dan.cake.x) - dan.cake.wide) / dan.cake.size;
          expect(dan.pose.turn * away * 36).toBeLessThan(gap + 4);
          steps++;
        }
        if (list.filter((doing) => doing === 'cheer').length === 1 && dan.doing === 'cheer') {
          cheers += TICK;
        }
      });
      expect(list[list.indexOf('cheer') - 1]).toBe('blow');
      // Nothing else comes to his mind before he is done.
      expect(cheers).toBeGreaterThan(1.9);
      expect(steps).toBeGreaterThan(10);
      expect(list.indexOf('dance')).toBeGreaterThan(list.indexOf('cheer'));
    }
  });

  it('never gets into it: he stops in front of it, or jumps over it and goes on', () => {
    /** It is all alone with him, or there is a whole page. */
    const alone = () => [floorOf([[20, 420, 330, 420]], FEELS.solid, 1)];
    let leaps = 0;
    for (const floors of [home, alone]) {
      for (const [seed, candles] of [
        [2, 1],
        [3, 12],
        [2, 40],
      ] as const) {
        const { dan, run } = onBirthday(seed, candles, floors());
        let side = 0;
        run(150, () => {
          const { cake } = dan;
          if (!cake?.floor) return;
          const from = (x: number) => (Math.abs(x - cake.x) - cake.wide) / cake.size;
          if (dan.hat.state === 'lying' && Math.abs(dan.hat.y - cake.y) < 14) {
            expect(from(dan.hat.x)).toBeGreaterThan(20);
          }
          const before = side;
          side = dan.doing === 'jump' || dan.floor === cake.floor ? Math.sign(dan.x - cake.x) : 0;
          if (dan.doing !== 'jump') {
            if (side !== 0) expect(from(dan.x), dan.doing).toBeGreaterThan(8);
          } else if (before !== 0 && side !== before && dan.y <= cake.y) {
            leaps++;
            // Above the flames.
            expect(cake.y - dan.y).toBeGreaterThan(cake.high + 5);
          }
        });
      }
    }
    expect(leaps).toBeGreaterThan(5);
  });

  it('is never in the way when he flies, climbs or jumps from one row to another', () => {
    // As on a phone: there isn't much room next to it.
    const rows = () =>
      [130, 240, 400, 570, 740].map((y, row) =>
        floorOf([[16, row === 0 ? 200 : 374, y, 374]], FEELS.solid, 1),
      );
    const ways = new Map<Doing, number>();
    for (const [seed, candles] of [
      ...[1, 2, 5, 13].map((one) => [one, 1] as const),
      ...[2, 6, 22].map((one) => [one, 12] as const),
      ...[2, 3, 5].map((one) => [one, 40] as const),
    ]) {
      const { dan, run } = onBirthday(seed, candles, rows());
      /** Where he was before, and how close he has got since then. */
      let from: Floor | null = null;
      let gap = Infinity;
      run(100, () => {
        const { cake, doing, floor } = dan;
        if (!cake?.floor) return;
        const up = (cake.y - dan.y) / cake.size;
        // From his feet to the top of his head.
        const isBeside = up < cake.high && up > -84;
        if (isBeside && ['fly', 'jump', 'hang', 'hoist', 'climb'].includes(doing)) {
          gap = Math.min(gap, Math.abs(dan.x - cake.x) / cake.size - cake.wide);
          ways.set(doing, (ways.get(doing) ?? 0) + 1);
        }
        if (!floor) return;
        // Jumping over it on the same row is something else.
        if (floor !== from) expect(gap, `${seed} ${candles}`).toBeGreaterThan(14);
        [from, gap] = [floor, Infinity];
      });
    }
    expect(ways.get('fly')).toBeGreaterThan(100);
    expect(ways.get('jump')).toBeGreaterThan(100);
  });

  it('takes care of the candles first, and only then of the logo', () => {
    const { dan, world, run } = onBirthday(11);
    const put = () => (world.crown = null);
    world.crown = { x: 40, y: 60, size: 1, angle: -0.3, hat: OUTFITS.birthday, put };
    const { list, note } = listOf();
    run(60, () => {
      note(dan.doing);
      if (dan.doing === 'crown') expect(dan.reachesUp).toBe(true);
      if (dan.doing === 'blow' || dan.doing === 'wish') expect(dan.reachesUp).toBe(false);
    });
    expect(list).toContain('crown');
    expect(list.indexOf('crown')).toBeGreaterThan(list.indexOf('cheer'));
    expect(world.crown).toBeNull();
    // Back where he belongs.
    expect(dan.reachesUp).toBe(false);
  });

  it('is fooled by its trick candles three times, and then they may burn', () => {
    const { dan, run } = onBirthday(11);
    let [outs, wishes, burning, since] = [0, 0, -1, 0];
    let doing: Doing = 'away';
    const follow = () => {
      since += TICK;
      const now = dan.cake?.burning ?? -1;
      if (now !== burning) since = 0;
      if (now === 0 && burning > 0) outs++;
      if (dan.doing === 'wish' && doing !== 'wish') wishes++;
      [burning, doing] = [now, dan.doing];
    };
    run(400, follow);
    expect(outs).toBe(3);
    expect(wishes).toBe(1);
    expect(burning).toBe(1);
    expect(since).toBeGreaterThan(60);
    // Someone presses it: he has another go.
    dan.lightCake();
    run(40, follow);
    expect(outs).toBe(4);
    dan.lightCake();
    run(1, follow);
    expect(burning).toBe(1);
  });

  it('eats a piece of it now and then', () => {
    const done = new Set<Doing>();
    for (const seed of [31, 32, 33]) {
      const { dan, run } = onBirthday(seed);
      run(240, () => done.add(dan.doing));
    }
    expect(done).toContain('eat');
    expect(done).toContain('aim');
  });

  it('comes only when everyone has seen the number, and has nothing to say before the candles are out', () => {
    const { dan, world, run } = onBirthday(11);
    world.waits = true;
    run(6, () => expect(dan.doing).toBe('away'));
    world.waits = false;
    run(1);
    expect(dan.doing).toBe('fly');
    let [blown, hasTime] = [false, false];
    run(30, () => {
      blown ||= dan.cake?.burning === 0;
      if (!blown) expect(dan.busy).toBe(true);
      else hasTime ||= !dan.busy;
    });
    expect(blown && hasTime).toBe(true);
  });

  it('has no cake on any other day', () => {
    const { dan, run } = onDuty(11);
    run(60, () => {
      expect(dan.cake).toBeNull();
      expect(['serve', 'wish', 'blow', 'eat']).not.toContain(dan.doing);
    });
  });
});

describe('When the page changes, the cake', () => {
  /** Until it stands there. */
  const served = (seed: number, floors?: readonly Floor[]) => {
    const story = onBirthday(seed, 3, floors);
    for (let i = 0; i < 40 && !story.dan.cake; i++) story.run(0.5);
    expect(story.dan.cake).not.toBeNull();
    return story;
  };

  it('stays where it is when that is still there', () => {
    const { dan, world, run } = served(11);
    const { x } = dan.cake!;
    // All of the floors are new, with the same things in them.
    world.floors = home();
    run(1);
    expect(dan.cake!.x).toBe(x);
    expect(world.floors).toContain(dan.cake!.floor);
  });

  it('falls down on what is below it', () => {
    const { dan, world, run } = served(11);
    const { y } = dan.cake!;
    const table = floorOf([[0, 1300, y + 120, y + 200]], FEELS.tiles, 1);
    world.floors = [table];
    let before = y;
    run(2, () => {
      expect(dan.cake!.y).toBeGreaterThan(before - 12);
      before = dan.cake!.y;
    });
    expect(dan.cake!.floor).toBe(table);
    expect(dan.cake!.burning).toBe(3);
  });

  it('is nothing but confetti when there is no room for it there', () => {
    const { dan, shots, world, run } = served(11);
    const before = shots.length;
    const { y } = dan.cake!;
    world.floors = [floorOf([[0, 1300, y + 120, y + 200]], FEELS.tiles, 1)];
    world.findTables = () => [];
    run(1);
    expect(dan.cake).toBeNull();
    expect(shots.length).toBeGreaterThanOrEqual(before + 2);
  });

  it('waits when it is out of view, and is still there when someone comes back', () => {
    const { dan, world, run } = served(11);
    const { x, y } = dan.cake!;
    const top = home();
    world.view = { top: 1200, bottom: 2100 };
    world.floors = [cards(4), cards(5), cards(6)];
    run(5);
    expect(dan.cake).toBeNull();
    world.view = { top: 0, bottom: 900 };
    world.floors = top;
    run(1);
    expect(dan.cake!.x).toBe(x);
    expect(Math.abs(dan.cake!.y - y)).toBeLessThan(12);
    // It is gone with the rest when that is another page by now.
    world.view = { top: 1200, bottom: 2100 };
    world.floors = [cards(4), cards(5), cards(6)];
    run(5);
    world.view = { top: 0, bottom: 900 };
    world.floors = [title({ y: 400 })];
    run(1);
    expect(dan.cake).toBeNull();
  });
});
