import { afterEach, describe, expect, it, vi } from 'vitest';
import { cardsWithPumpkins, FACES, pumpkinsAt, pumpkinTips } from '../src/lib/seasonal/pumpkins.ts';

const APPS = Array.from({ length: 80 }, (_, i) => `app-${i}`);
const SEEDS = Array.from({ length: 60 }, (_, i) => `visitor-${i}`);
const at = (seed: string, place: string) => pumpkinsAt(seed, place, cardsWithPumpkins(seed, APPS));

afterEach(() => void vi.useRealTimers());

describe('The pumpkins', () => {
  it('are on a few of the first cards for everyone, and on one in nine after that', () => {
    for (const seed of SEEDS) {
      const cards = cardsWithPumpkins(seed, APPS);
      const places = [...cards].map((app) => APPS.indexOf(app));
      expect(places.filter((place) => place < 3)).toHaveLength(1);
      expect(places.filter((place) => place < 18)).toHaveLength(4);
      expect(places.filter((place) => place >= 18 && place < 27)).toHaveLength(1);
      expect(cards.size).toBeLessThan(13);
    }
  });

  it('are somewhere else for everyone, but stay where they are', () => {
    const all = new Set(SEEDS.map((seed) => [...cardsWithPumpkins(seed, APPS)].join()));
    expect(all.size).toBeGreaterThan(55);
    for (const seed of SEEDS) expect(at(seed, 'search')).toEqual(at(seed, 'search'));
  });

  it('are fine with any number of apps', () => {
    expect(cardsWithPumpkins('a', []).size).toBe(0);
    for (const count of [1, 2, 4, 19]) {
      const some = APPS.slice(0, count);
      const cards = cardsWithPumpkins('a', some);
      expect(cards.size).toBeGreaterThan(0);
      for (const app of cards) expect(some).toContain(app);
    }
  });

  it('stand on the search box, in a group at the bottom, and only on the cards that have one', () => {
    for (const seed of SEEDS) {
      const cards = cardsWithPumpkins(seed, APPS);
      expect(at(seed, 'search')).toHaveLength(1);
      expect(at(seed, 'footer')).toHaveLength(3);
      for (const app of APPS) expect(at(seed, `card:${app}`)).toHaveLength(cards.has(app) ? 1 : 0);
    }
    // Some of the days in the updates have one.
    const days = SEEDS.filter((seed) => at(seed, 'day:2027-10-30').length > 0).length;
    expect(days).toBeGreaterThan(10);
    expect(days).toBeLessThan(40);
  });

  it('each have a name of their own, a face, and room to the left and right', () => {
    const faces = new Set<number>();
    for (const seed of SEEDS) {
      const all = ['search', 'footer', 'app:notes'].flatMap((place) => at(seed, place));
      expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
      for (const { left, face, lean, size } of all) {
        faces.add(face);
        expect(FACES[face]).toBeDefined();
        expect(Math.abs(lean)).toBeLessThanOrEqual(5);
        expect(size).toBeGreaterThan(0.9);
        if (!left.endsWith('%')) continue;
        expect(parseFloat(left)).toBeGreaterThanOrEqual(10);
        expect(parseFloat(left)).toBeLessThanOrEqual(78);
      }
    }
    expect(faces.size).toBe(FACES.length);
  });

  it('are explained by Dan until someone has lit one, once a year', () => {
    vi.useFakeTimers({ now: new Date(2027, 9, 31) });
    const [tip] = pumpkinTips(0);
    expect(tip!.text).toBe('Press a pumpkin to light it!');
    expect(pumpkinTips(1)).toEqual([]);
    vi.setSystemTime(new Date(2028, 9, 31));
    expect(pumpkinTips(0)[0]!.id).not.toBe(tip!.id);
  });
});
