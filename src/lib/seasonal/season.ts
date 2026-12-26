/**
 * Seasonal touches, by the visitor's own clock and time zone: snow through
 * December and January, a Santa hat on the logo in December, hearts on
 * Valentine's Day, balloons on AppWatch's birthday, and fireworks on New Year's
 * Day and, in the United States, on the Fourth of July. They start and end at
 * midnight; outside its season each doesn't exist at all. Dan is here every day,
 * and joins in.
 */

import { useEffect, useState } from 'preact/hooks';
import { prefersReducedMotion } from '../motion.ts';
import { readPref, writePref } from '../prefs.ts';

/** Where the header button's choice is remembered, for each thing that it turns on and off. */
export const SNOW_PREF_KEY = 'appwatch:snow:v1';
export const HEARTS_PREF_KEY = 'appwatch:hearts:v1';
export const FIREWORKS_PREF_KEY = 'appwatch:fireworks:v1';
export const BALLOONS_PREF_KEY = 'appwatch:balloons:v1';
export const DAN_PREF_KEY = 'appwatch:dan:v1';

const JANUARY = 0;
const FEBRUARY = 1;
const JULY = 6;
const DECEMBER = 11;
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

export function isNewYearsDay(now: Date): boolean {
  return now.getMonth() === JANUARY && now.getDate() === 1;
}

export function isValentinesDay(now: Date): boolean {
  return now.getMonth() === FEBRUARY && now.getDate() === 14;
}

/** Time zones used in the United States, its states and territories. */
const US_ZONES = new Set(
  [
    ...['New_York', 'Detroit', 'Chicago', 'Menominee', 'Denver', 'Boise', 'Phoenix', 'Los_Angeles'],
    ...['Anchorage', 'Juneau', 'Sitka', 'Metlakatla', 'Yakutat', 'Nome', 'Adak'],
    // Older names, which some browsers still give.
    ...['Indianapolis', 'Fort_Wayne', 'Knox_IN', 'Louisville', 'Shiprock', 'Atka'],
    ...['Puerto_Rico', 'St_Thomas'],
  ].map((city) => `America/${city}`),
);
for (const island of ['Honolulu', 'Johnston', 'Guam', 'Saipan', 'Pago_Pago']) {
  US_ZONES.add(`Pacific/${island}`);
}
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

/** How old AppWatch is after its birthday this year. */
export function ageOf(now: Date): number {
  return now.getFullYear() - MADE_IN;
}

/** The day it was made on doesn't count: there is no birthday without a candle. */
export function isBirthday(now: Date): boolean {
  return now.getMonth() === JULY && now.getDate() === 14 && ageOf(now) > 0;
}

/** Milliseconds until midnight, in local time: seasons only change then. */
export function msUntilMidnight(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
}

/** Whether a season is on right now; flips at midnight on an open page. */
export function useSeason(isOn: (now: Date) => boolean): boolean {
  const [on, setOn] = useState(() => isOn(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      const now = new Date();
      setOn(isOn(now));
      timer = setTimeout(check, Math.min(msUntilMidnight(now), MAX_WAIT_MS));
    };
    check();
    // A laptop waking up on another day shouldn't still show the last one's.
    document.addEventListener('visibilitychange', check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [isOn]);
  return on;
}

/**
 * Snow, hearts, balloons, fireworks and Dan are on by default, except for people who ask
 * their system for reduced motion. Either way, a choice made with the button is remembered.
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
