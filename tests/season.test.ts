// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ageOf,
  BALLOONS_PREF_KEY,
  easterOf,
  FIREWORKS_PREF_KEY,
  HEARTS_PREF_KEY,
  initialEffect,
  isAprilFools,
  isBirthday,
  isEaster,
  isFallSeason,
  isHalloween,
  isFourthOfJuly,
  isInUnitedStates,
  isHatSeason,
  isNewYearsDay,
  isNight,
  isSnowSeason,
  isThanksgiving,
  isValentinesDay,
  msUntilChange,
  partOfFall,
  persistEffect,
  SNOW_PREF_KEY,
  visitOn,
} from '../src/lib/seasonal/season.ts';
import { isFirstShowing } from '../src/lib/seasonal/digits.ts';
import { calmAir, gustAt, stillAir, stirAir, windAt } from '../src/lib/seasonal/air.ts';
import { flakeCount, makeFlake, stepFlake } from '../src/lib/seasonal/snow.ts';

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
    expect(msUntilChange(new Date(instant))).toBe(30 * 60 * 1000);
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

  it('has leaves from September 22 until it snows, every year and everywhere', () => {
    for (const zone of ['America/Chicago', 'Asia/Tokyo', 'UTC']) {
      process.env.TZ = zone;
      for (const year of [2026, 2027, 2100]) {
        const [first, last] = [new Date(year, 8, 22), new Date(year, 10, 30, 23, 59, 59)];
        expect(isFallSeason(new Date(year, 8, 21, 23, 59, 59))).toBe(false);
        expect(isFallSeason(first)).toBe(true);
        expect(isFallSeason(new Date(year, 9, 1))).toBe(true);
        expect(isFallSeason(last)).toBe(true);
        expect(isFallSeason(new Date(year, 11, 1))).toBe(false);
        expect(isFallSeason(new Date(year, 2, 22))).toBe(false);
        expect(partOfFall(first)).toBe(0);
        expect(partOfFall(new Date(year, 9, 27))).toBeCloseTo(0.5, 2);
        expect(partOfFall(last)).toBeCloseTo(1, 3);
      }
    }
  });

  it('has bats and pumpkins on Halloween only, every year and everywhere', () => {
    for (const zone of ['America/Los_Angeles', 'Europe/London', 'Pacific/Auckland']) {
      process.env.TZ = zone;
      for (const year of [2026, 2027, 2100]) {
        const [first, last] = [new Date(year, 9, 31), new Date(year, 9, 31, 23, 59, 59)];
        for (const now of [first, last]) {
          expect([isHalloween(now), visitOn(now)]).toEqual([true, 'halloween']);
          // The leaves go on falling.
          expect(isFallSeason(now)).toBe(true);
        }
        for (const now of [new Date(year, 9, 30, 23, 59, 59), new Date(year, 10, 1)]) {
          expect([isHalloween(now), visitOn(now)]).toEqual([false, 'fall']);
        }
      }
    }
  });

  it('is April Fools’ Day on April 1, everywhere, and Easter as well now and then', () => {
    for (const zone of ['America/Los_Angeles', 'Europe/London', 'Asia/Kolkata']) {
      process.env.TZ = zone;
      for (const year of [2027, 2028, 2030, 2100]) {
        for (const now of [new Date(year, 3, 1), new Date(year, 3, 1, 23, 59, 59)]) {
          expect([isAprilFools(now), visitOn(now)]).toEqual([true, 'april-fools']);
        }
        for (const now of [new Date(year, 2, 31, 23, 59, 59), new Date(year, 3, 2)]) {
          expect([isAprilFools(now), visitOn(now)]).toEqual([false, 'everyday']);
        }
      }
      for (const year of [2029, 2040]) {
        const now = new Date(year, 3, 1, 12);
        expect([isAprilFools(now), isEaster(now), visitOn(now)]).toEqual([true, true, 'easter']);
      }
    }
  });

  it('is Thanksgiving on the fourth Thursday of November, every year, and only in the US', () => {
    const days = { 2026: 26, 2027: 25, 2028: 23, 2029: 22, 2030: 28, 2100: 25 };
    for (const [year, day] of Object.entries(days).map((both) => both.map(Number))) {
      for (const zone of ['America/New_York', 'America/Los_Angeles', 'Pacific/Honolulu']) {
        process.env.TZ = zone;
        for (const now of [new Date(year!, 10, day), new Date(year!, 10, day, 23, 59, 59)]) {
          expect([isThanksgiving(now), visitOn(now)]).toEqual([true, 'thanksgiving']);
          expect(isFallSeason(now)).toBe(true);
        }
        const around = [new Date(year!, 10, day! - 1, 23, 59, 59), new Date(year!, 10, day! + 1)];
        for (const now of [
          ...around,
          new Date(year!, 10, day! - 7),
          new Date(year!, 10, day! + 7),
        ]) {
          expect(isThanksgiving(now)).toBe(false);
        }
        for (const now of around) expect(visitOn(now)).toBe('fall');
      }
      // Canada has another one, and everyone else goes on with the fall.
      for (const zone of ['America/Toronto', 'Europe/London', 'Asia/Tokyo', 'UTC']) {
        process.env.TZ = zone;
        const now = new Date(year!, 10, day, 12);
        expect([isThanksgiving(now), visitOn(now)]).toEqual([false, 'fall']);
      }
    }
  });

  it("is night from 9 in the evening until 6 in the morning, by the visitor's own clock", () => {
    for (const [hour, minute, night] of [
      ...([
        [0, 0, true],
        [5, 59, true],
        [6, 0, false],
      ] as const),
      ...([
        [12, 0, false],
        [20, 59, false],
        [21, 0, true],
        [23, 59, true],
      ] as const),
    ]) {
      expect(isNight(new Date(2027, 5, 18, hour, minute)), `${hour}:${minute}`).toBe(night);
    }
    // 02:00 UTC: late in the evening in New York, and the middle of the day in Tokyo.
    process.env.TZ = 'America/New_York';
    expect(isNight(new Date('2027-06-18T02:00:00Z'))).toBe(true);
    process.env.TZ = 'Asia/Tokyo';
    expect(isNight(new Date('2027-06-18T02:00:00Z'))).toBe(false);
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

  it("has hearts on Valentine's Day only, every year and everywhere", () => {
    for (const zone of ['America/Chicago', 'Asia/Tokyo', 'UTC']) {
      process.env.TZ = zone;
      for (const year of [2027, 2028, 2100]) {
        expect(isValentinesDay(new Date(year, 1, 13, 23, 59, 59))).toBe(false);
        expect(isValentinesDay(new Date(year, 1, 14))).toBe(true);
        expect(isValentinesDay(new Date(year, 1, 14, 23, 59, 59))).toBe(true);
        expect(isValentinesDay(new Date(year, 1, 15))).toBe(false);
        expect(isValentinesDay(new Date(year, 6, 14))).toBe(false);
        // The snow is long gone by then.
        expect(isSnowSeason(new Date(year, 1, 14))).toBe(false);
      }
    }
  });

  it('works out when Easter is, for every year', () => {
    const dates = [
      '2027-03-28',
      '2028-04-16',
      '2029-04-01',
      '2030-04-21',
      '2031-04-13',
      '2032-03-28',
      '2033-04-17',
      '2034-04-09',
      '2035-03-25',
      '2036-04-13',
      // As early and as late as it gets, and the two exceptions to its rule.
      ...['2285-03-22', '2038-04-25', '1981-04-19', '2049-04-18'],
    ];
    for (const date of dates) {
      const easter = easterOf(Number(date.slice(0, 4)));
      const [month, day] = [easter.getMonth() + 1, easter.getDate()];
      expect([month, day], date).toEqual(date.split('-').slice(1).map(Number));
    }
  });

  it('gets the same dates for Easter as another way to work it out', () => {
    for (let year = 1900; year <= 2500; year++) {
      // The one by Meeus, Jones and Butcher.
      const [a, b, c] = [year % 19, Math.floor(year / 100), year % 100];
      const g = Math.floor((8 * b + 13) / 25);
      const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
      const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
      const m = Math.floor((a + 11 * h + 19 * l) / 433);
      const month = Math.floor((h + l - 7 * m + 90) / 25);
      const day = (h + l - 7 * m + 33 * month + 19) % 32;
      const easter = easterOf(year);
      expect(easter.getDay()).toBe(0);
      expect([easter.getMonth() + 1, easter.getDate()], String(year)).toEqual([month, day]);
    }
  });

  it('has eggs from the Saturday before Easter to the Monday after it, everywhere', () => {
    // In Europe, the clocks change in the night to Easter Sunday 2027.
    for (const zone of ['America/Chicago', 'Asia/Tokyo', 'Europe/Berlin', 'UTC']) {
      process.env.TZ = zone;
      for (const [year, month, sunday] of [
        [2027, 2, 28],
        [2029, 3, 1],
        [2030, 3, 21],
      ] as const) {
        expect(isEaster(new Date(year, month, sunday - 2, 23, 59, 59))).toBe(false);
        expect(isEaster(new Date(year, month, sunday - 1))).toBe(true);
        expect(isEaster(new Date(year, month, sunday, 3))).toBe(true);
        expect(isEaster(new Date(year, month, sunday + 1, 23, 59, 59))).toBe(true);
        expect(isEaster(new Date(year, month, sunday + 2))).toBe(false);
        expect(isEaster(new Date(year + 1, month, sunday))).toBe(false);
      }
    }
  });

  it("has balloons on AppWatch's birthday, every year from its first one on and everywhere", () => {
    // The day that it was made on is no birthday yet.
    expect(isBirthday(new Date(2026, 6, 14, 12))).toBe(false);
    for (const zone of ['America/Chicago', 'Asia/Tokyo', 'UTC']) {
      process.env.TZ = zone;
      for (const [year, age] of [
        [2027, 1],
        [2028, 2],
        [2036, 10],
        [2126, 100],
      ] as const) {
        expect(isBirthday(new Date(year, 6, 13, 23, 59, 59))).toBe(false);
        expect(isBirthday(new Date(year, 6, 14))).toBe(true);
        expect(isBirthday(new Date(year, 6, 14, 23, 59, 59))).toBe(true);
        expect(isBirthday(new Date(year, 6, 15))).toBe(false);
        expect(isBirthday(new Date(year, 1, 14))).toBe(false);
        expect(ageOf(new Date(year, 6, 14))).toBe(age);
      }
    }
  });

  it('has fireworks on the Fourth of July, in the United States only', () => {
    process.env.TZ = 'America/Chicago';
    expect(isFourthOfJuly(new Date(2027, 6, 3, 23, 59, 59))).toBe(false);
    expect(isFourthOfJuly(new Date(2027, 6, 4))).toBe(true);
    expect(isFourthOfJuly(new Date(2027, 6, 4, 23, 59, 59))).toBe(true);
    expect(isFourthOfJuly(new Date(2027, 6, 5))).toBe(false);
    expect(isFourthOfJuly(new Date(2027, 0, 4))).toBe(false);
    for (const zone of ['Europe/London', 'America/Toronto', 'America/Mexico_City', 'UTC']) {
      process.env.TZ = zone;
      expect(isFourthOfJuly(new Date(2027, 6, 4, 12))).toBe(false);
    }
  });

  it('knows the time zones of every state and territory', () => {
    const inside = ['America/New_York', 'America/Phoenix', 'America/Los_Angeles', 'US/Eastern'];
    inside.push('America/Anchorage', 'Pacific/Honolulu', 'America/Indiana/Knox', 'Pacific/Guam');
    inside.push('America/North_Dakota/Center', 'America/Louisville', 'America/Puerto_Rico');
    // Far out in the ocean, and what a computer may call them that has been set up by hand.
    inside.push('Pacific/Midway', 'Pacific/Wake', 'Pacific/Pago_Pago', 'EST5EDT', 'PST8PDT', 'HST');
    for (const zone of inside) expect(isInUnitedStates(zone), zone).toBe(true);
    const outside = ['America/Vancouver', 'America/Tijuana', 'America/Sao_Paulo', 'Asia/Tokyo'];
    outside.push('America/Argentina/Buenos_Aires', 'Pacific/Auckland', 'America/Havana', '');
    for (const zone of outside) expect(isInUnitedStates(zone), zone).toBe(false);
  });

  it('is the same calendar for the next hundred years, also where the clocks change at midnight', () => {
    const zones = ['America/New_York', 'Europe/Berlin', 'Africa/Cairo', 'America/Santiago'];
    for (const zone of [...zones, 'Asia/Beirut', 'Pacific/Kiritimati']) {
      process.env.TZ = zone;
      for (let year = 2027; year <= 2127; year++) {
        const days = new Map<string, string[]>();
        for (let i = 0; new Date(year, 0, 1 + i).getFullYear() === year; i++) {
          // All of a day is the same one.
          const [start, end] = [
            new Date(year, 0, 1 + i),
            new Date(year, 0, 1 + i, 23, 59, 59, 999),
          ];
          const visit = visitOn(start);
          if (visitOn(end) !== visit) throw new Error(`${zone} ${String(start)}`);
          const date = `${start.getMonth() + 1}/${start.getDate()}`;
          days.set(visit, [...(days.get(visit) ?? []), date]);
        }
        const [first, last] = [days.get('easter')!.at(0)!, days.get('easter')!.at(-1)!];
        const sunday = easterOf(year);
        const about = (more: number) => {
          const day = new Date(year, sunday.getMonth(), sunday.getDate() + more);
          return `${day.getMonth() + 1}/${day.getDate()}`;
        };
        expect([first, last]).toEqual([about(-1), about(1)]);
        expect(days.get('easter')).toHaveLength(3);
        expect(days.get('new-year')).toEqual(['1/1']);
        expect(days.get('winter')).toHaveLength(30);
        expect(days.get('winter')!.at(-1)).toBe('1/31');
        expect(days.get('december')).toHaveLength(31);
        expect(days.get('valentines')).toEqual(['2/14']);
        expect(days.get('birthday')).toEqual(['7/14']);
        expect(days.get('halloween')).toEqual(['10/31']);
        // Dan is a bunny when Easter is on that day, too.
        const taken = days.get('easter')!.includes('4/1');
        expect(days.get('april-fools')).toEqual(taken ? undefined : ['4/1']);
        const inUS = zone === 'America/New_York';
        expect(days.get('fall')).toHaveLength(inUS ? 68 : 69);
        expect(days.get('thanksgiving')?.length).toBe(inUS ? 1 : undefined);
        expect([days.get('fall')!.at(0), days.get('fall')!.at(-1)]).toEqual(['9/22', '11/30']);
        expect(days.get('fourth-of-july')).toEqual(
          zone === 'America/New_York' ? ['7/4'] : undefined,
        );
      }
    }
  });

  it('counts down to when something can change: midnight, dawn and dusk', () => {
    expect(msUntilChange(new Date(2026, 11, 31, 23, 59, 0))).toBe(60_000);
    expect(msUntilChange(new Date(2027, 0, 1, 23, 0, 0))).toBe(3_600_000);
    expect(msUntilChange(new Date(2027, 0, 1))).toBe(6 * 3_600_000);
    expect(msUntilChange(new Date(2027, 0, 1, 6, 0, 0))).toBe(15 * 3_600_000);
    expect(msUntilChange(new Date(2027, 0, 1, 20, 59, 59))).toBe(1000);
    expect(msUntilChange(new Date(2027, 0, 1, 21, 0, 0))).toBe(3 * 3_600_000);
  });

  it('never waits for nothing, also where the clocks change', () => {
    for (const zone of ['America/New_York', 'Europe/Berlin', 'America/Santiago', 'Africa/Cairo']) {
      process.env.TZ = zone;
      for (let half = 0; half < 2 * 24 * 366; half++) {
        const wait = msUntilChange(new Date(Date.UTC(2028, 0, 1, 0, 30 * half)));
        if (!(wait > 0 && wait <= 17 * 3_600_000)) throw new Error(`${zone} ${half} ${wait}`);
      }
    }
  });
});

describe('the snow preference', () => {
  const motion = (reduced: boolean) =>
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced, media: query }));
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('is on by default, and off for people who ask for reduced motion', () => {
    motion(false);
    expect(initialEffect(SNOW_PREF_KEY)).toBe(true);
    motion(true);
    expect(initialEffect(SNOW_PREF_KEY)).toBe(false);
  });

  it('remembers the button', () => {
    motion(false);
    persistEffect(SNOW_PREF_KEY, false);
    expect(localStorage.getItem(SNOW_PREF_KEY)).toBe('0');
    expect(initialEffect(SNOW_PREF_KEY)).toBe(false);
    // Turning off the snow doesn't turn off the hearts, or the fireworks and balloons in July.
    expect(initialEffect(HEARTS_PREF_KEY)).toBe(true);
    expect(initialEffect(BALLOONS_PREF_KEY)).toBe(true);
    expect(initialEffect(FIREWORKS_PREF_KEY)).toBe(true);
    motion(true);
    persistEffect(SNOW_PREF_KEY, true);
    expect(initialEffect(SNOW_PREF_KEY)).toBe(true);
  });
});

describe('the number in fireworks', () => {
  it('shows once per visit, also after a reload', () => {
    sessionStorage.clear();
    expect(isFirstShowing('new-year 2027')).toBe(true);
    expect(isFirstShowing('new-year 2027')).toBe(false);
    expect(isFirstShowing('valentines 2027')).toBe(true);
    expect(isFirstShowing('fourth-of-july 251')).toBe(true);
    // A reloaded page only has the storage to go by.
    sessionStorage.setItem('appwatch:fireworks-shown:v1', 'new-year 2028');
    expect(isFirstShowing('new-year 2028')).toBe(false);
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
