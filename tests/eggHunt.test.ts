// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { paintingTime, strokeAt } from '../src/lib/seasonal/danEggs.ts';
import { EGG_LOOKS, GOLDEN } from '../src/lib/seasonal/eggs.ts';
import {
  doneTip,
  eggAt,
  find,
  growsAt,
  hasMore,
  hide,
  hideAll,
  HUNT_KEY,
  huntTips,
  isOver,
  keepUp,
  nextHeld,
  readHunt,
  saveHunt,
  startHunt,
} from '../src/lib/seasonal/eggHunt.ts';
import type { Hunt } from '../src/lib/seasonal/eggHunt.ts';
import { grow, randomFor } from '../src/lib/seasonal/grass.ts';
import { steadyRandom } from './danWorld.ts';

const APPS = Array.from({ length: 160 }, (_, i) => `app-${i}`);
const SEEDS = Array.from({ length: 40 }, (_, i) => i * 37 + 1);
const huntFor = (seed: number, apps = APPS) => startHunt(2027, apps, 1, steadyRandom(seed));
const placesOf = ({ eggs }: Hunt) => eggs.map(({ place }) => place);
/** Where the cards of these places are in the list. */
const indexesOf = (places: readonly string[]) =>
  places.filter((place) => place.startsWith('card:')).map((place) => APPS.indexOf(place.slice(5)));
/** With the first ones found, up to so many that are left. */
const almostDone = (hunt: Hunt, left: number) =>
  hunt.eggs.slice(0, hunt.eggs.length - left).reduce((now, { look }) => find(now, look), hunt);

beforeEach(() => localStorage.clear());

describe('An egg hunt', () => {
  it('has twelve eggs, each with its own look and in its own place', () => {
    for (const seed of SEEDS) {
      const hunt = huntFor(seed);
      const looks = hunt.eggs.map(({ look }) => look);
      expect([...looks].sort((a, b) => a - b)).toEqual([...EGG_LOOKS.keys()]);
      expect(new Set(placesOf(hunt)).size).toBe(12);
      const others = placesOf(hunt).filter((place) => !place.startsWith('card:'));
      expect(others.map((place) => place.split(':')[0])).toEqual([
        ...['search', 'footer', 'day', 'app', 'golden'],
      ]);
      expect(eggAt(hunt, 'golden')!.look).toBe(GOLDEN);
      expect(eggAt(hunt, 'card:nowhere')).toBeNull();
      // Seven on the cards, one in every part of the list that people get to see.
      const cards = indexesOf(placesOf(hunt));
      expect(cards.map((index) => Math.floor(index / 8))).toEqual([0, 1, 2, 3, 4, 5, 6]);
    }
  });

  it('is another one for everyone', () => {
    const all = SEEDS.map((seed) => JSON.stringify(huntFor(seed).eggs));
    expect(new Set(all).size).toBe(SEEDS.length);
    expect(huntFor(5)).toEqual(huntFor(5));
  });

  it('has a place for each egg that Dan still has with him', () => {
    for (const seed of SEEDS) {
      let hunt = huntFor(seed);
      const held = hunt.eggs.filter((egg) => egg.held);
      expect(held).toHaveLength(3);
      for (const { place } of held) {
        expect(eggAt(hunt, place)).toBeNull();
        expect(growsAt(hunt, place)).toBe(true);
      }
      // There is some grass near the top of the list without one.
      const free = hunt.grass.filter((place) => !placesOf(hunt).includes(place));
      expect(indexesOf(free).filter((index) => index < 14)).toHaveLength(3);
      const [first, second] = held;
      expect(nextHeld(hunt)).toBe(first);
      hunt = hide(hunt, first!.look, free[0]!);
      expect(eggAt(hunt, free[0]!)!.look).toBe(first!.look);
      expect(eggAt(hunt, first!.place)).toBeNull();
      // Where another one was meant to be: they swap.
      const last = nextHeld(hide(hunt, second!.look, second!.place))!;
      hunt = hide(hunt, second!.look, last.place);
      expect(eggAt(hunt, last.place)!.look).toBe(second!.look);
      expect(nextHeld(hunt)).toEqual({ ...last, place: second!.place });
      // He can't hide the same one twice.
      expect(hide(hunt, second!.look, 'search')).toBe(hunt);
      expect(new Set(placesOf(hunt)).size).toBe(12);
    }
  });

  it('works without him', () => {
    const hunt = hideAll(huntFor(3));
    expect(nextHeld(hunt)).toBeNull();
    for (const { look, place } of hunt.eggs) expect(eggAt(hunt, place)!.look).toBe(look);
    expect(hideAll(hunt)).toBe(hunt);
  });

  it('is over when the last one is found', () => {
    let hunt = hideAll(huntFor(8));
    for (const [index, { look, place }] of hunt.eggs.entries()) {
      expect([isOver(hunt), hasMore(hunt)]).toEqual([false, true]);
      hunt = find(hunt, look);
      expect(hunt.found).toHaveLength(index + 1);
      expect(eggAt(hunt, place)).toBeNull();
      // The grass stays, and nobody finds the same one again.
      expect(place === 'golden' || growsAt(hunt, place)).toBe(true);
      expect(find(hunt, look)).toBe(hunt);
    }
    expect([isOver(hunt), hasMore(hunt)]).toEqual([true, false]);
  });

  it('waits for Dan when he has the only ones that are left', () => {
    const hunt = huntFor(8);
    const others = hunt.eggs.filter(({ held }) => !held);
    const now = others.reduce((so, { look }) => find(so, look), hunt);
    expect([isOver(now), hasMore(now)]).toEqual([false, false]);
    expect(hasMore(hide(now, nextHeld(now)!.look, 'card:app-9'))).toBe(true);
  });

  it('puts an egg somewhere else when its app is gone', () => {
    const hunt = hideAll(huntFor(21));
    const [first, second] = hunt.eggs;
    const found = find(hunt, second!.look);
    const apps = APPS.filter((key) => ![first, second].some((egg) => egg!.place.endsWith(key)));
    const now = keepUp(found, apps);
    const place = now.eggs[0]!.place;
    expect(place).not.toBe(first!.place);
    expect(apps.map((key) => `card:${key}`)).toContain(place);
    expect(hunt.eggs.some((egg) => egg.place === place)).toBe(false);
    expect(eggAt(now, place)!.look).toBe(first!.look);
    // It doesn't matter any more where the other one was.
    expect(now.eggs.slice(1)).toEqual(found.eggs.slice(1));
    expect(keepUp(now, apps)).toBe(now);
  });

  it('is smaller when there are only a few apps, and can be won all the same', () => {
    for (const [count, eggs] of [
      [0, 5],
      [1, 6],
      [3, 8],
      [7, 12],
    ] as const) {
      let hunt = hideAll(huntFor(4, APPS.slice(0, count)));
      expect(new Set(placesOf(hunt)).size).toBe(eggs);
      expect(Math.max(-1, ...indexesOf(placesOf(hunt)))).toBeLessThan(count);
      for (const { look } of hunt.eggs) hunt = find(hunt, look);
      expect(isOver(hunt)).toBe(true);
    }
  });

  it('goes on where someone has left it, but not in the next year', () => {
    expect(readHunt(2027)).toBeNull();
    const hunt = find(huntFor(6), 4);
    saveHunt(hunt);
    expect(readHunt(2027)).toEqual(hunt);
    expect(readHunt(2028)).toBeNull();
  });

  it('starts over when what is saved makes no sense', () => {
    const good = huntFor(6);
    const [egg, ...others] = good.eggs;
    for (const bad of [
      ...['', 'null', '7', '[]', '{}', 'nonsense'],
      ...[
        { ...good, eggs: [] },
        { ...good, found: [99] },
        { ...good, seed: 7 },
      ].map((it) => JSON.stringify(it)),
      JSON.stringify({ ...good, eggs: [{ ...egg, look: -1 }, ...others] }),
      JSON.stringify({ ...good, eggs: [null, ...others] }),
    ]) {
      localStorage.setItem(HUNT_KEY, bad);
      expect(readHunt(2027), bad).toBeNull();
    }
  });
});

describe('What Dan says about the eggs', () => {
  const textsOf = (hunt: Hunt) => huntTips(hunt).map(({ text }) => text);

  it('is what he is doing, until someone has found the first one', () => {
    const hunt = huntFor(9);
    expect(textsOf(hunt)).toEqual(['I’m hiding 12 eggs today. Can you find them all?']);
    const texts = textsOf(find(hunt, eggAt(hunt, 'search')!.look));
    expect(texts).toHaveLength(3);
    expect(texts.join()).not.toContain('12');
  });

  it('is where to look for what is left', () => {
    const hunt = huntFor(9);
    const only = (kind: string) => {
      const others = hunt.eggs.filter(({ place }) => place.split(':')[0] !== kind);
      return huntTips(others.reduce((now, { look }) => find(now, look), hunt)).map(({ at }) => at);
    };
    expect(only('day')).toEqual([expect.stringContaining('#/updates')]);
    expect(only('app')).toEqual(['.card__link']);
    expect(only('footer')).toEqual(['.site-footer']);
    expect(only('golden')).toEqual(['.search']);
    expect(only('search')).toEqual([]);
    // The hint for the golden one comes late.
    expect(textsOf(almostDone(hunt, 5)).join()).not.toContain('golden');
    expect(textsOf(almostDone(hunt, 4)).join()).toContain('golden');
  });

  it('is how to go on after the last one', () => {
    const hunt = almostDone(huntFor(9), 0);
    expect(doneTip(hunt).text).toBe('All 12! You’re good at this.');
    expect(textsOf(hunt)).toEqual(['Turn the eggs off and on again, and I’ll hide new ones.']);
  });

  it('is said again in the next round, and in the next year', () => {
    const ids = [startHunt(2027, APPS), startHunt(2027, APPS, 2), startHunt(2028, APPS)].flatMap(
      (hunt) => {
        const some = find(hunt, hunt.eggs[0]!.look);
        const over = almostDone(hunt, 0);
        return [hunt, some, almostDone(hunt, 4), over].flatMap(huntTips).concat(doneTip(over));
      },
    );
    // Each of them has the same three hints at two times.
    const apart = new Set(ids.map(({ id }) => id));
    expect(apart.size).toBe(3 * 7);
  });
});

describe('The grass', () => {
  it('grows wherever an egg may be, and in a few other places', () => {
    const hunt = huntFor(12);
    for (const place of [...hunt.grass, ...placesOf(hunt)]) expect(growsAt(hunt, place)).toBe(true);
    const cards = APPS.filter((key) => growsAt(hunt, `card:${key}`)).length;
    expect(cards).toBeGreaterThan(APPS.length * 0.1);
    expect(cards).toBeLessThan(APPS.length * 0.4);
  });

  it('looks the same every time at its place, and has room for an egg', () => {
    for (let i = 0; i < 80; i++) {
      const [wide, high] = i % 4 ? [54, 20] : [190, 34];
      const patch = grow(randomFor(`seed|card:${i}`), wide!, high!);
      expect(grow(randomFor(`seed|card:${i}`), wide!, high!)).toEqual(patch);
      const { x, deep, angle } = patch.egg;
      // All of its width is there, and most of its height.
      expect(x).toBeGreaterThan(8);
      expect(x).toBeLessThan(wide! - 8);
      expect(deep).toBeGreaterThan(0);
      expect(deep).toBeLessThan(11);
      expect(Math.abs(angle)).toBeLessThan(30);
      for (const flower of patch.flowers) {
        expect(flower.x).toBeGreaterThan(0);
        expect(flower.x).toBeLessThan(wide!);
      }
    }
  });
});

describe('Painting an egg', () => {
  it('takes one color after the other, and never lifts the brush off the egg for long', () => {
    for (const look of EGG_LOOKS) {
      const time = paintingTime(look);
      expect(time).toBeGreaterThan(1.5);
      expect(time).toBeLessThan(6);
      const colors: string[] = [];
      let before = strokeAt(look, 0);
      for (let at = 0; at <= time; at += 1 / 60) {
        const now = strokeAt(look, at);
        if (now.index >= colors.length) colors.push(now.color);
        expect(Math.abs(now.x)).toBeLessThan(14);
        expect(Math.abs(now.y)).toBeLessThan(11);
        // Not even from one color to the next.
        expect(Math.hypot(now.x - before.x, now.y - before.y), String(at)).toBeLessThan(9);
        before = now;
      }
      expect(colors).toEqual([look.base, ...look.marks.map(({ color }) => color)]);
    }
  });
});
