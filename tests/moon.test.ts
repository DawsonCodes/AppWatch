import { describe, expect, it } from 'vitest';
import { litShape, moonAt, seesItFromTheSouth } from '../src/lib/seasonal/moon.ts';

const HOUR = 3_600_000;

/** When it is as bright, or as dark, as it gets around that time, in hours from it. */
function offBy(at: string, full: boolean): number {
  const time = Date.parse(at);
  let [best, found] = [-1, 0];
  for (let hours = -36; hours <= 36; hours += 0.25) {
    const { lit } = moonAt(new Date(time + hours * HOUR));
    const much = full ? lit : 1 - lit;
    if (much > best) [best, found] = [much, hours];
  }
  return found;
}

describe('The moon', () => {
  it('is new at eclipses of the sun', () => {
    for (const at of [
      ...['1999-08-11T11:03Z', '2017-08-21T18:26Z', '2024-04-08T18:17Z', '2026-08-12T17:46Z'],
      ...['2027-08-02T10:07Z', '2028-07-22T02:56Z', '2030-06-01T06:28Z', '2045-08-12T17:41Z'],
    ]) {
      expect(moonAt(new Date(at)).lit, at).toBeLessThan(0.002);
      expect(Math.abs(offBy(at, false)), at).toBeLessThan(2);
      expect(moonAt(new Date(Date.parse(at) - 48 * HOUR)).grows).toBe(false);
      expect(moonAt(new Date(Date.parse(at) + 48 * HOUR)).grows).toBe(true);
    }
  });

  it('is full at eclipses of the moon', () => {
    for (const at of [
      ...['2018-01-31T13:30Z', '2025-03-14T06:59Z', '2026-03-03T11:34Z', '2028-12-31T16:52Z'],
      ...['2029-06-26T03:22Z', '2029-12-20T22:42Z'],
    ]) {
      expect(moonAt(new Date(at)).lit, at).toBeGreaterThan(0.998);
      expect(Math.abs(offBy(at, true)), at).toBeLessThan(2);
      expect(moonAt(new Date(Date.parse(at) - 48 * HOUR)).grows).toBe(true);
      expect(moonAt(new Date(Date.parse(at) + 48 * HOUR)).grows).toBe(false);
    }
  });

  it('takes about 29 and a half days from one new moon to the next, for a hundred years', () => {
    const news: number[] = [];
    let before = moonAt(new Date(Date.UTC(2027, 0, 1))).grows;
    for (let time = Date.UTC(2027, 0, 1); time < Date.UTC(2127, 0, 1); time += 3 * HOUR) {
      const { grows, lit } = moonAt(new Date(time));
      if (grows && !before) {
        expect(lit).toBeLessThan(0.01);
        news.push(time);
      }
      before = grows;
    }
    expect(news.length).toBe(1237);
    for (let i = 1; i < news.length; i++) {
      const days = (news[i]! - news[i - 1]!) / 24 / HOUR;
      expect(days).toBeGreaterThan(29);
      expect(days).toBeLessThan(30.1);
    }
  });

  it('is drawn with its light on the side where it is', () => {
    // The two arcs: around the lit side, and back along where the light ends.
    const arcs = (lit: number, grows: boolean) =>
      /^M0 -10A10 10 0 0 (\d) 0 10A([\d.]+) 10 0 0 (\d) 0 -10Z$/
        .exec(litShape({ lit, grows }, 10))!
        .slice(1)
        .map(Number);
    // Growing: a small part on the right, then half of it, then nearly all of it.
    expect(arcs(0.1, true)).toEqual([1, 8, 0]);
    expect(arcs(0.5, true)[1]).toBe(0);
    expect(arcs(0.9, true)).toEqual([1, 8, 1]);
    expect(arcs(1, true)).toEqual([1, 10, 1]);
    // And then it gets less from there.
    expect(arcs(0.9, false)).toEqual([0, 8, 0]);
    expect(arcs(0.1, false)).toEqual([0, 8, 1]);
  });

  it('is upside down in the south of the world', () => {
    for (const zone of [
      ...['Australia/Sydney', 'Pacific/Auckland', 'America/Sao_Paulo', 'Africa/Johannesburg'],
      ...['America/Argentina/Buenos_Aires', 'America/Santiago', 'America/Lima'],
    ]) {
      expect(seesItFromTheSouth(zone), zone).toBe(true);
    }
    for (const zone of ['America/New_York', 'Europe/Berlin', 'Asia/Tokyo', 'UTC', 'Africa/Cairo']) {
      expect(seesItFromTheSouth(zone), zone).toBe(false);
    }
  });
});
