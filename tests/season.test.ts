// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  initialSnow,
  isHatSeason,
  isNewYearsDay,
  isSnowSeason,
  msUntilMidnight,
  persistSnow,
  SNOW_PREF_KEY,
} from '../src/lib/winter/season.ts';
import {
  calmAir,
  flakeCount,
  gustAt,
  makeFlake,
  stepFlake,
  stillAir,
  stirAir,
  windAt,
} from '../src/lib/winter/snow.ts';

describe('snow season', () => {
  const zone = process.env.TZ;
  afterEach(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  it('runs from December 1 to midnight on February 1, local time', () => {
    expect(isSnowSeason(new Date(2026, 10, 30, 23, 59, 59))).toBe(false);
    expect(isSnowSeason(new Date(2026, 11, 1, 0, 0, 0))).toBe(true);
    expect(isSnowSeason(new Date(2027, 0, 1, 0, 0, 0))).toBe(true);
    expect(isSnowSeason(new Date(2027, 0, 31, 23, 59, 59))).toBe(true);
    expect(isSnowSeason(new Date(2027, 1, 1, 0, 0, 0))).toBe(false);
    expect(isSnowSeason(new Date(2027, 6, 4))).toBe(false);
  });

  it("follows the visitor's own time zone", () => {
    // 04:30 UTC on February 1: still January 31 in New York, long over in Tokyo.
    const instant = '2027-02-01T04:30:00Z';
    process.env.TZ = 'America/New_York';
    expect(isSnowSeason(new Date(instant))).toBe(true);
    expect(msUntilMidnight(new Date(instant))).toBe(30 * 60 * 1000);
    process.env.TZ = 'Asia/Tokyo';
    expect(isSnowSeason(new Date(instant))).toBe(false);
    // And Tokyo starts first: 15:00 UTC on November 30 is midnight there.
    expect(isSnowSeason(new Date('2026-11-30T15:00:00Z'))).toBe(true);
    process.env.TZ = 'America/New_York';
    expect(isSnowSeason(new Date('2026-11-30T15:00:00Z'))).toBe(false);
  });

  it('has the Santa hat in December only', () => {
    expect(isHatSeason(new Date(2026, 10, 30, 23, 59, 59))).toBe(false);
    expect(isHatSeason(new Date(2026, 11, 1))).toBe(true);
    expect(isHatSeason(new Date(2026, 11, 31, 23, 59, 59))).toBe(true);
    expect(isHatSeason(new Date(2027, 0, 1))).toBe(false);
  });

  it("has fireworks on New Year's Day only, every year", () => {
    for (const year of [2027, 2028, 2029, 2030, 2100]) {
      expect(isNewYearsDay(new Date(year - 1, 11, 31, 23, 59, 59))).toBe(false);
      expect(isNewYearsDay(new Date(year, 0, 1))).toBe(true);
      expect(isNewYearsDay(new Date(year, 0, 1, 23, 59, 59))).toBe(true);
      expect(isNewYearsDay(new Date(year, 0, 2))).toBe(false);
      expect(isNewYearsDay(new Date(year, 6, 1))).toBe(false);
    }
  });

  it('counts down to midnight, when seasons can change', () => {
    expect(msUntilMidnight(new Date(2026, 11, 31, 23, 59, 0))).toBe(60_000);
    expect(msUntilMidnight(new Date(2027, 0, 1, 23, 0, 0))).toBe(3_600_000);
  });
});

describe('the snow preference', () => {
  const motion = (reduced: boolean) =>
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced, media: query }));
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('is on by default, and off for people who ask for reduced motion', () => {
    motion(false);
    expect(initialSnow()).toBe(true);
    motion(true);
    expect(initialSnow()).toBe(false);
  });

  it('remembers the button', () => {
    motion(false);
    persistSnow(false);
    expect(localStorage.getItem(SNOW_PREF_KEY)).toBe('0');
    expect(initialSnow()).toBe(false);
    motion(true);
    persistSnow(true);
    expect(initialSnow()).toBe(true);
  });
});

describe('flakes', () => {
  it('scale with the screen, within limits', () => {
    expect(flakeCount(320, 480)).toBe(70);
    expect(flakeCount(1280, 800)).toBeGreaterThan(flakeCount(390, 844));
    expect(flakeCount(7680, 4320)).toBe(420);
  });

  it('fall, and wrap around instead of leaving', () => {
    const flake = { ...makeFlake(400, 300, () => 0.5), y: 100 };
    stepFlake(flake, 0.05, 400, 300);
    expect(flake.y).toBeGreaterThan(100);
    for (let i = 0; i < 20_000; i++) {
      stepFlake(flake, 0.05, 400, 300);
      expect(flake.x).toBeGreaterThanOrEqual(-17);
      expect(flake.x).toBeLessThanOrEqual(417);
      expect(flake.y).toBeLessThanOrEqual(317);
    }
  });

  it('are carried by a moving pointer nearby, then settle', () => {
    const air = stillAir(0);
    stirAir(air, 100, 100, 1000); // first sight of the pointer: no breeze yet
    expect(air.breezes).toHaveLength(0);
    stirAir(air, 110, 100, 16); // barely moved
    expect(air.breezes).toHaveLength(0);
    stirAir(air, 140, 100, 16);
    expect(air.breezes).toHaveLength(1);
    const at = (x: number) => ({ ...makeFlake(900, 300, () => 0.5), x, y: 100 });
    const [near, far] = [at(160), at(600)];
    stepFlake(near, 0.05, 900, 300, air);
    stepFlake(far, 0.05, 900, 300, air);
    expect(near.pushX).toBeGreaterThan(20);
    expect(far.pushX).toBe(0);
    for (let i = 0; i < 100; i++) {
      calmAir(air, 0.05);
      stepFlake(near, 0.05, 900, 300, air);
    }
    expect(air.breezes).toHaveLength(0);
    expect(Math.abs(near.pushX)).toBeLessThan(0.5);
  });

  it('never blow away, however hard the pointer is thrown', () => {
    const air = stillAir();
    const flake = { ...makeFlake(400, 300, () => 0.5), x: 200, y: 150 };
    stirAir(air, 200, 150, 1000);
    for (let i = 0; i < 400; i++) {
      stirAir(air, (i * 170) % 400, (i * 130) % 300, 1);
      stepFlake(flake, 0.05, 400, 300, air);
      expect(Math.hypot(flake.pushX, flake.pushY)).toBeLessThan(200);
      expect(flake.y).toBeGreaterThanOrEqual(-16);
      expect(flake.x).toBeGreaterThanOrEqual(-17);
      expect(flake.x).toBeLessThanOrEqual(417);
    }
    expect(air.breezes.length).toBeLessThan(30);
  });

  it('are joined by gusts that follow the wind and pause in between', () => {
    const seconds = Array.from({ length: 600 }, (_, i) => i / 2);
    expect(seconds.some((second) => Math.abs(gustAt(second)) === 0)).toBe(true);
    expect(seconds.some((second) => Math.abs(gustAt(second)) > 40)).toBe(true);
    for (const second of seconds) expect(gustAt(second) * windAt(second)).toBeGreaterThanOrEqual(0);
  });

  it('drift in a wind that turns, but stays light', () => {
    const winds = Array.from({ length: 600 }, (_, second) => windAt(second));
    expect(Math.min(...winds)).toBeLessThan(0);
    expect(Math.max(...winds)).toBeGreaterThan(0);
    expect(Math.max(...winds.map(Math.abs))).toBeLessThan(20);
  });
});
