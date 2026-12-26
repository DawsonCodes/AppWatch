import { describe, expect, it } from 'vitest';
import type { Doing, Floor, Meadow, Nest, World } from '../src/lib/seasonal/dan.ts';
import { DAYS } from '../src/lib/seasonal/danDays.ts';
import { OUTFITS } from '../src/lib/seasonal/danLooks.ts';
import type { Visit } from '../src/lib/seasonal/danLooks.ts';
import { PICTURES, picturesFor } from '../src/lib/seasonal/danPictures.ts';
import { EGG_LOOKS } from '../src/lib/seasonal/eggs.ts';
import { createSnowballs } from '../src/lib/seasonal/snowballs.ts';
import { createSnowPile } from '../src/lib/seasonal/snowPile.ts';
import { cards, onDuty, search, TICK, title } from './danWorld.ts';

const VISITS = Object.keys(DAYS) as Visit[];
const SNOW: Visit[] = ['new-year', 'december', 'winter'];

/** What he only does on some days. He does everything else on every day. */
const ONLY_ON: Partial<Record<Doing, Visit[]>> = {
  // Snowballs, for a snowman or to throw them, and what he puts on that.
  ...{ roll: SNOW, lift: SNOW, stoop: SNOW, dress: SNOW, scoop: SNOW, throw: SNOW },
  /** Blowing on his cold hands. */
  warm: SNOW,
  /** The hat on the logo. */
  crown: ['december', 'easter', 'fourth-of-july', 'birthday'],
  aim: ['new-year', 'valentines', 'fourth-of-july', 'birthday'],
  kiss: ['valentines'],
  // The cake.
  ...{ serve: ['birthday'], wish: ['birthday'], blow: ['birthday'], eat: ['birthday'] },
  // The eggs, his carrot and the chocolate bunny.
  ...{ dye: ['easter'], hide: ['easter'], hush: ['easter'], nibble: ['easter'] },
  ...{ unstrap: ['easter'], strap: ['easter'] },
  // When he can carry it, he doesn't have to stand on it.
  ride: ['valentines', 'easter'],
};

/** The home page on one of those days, with everything that it has then. */
function onDay(visit: Visit, seed: number) {
  const day = DAYS[visit];
  const floors: Floor[] = [title(day.rides && { shelf: 102 }), search(), cards(0), cards(1)];
  const guy = onDuty(seed, floors, { ...day, candles: day.cake ? 2 : 0 });
  const world: World = Object.assign(guy.world, { quiet: !day.shoots, cold: day.snow === true });
  if (!day.shoots) world.findTarget = null;
  const steps: (() => void)[] = [];
  if (day.snow) {
    const pile = createSnowPile();
    pile.fit(522, 8);
    for (let x = 0; x < 522; x++) for (let i = 0; i < 12; i++) pile.add(x, 40);
    const balls = createSnowballs(pile);
    const open = [{ left: 238, right: 760 }];
    const depthAt = (x: number) => pile.depthAt(x - 238);
    floors[1]!.yard = { x: 238, y: 190, width: 522, depth: 14, depthAt, balls, open };
    steps.push(() => pile.step(TICK));
    steps.push(() => balls.step(TICK, { left: -238, right: 1200, floor: 700 }));
  }
  if (day.logo) {
    const put = () => (world.crown = null);
    world.crown = { x: 40, y: 60, size: 1, angle: -0.3, hat: OUTFITS[visit], put };
  }
  if (day.eggs) {
    let hidden = 0;
    const nests = [120, 1120].map((x, i): Nest => {
      return { place: `${i}`, floor: floors[2]!, x, free: true, deep: 6, angle: 0.2 };
    });
    const garden: Meadow = {
      ...{ next: EGG_LOOKS[0]!, waits: false, basket: [], chicks: 0, nests },
      hide(place) {
        garden.nests = garden.nests.map((one) =>
          one.place === place ? { ...one, free: false } : one,
        );
        garden.next = ++hidden < 2 ? EGG_LOOKS[hidden]! : null;
      },
    };
    world.garden = garden;
  }
  const run = (seconds: number, each: () => void) =>
    guy.run(seconds, () => {
      for (const step of steps) step();
      each();
    });
  return { ...guy, run };
}

describe('What Dan does on which day', () => {
  const seen = new Map<Visit, Set<Doing>>();
  for (const visit of VISITS) {
    it(`does nothing on another day that belongs to one: ${visit}`, () => {
      const all = new Set<Doing>();
      let [teeth, falls] = [0, 0];
      for (const seed of [1, 2, 3, 4, 5]) {
        const { dan, run } = onDay(visit, seed);
        run(150, () => {
          all.add(dan.doing);
          teeth = Math.max(teeth, dan.pose.teeth);
          falls = Math.max(falls, dan.cake ? 1 : 0);
        });
      }
      // While he hops along like a bunny he has the teeth of one.
      expect(teeth > 0).toBe(DAYS[visit].eggs === true);
      expect(falls > 0).toBe(DAYS[visit].cake === true);
      seen.set(visit, all);
      for (const doing of all) expect(ONLY_ON[doing] ?? VISITS, doing).toContain(visit);
    });
  }

  it('does all of that on its own days', () => {
    for (const [doing, days] of Object.entries(ONLY_ON) as [Doing, Visit[]][]) {
      // Snow is the same on all of them, so one of them is enough.
      expect(
        days.some((visit) => seen.get(visit)!.has(doing)),
        doing,
      ).toBe(true);
    }
  });

  it('is dressed for it, and paints what suits it', () => {
    for (const visit of VISITS) {
      const [{ snow, eggs, cake, bow }, { scarf, hat, carrot }] = [DAYS[visit], OUTFITS[visit]];
      expect(scarf !== null, visit).toBe(snow === true);
      expect(['santa', 'knit'].includes(hat), visit).toBe(snow === true);
      expect(hat === 'ears', visit).toBe(eggs === true);
      expect(carrot, visit).toBe(eggs);
      expect(hat === 'party', visit).toBe(cake === true);
      expect(hat === 'hearts', visit).toBe(bow === true);
      const names = picturesFor(visit, 1).map(({ name }) => name);
      expect(names.includes('snowman'), visit).toBe(snow === true);
      expect(names.includes('pine'), visit).toBe(visit === 'december');
      for (const name of ['egg', 'bunny', 'chick']) {
        expect(names.includes(name), `${name}, ${visit}`).toBe(eggs === true);
      }
      expect(names.includes('cake'), visit).toBe(cake === true);
    }
    expect(PICTURES.filter(({ on }) => !on).length).toBeGreaterThan(15);
  });
});
