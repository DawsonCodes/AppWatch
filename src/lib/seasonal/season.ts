/**
 * Seasonal touches, by the visitor's own clock and time zone: falling leaves from the
 * first day of the fall, bats and pumpkins on Halloween, snow through December and January,
 * a Santa hat on the logo in December, hearts on Valentine's Day, pranks on April Fools' Day,
 * hidden eggs at Easter,
 * balloons on AppWatch's birthday, fireworks on New Year's Day, and in the United States also
 * on the Fourth of July, and a turkey on Thanksgiving.
 * They start and end at midnight; outside its season each doesn't exist at all.
 * Dan is here every day, and joins in.
 */

import { useEffect, useState } from 'preact/hooks';
import { prefersReducedMotion } from '../motion.ts';
import { readPref, writePref } from '../prefs.ts';
import type { Visit } from './danLooks.ts';

/** Where the header button's choice is remembered, for each thing that it turns on and off. */
export const SNOW_PREF_KEY = 'appwatch:snow:v1';
export const LEAVES_PREF_KEY = 'appwatch:leaves:v1';
export const HALLOWEEN_PREF_KEY = 'appwatch:halloween:v1';
export const THANKSGIVING_PREF_KEY = 'appwatch:thanksgiving:v1';
export const HEARTS_PREF_KEY = 'appwatch:hearts:v1';
export const PRANKS_PREF_KEY = 'appwatch:pranks:v1';
export const EGGS_PREF_KEY = 'appwatch:eggs:v1';
export const FIREWORKS_PREF_KEY = 'appwatch:fireworks:v1';
export const BALLOONS_PREF_KEY = 'appwatch:balloons:v1';
export const DAN_PREF_KEY = 'appwatch:dan:v1';

const JANUARY = 0;
const FEBRUARY = 1;
const MARCH = 2;
const APRIL = 3;
const JULY = 6;
const SEPTEMBER = 8;
const OCTOBER = 9;
const NOVEMBER = 10;
const DECEMBER = 11;
const THURSDAY = 4;
/** The fall starts on this day of September, or a day later in some years. */
const EQUINOX = 22;
/** AppWatch was made on July 14 of this year. */
const MADE_IN = 2026;
/** Timers are unreliable over long sleeps, so re-check at least this often. */
const MAX_WAIT_MS = 60 * 60 * 1000;

export function isSnowSeason(now: Date): boolean {
  return now.getMonth() === DECEMBER || now.getMonth() === JANUARY;
}

export function isHatSeason(now: Date): boolean {
  return now.getMonth() === DECEMBER;
}

/** From the first day of the fall until it snows. */
export function isFallSeason(now: Date): boolean {
  const month = now.getMonth();
  return month > SEPTEMBER ? month < DECEMBER : month === SEPTEMBER && now.getDate() >= EQUINOX;
}

/** How much of that is over, from 0 to 1. */
export function partOfFall(now: Date): number {
  const [from, to] = [
    new Date(now.getFullYear(), SEPTEMBER, EQUINOX).getTime(),
    new Date(now.getFullYear(), DECEMBER, 1).getTime(),
  ];
  return Math.min(1, Math.max(0, (now.getTime() - from) / (to - from)));
}

/** The last day of October, in the middle of the fall. */
export function isHalloween(now: Date): boolean {
  return now.getMonth() === OCTOBER && now.getDate() === 31;
}

export function isNewYearsDay(now: Date): boolean {
  return now.getMonth() === JANUARY && now.getDate() === 1;
}

export function isValentinesDay(now: Date): boolean {
  return now.getMonth() === FEBRUARY && now.getDate() === 14;
}

/** The first of April. It is Easter Sunday now and then, as in 2029. */
export function isAprilFools(now: Date): boolean {
  return now.getMonth() === APRIL && now.getDate() === 1;
}

/**
 * Easter Sunday, in any year of our calendar: the first Sunday after the first full moon of
 * spring. That moon goes by the tables of the churches, not by the sky, so it can be worked
 * out (this is Lichtenberg's version of Gauss's formula).
 */
export function easterOf(year: number): Date {
  const century = Math.floor(year / 100);
  /** The moon is back on the same dates after 19 years. */
  const cycle = year % 19;
  // Except for the leap days that three out of four centuries leave out, and as it is a bit fast.
  const shift = 15 + Math.floor((3 * century + 3) / 4) - Math.floor((8 * century + 13) / 25);
  const late = (19 * cycle + shift) % 30;
  const fullMoon = 21 + late - Math.floor((late + Math.floor(cycle / 11)) / 29);
  const weekday = new Date(year, MARCH, fullMoon).getDay();
  return new Date(year, MARCH, fullMoon + 7 - weekday);
}

/** From the Saturday before it to Easter Monday. */
export function isEaster(now: Date): boolean {
  const sunday = easterOf(now.getFullYear());
  return [-1, 0, 1].some((days) => {
    const day = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + days);
    return day.toDateString() === now.toDateString();
  });
}

/** Time zones used in the United States, its states and territories. */
const US_ZONES = new Set(
  [
    ...['New_York', 'Detroit', 'Chicago', 'Menominee', 'Denver', 'Boise', 'Phoenix', 'Los_Angeles'],
    ...['Anchorage', 'Juneau', 'Sitka', 'Metlakatla', 'Yakutat', 'Nome', 'Adak'],
    // Older names, which some browsers still give.
    ...['Indianapolis', 'Fort_Wayne', 'Knox_IN', 'Louisville', 'Shiprock', 'Atka'],
    ...['Puerto_Rico', 'St_Thomas', 'Virgin'],
  ].map((city) => `America/${city}`),
);
for (const island of ['Honolulu', 'Johnston', 'Guam', 'Saipan', 'Pago_Pago', 'Samoa']) {
  US_ZONES.add(`Pacific/${island}`);
}
for (const other of ['Pacific/Midway', 'Pacific/Wake', 'Navajo', 'HST', 'MST']) US_ZONES.add(other);
for (const clock of ['EST5EDT', 'CST6CDT', 'MST7MDT', 'PST8PDT']) US_ZONES.add(clock);
const US_AREAS = /^(US|America\/(Indiana|Kentucky|North_Dakota))\//;

/**
 * Whether a time zone is one of the United States'. That tells where someone
 * is without asking for their location, and without it leaving the browser.
 */
export function isInUnitedStates(zone = new Intl.DateTimeFormat().resolvedOptions().timeZone) {
  return US_ZONES.has(zone) || US_AREAS.test(zone);
}

export function isFourthOfJuly(now: Date): boolean {
  return now.getMonth() === JULY && now.getDate() === 4 && isInUnitedStates();
}

/** The fourth Thursday of November, in the United States. */
export function isThanksgiving(now: Date): boolean {
  if (now.getMonth() !== NOVEMBER || now.getDay() !== THURSDAY) return false;
  return Math.ceil(now.getDate() / 7) === 4 && isInUnitedStates();
}

/** How old AppWatch is after its birthday this year. */
export function ageOf(now: Date): number {
  return now.getFullYear() - MADE_IN;
}

/** The day it was made on doesn't count: there is no birthday without a candle. */
export function isBirthday(now: Date): boolean {
  return now.getMonth() === JULY && now.getDate() === 14 && ageOf(now) > 0;
}

/**
 * What day it is for Dan. Apart from those with snow or leaves, only Easter and April Fools' Day
 * can fall on the same date. He is a bunny then, but there are still pranks.
 */
export function visitOn(now: Date): Visit {
  if (isNewYearsDay(now)) return 'new-year';
  if (isHatSeason(now)) return 'december';
  if (isSnowSeason(now)) return 'winter';
  if (isValentinesDay(now)) return 'valentines';
  if (isEaster(now)) return 'easter';
  if (isAprilFools(now)) return 'april-fools';
  if (isFourthOfJuly(now)) return 'fourth-of-july';
  if (isHalloween(now)) return 'halloween';
  if (isThanksgiving(now)) return 'thanksgiving';
  if (isFallSeason(now)) return 'fall';
  return isBirthday(now) ? 'birthday' : 'everyday';
}

/** By the clock of whoever is looking, it is dark from 9 in the evening until 6 in the morning. */
const DAWN = 6;
const DUSK = 21;

export function isNight(now: Date): boolean {
  return now.getHours() < DAWN || now.getHours() >= DUSK;
}

/** Milliseconds until something may change, in local time: at midnight, or when the night starts or ends. */
export function msUntilChange(now: Date): number {
  const hour = [DAWN, DUSK, 24].find((next) => next > now.getHours())!;
  const then = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour);
  return then.getTime() - now.getTime();
}

/** Whether a season is on right now, or which one it is. It also changes on an open page. */
export function useSeason<T extends boolean | string>(find: (now: Date) => T): T {
  const [season, setSeason] = useState<T>(() => find(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      const now = new Date();
      setSeason(() => find(now));
      timer = setTimeout(check, Math.min(msUntilChange(now), MAX_WAIT_MS));
    };
    check();
    // A laptop waking up on another day shouldn't still show the last one's.
    document.addEventListener('visibilitychange', check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [find]);
  return season;
}

/**
 * Snow, leaves, bats, the turkey, hearts, pranks, balloons, fireworks and Dan are on by default, except for
 * people who ask their system for reduced motion. Either way, a choice made with the button is remembered.
 */
export function initialEffect(prefKey: string): boolean {
  const saved = readPref(prefKey);
  if (saved === '1') return true;
  if (saved === '0') return false;
  return !prefersReducedMotion();
}

export function persistEffect(prefKey: string, on: boolean): void {
  writePref(prefKey, on ? '1' : '0');
}
