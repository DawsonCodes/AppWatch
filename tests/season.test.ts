// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  initialSnow,
  isSnowSeason,
  msUntilSeasonChange,
  persistSnow,
  SNOW_PREF_KEY,
} from '../src/lib/season.ts';
import { flakeCount, makeFlake, stepFlake } from '../src/lib/snow.ts';

describe('snow season', () => {
  const zone = process.env.TZ;
  afterEach(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  it('runs from December 1 to midnight on January 1, local time', () => {
    expect(isSnowSeason(new Date(2026, 10, 30, 23, 59, 59))).toBe(false);
    expect(isSnowSeason(new Date(2026, 11, 1, 0, 0, 0))).toBe(true);
    expect(isSnowSeason(new Date(2026, 11, 31, 23, 59, 59))).toBe(true);
    expect(isSnowSeason(new Date(2027, 0, 1, 0, 0, 0))).toBe(false);
    expect(isSnowSeason(new Date(2027, 6, 4))).toBe(false);
  });

  it("follows the visitor's own time zone", () => {
    // 04:30 UTC on January 1: still New Year's Eve in New York, long over in Tokyo.
    const instant = '2027-01-01T04:30:00Z';
    process.env.TZ = 'America/New_York';
    expect(isSnowSeason(new Date(instant))).toBe(true);
    expect(msUntilSeasonChange(new Date(instant))).toBe(30 * 60 * 1000);
    process.env.TZ = 'Asia/Tokyo';
    expect(isSnowSeason(new Date(instant))).toBe(false);
    // And Tokyo starts first: 15:00 UTC on November 30 is midnight there.
    expect(isSnowSeason(new Date('2026-11-30T15:00:00Z'))).toBe(true);
    process.env.TZ = 'America/New_York';
    expect(isSnowSeason(new Date('2026-11-30T15:00:00Z'))).toBe(false);
  });

  it('counts down to the next start or end', () => {
    expect(msUntilSeasonChange(new Date(2026, 11, 31, 23, 59, 0))).toBe(60_000);
    expect(msUntilSeasonChange(new Date(2026, 10, 30, 23, 0, 0))).toBe(3_600_000);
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
    expect(flakeCount(320, 480)).toBe(36);
    expect(flakeCount(1280, 800)).toBeGreaterThan(flakeCount(390, 844));
    expect(flakeCount(7680, 4320)).toBe(190);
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
});
