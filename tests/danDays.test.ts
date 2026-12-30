import { describe, expect, it } from 'vitest';
import type { Doing, Floor, Gourd, Meadow, Nest, World } from '../src/lib/seasonal/dan.ts';
import { DAYS } from '../src/lib/seasonal/danDays.ts';
import { dressedFor, OUTFITS } from '../src/lib/seasonal/danLooks.ts';
import type { Visit } from '../src/lib/seasonal/danLooks.ts';
import { PICTURES, picturesFor } from '../src/lib/seasonal/danPictures.ts';
import { EGG_LOOKS } from '../src/lib/seasonal/eggs.ts';
import { createLitter, makeLeaf } from '../src/lib/seasonal/leafLitter.ts';
import { createSnowballs } from '../src/lib/seasonal/snowballs.ts';
import { createSnowPile } from '../src/lib/seasonal/snowPile.ts';
import { createTurkey } from '../src/lib/seasonal/turkey.ts';
import type { Turkey } from '../src/lib/seasonal/turkey.ts';
import {
  cards,
  drawn,
  fingersIn,
  linesOf,
  onDuty,
  search,
  steadyRandom,
  TICK,
  title,
} from './danWorld.ts';

const VISITS = Object.keys(DAYS) as Visit[];
const SNOW: Visit[] = ['new-year', 'december', 'winter'];
const FALL: Visit[] = ['fall', 'halloween', 'thanksgiving'];
const FEAST: Visit[] = ['thanksgiving'];
const PRANKS: Visit[] = ['april-fools'];

/** What he only does on some days. He does everything else on every day. */
const ONLY_ON: Partial<Record<Doing, Visit[]>> = {
  // Snowballs, for a snowman or to throw them, and what he puts on that.
  ...{ roll: SNOW, lift: SNOW, stoop: SNOW, dress: SNOW, scoop: SNOW, throw: SNOW },
  /** Blowing on his cold hands. */
  warm: SNOW,
  /** The hat on the logo. */
  crown: [
    ...(['december', 'easter', 'fourth-of-july', 'birthday', 'halloween', 'thanksgiving'] as const),
    'april-fools',
  ],
  /** On April Fools' Day nothing but a flag comes out. */
  aim: ['new-year', 'valentines', 'fourth-of-july', 'birthday', 'april-fools'],
  kiss: ['valentines'],
  // The cake.
  ...{ serve: ['birthday'], wish: ['birthday'], blow: ['birthday'], eat: ['birthday'] },
  // The eggs and the chocolate bunny.
  ...{ dye: ['easter'], hide: ['easter'], hush: ['easter'], nibble: ['easter'] },
  // Lighting pumpkins, and what goes with a costume.
  ...{ kindle: ['halloween'], haunt: ['halloween'], treat: ['halloween'] },
  ...{ spider: ['halloween'], disguise: ['halloween'] },
  // His carrot, and his broom.
  ...{ unstrap: ['easter', 'halloween'], strap: ['easter', 'halloween'] },
  // When he can carry it, he doesn't have to stand on it.
  ride: ['valentines', 'easter', 'halloween'],
  // The leaves: he rakes them up, may step on the rake, jumps into the pile, and throws some.
  ...{ rake: FALL, admire: FALL, clonk: FALL, ready: FALL, dash: FALL },
  ...{ buried: FALL, shake: FALL, toss: FALL, peekaboo: FALL },
  // The turkey, his bag of corn, and what else is on that day.
  ...{ chase: FEAST, pounce: FEAST, flee: FEAST, pant: FEAST },
  ...{ feed: FEAST, sneak: FEAST, hug: FEAST },
  ...{ pie: FEAST, football: FEAST, gobble: FEAST },
  // His pranks, and the one that he plays on himself.
  ...{ nuts: PRANKS, disguised: PRANKS, cushion: PRANKS, creampie: PRANKS },
  ...{ banana: PRANKS, slip: PRANKS },
};
/** And only at night, on any of them. */
const AT_NIGHT: Doing[] = ['yawn', 'stargaze', 'swing'];
/** The pictures of these have hands of their own, or he points with one of his. */
const OWN_HANDS: Doing[] = [
  ...(['read', 'photo', 'haunt', 'pie', 'drink', 'nibble', 'dye', 'wish', 'marvel'] as const),
  ...(['dance', 'hush'] as const),
];
/** How often he was drawn with a hand that has no fingers, in all of these tests. */
const hands = new Map<Doing, { all: number; round: number }>();

/** The home page on one of those days, with everything that it has then. */
function onDay(visit: Visit, seed: number, night = false) {
  const day = DAYS[visit];
  const floors: Floor[] = [title(day.rides && { shelf: 102 }), search(), cards(0), cards(1)];
  const guy = onDuty(seed, floors, { ...day, candles: day.cake ? 2 : 0 });
  const world: World = Object.assign(guy.world, {
    ...{ quiet: !day.shoots, cold: day.snow === true, night },
  });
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
  if (day.leaves) {
    const leaves = createLitter(0.5, steadyRandom(seed + 40));
    leaves.fit(522, 8, 60);
    floors[1]!.bed = { x: 238, y: 190, width: 522, leaves, open: [{ left: 238, right: 760 }] };
    // One comes down every second.
    const random = steadyRandom(seed + 80);
    let ticks = 0;
    steps.push(() => {
      if (++ticks % 60 === 0) {
        const leaf = Object.assign(makeLeaf(0.5, random), { x: 522 * random(), y: 0 });
        leaves.settle(leaf, -1);
      }
      leaves.step(TICK);
    });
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
  if (day.spooks) {
    const pumpkins = [300, 700, 1100].map((x, i): Gourd => {
      return { id: `${i}`, lit: false, floor: floors[2]!, x, size: 1 };
    });
    const light = (id: string) => void (pumpkins[Number(id)]!.lit = true);
    world.patch = { pumpkins, light };
  }
  if (day.pranks) Object.assign(world, { turnOver: () => {}, splat: () => {} });
  if (day.feast) {
    const turkey = createTurkey(steadyRandom(seed + 120));
    world.turkey = turkey;
    steps.push(() => {
      const him = guy.dan.doing === 'away' ? null : guy.dan;
      turkey.step(TICK, { floors, view: world.view, dan: him });
    });
  }
  let frames = 0;
  const run = (seconds: number, each: () => void) =>
    guy.run(seconds, () => {
      for (const step of steps) step();
      each();
      // Whatever he does, a browser has to be able to draw it.
      if (++frames % 5) return;
      const lines = drawn(guy.dan, dressedFor(visit, night, guy.dan.costume));
      const { doing } = guy.dan;
      const times = hands.get(doing) ?? { all: 0, round: 0 };
      times.all++;
      if (fingersIn(lines) < 10) times.round++;
      hands.set(doing, times);
      linesOf((ctx) => {
        guy.dan.drawLeft(ctx, OUTFITS[visit]);
        if (guy.dan.cake) guy.dan.drawCake(ctx);
        world.turkey?.draw(ctx);
        if (world.turkey) (world.turkey as Turkey).drawLitter(ctx);
      });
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
      for (const doing of AT_NIGHT) expect(all).not.toContain(doing);
    });

    it(`is only tired at night, and does nothing of another day then either: ${visit}`, () => {
      const all = new Set<Doing>();
      for (const seed of [1, 2]) {
        const { dan, run } = onDay(visit, seed, true);
        run(150, () => all.add(dan.doing));
      }
      expect(AT_NIGHT.some((doing) => all.has(doing))).toBe(true);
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

  it('has fingers on both hands, whatever he does', () => {
    expect(hands.size).toBeGreaterThan(60);
    for (const [doing, { all, round }] of hands) {
      if (doing === 'away' || OWN_HANDS.includes(doing)) continue;
      // Not for a moment, on their way from one thing to another.
      expect(round / all, doing).toBeLessThan(0.15);
    }
  });

  it('is dressed for it, and paints what suits it', () => {
    for (const visit of VISITS) {
      const { snow, eggs, cake, bow, leaves, spooks, feast, pranks, rides } = DAYS[visit];
      const { scarf, hat, mount } = OUTFITS[visit];
      expect(scarf !== null, visit).toBe(snow === true);
      expect(['santa', 'knit'].includes(hat), visit).toBe(snow === true);
      expect(hat === 'ears', visit).toBe(eggs === true);
      expect(mount, visit).toBe(rides === 'launcher' ? undefined : rides);
      expect(hat === 'party', visit).toBe(cake === true);
      expect(hat === 'hearts', visit).toBe(bow === true);
      expect(hat === 'flat', visit).toBe(leaves === true && !spooks && !feast);
      expect(hat === 'turkey', visit).toBe(feast === true);
      expect(hat === 'witch', visit).toBe(spooks === true);
      expect(hat === 'beanie', visit).toBe(pranks === true);
      const names = picturesFor(visit, 1).map(({ name }) => name);
      expect(names.includes('snowman'), visit).toBe(snow === true);
      expect(names.includes('pine'), visit).toBe(visit === 'december');
      for (const name of ['egg', 'bunny', 'chick']) {
        expect(names.includes(name), `${name}, ${visit}`).toBe(eggs === true);
      }
      expect(names.includes('cake'), visit).toBe(cake === true);
      for (const name of ['pumpkin', 'bat']) {
        expect(names.includes(name), `${name}, ${visit}`).toBe(spooks === true);
      }
      for (const name of ['turkey', 'pie']) {
        expect(names.includes(name), `${name}, ${visit}`).toBe(feast === true);
      }
      for (const name of ['mask', 'banana']) {
        expect(names.includes(name), `${name}, ${visit}`).toBe(pranks === true);
      }
      expect(names.includes('leaf'), visit).toBe(leaves === true);
    }
    expect(PICTURES.filter(({ on }) => !on).length).toBeGreaterThan(15);
  });

  it('has his nightcap on at night, unless there is a hat for that day', () => {
    for (const visit of VISITS) {
      expect(dressedFor(visit, false)).toBe(OUTFITS[visit]);
      const { hat, ...clothes } = dressedFor(visit, true);
      const special = visit !== 'everyday' && visit !== 'fall';
      expect(hat, visit).toBe(special ? OUTFITS[visit].hat : 'nightcap');
      expect({ ...clothes, hat: OUTFITS[visit].hat }).toEqual(OUTFITS[visit]);
      // The same one every time, so that nothing is worked out anew for every frame.
      expect(dressedFor(visit, true)).toBe(dressedFor(visit, true));
    }
  });
});
