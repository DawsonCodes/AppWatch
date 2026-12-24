/**
 * Seasonal touches, by the visitor's own clock and time zone: snow through
 * December and January, a Santa hat on the logo in December, and fireworks on
 * New Year's Day. They start and end at midnight; outside its season each
 * doesn't exist at all.
 */

import { useEffect, useState } from 'preact/hooks';
import { prefersReducedMotion } from '../motion.ts';
import { readPref, writePref } from '../prefs.ts';

export const SNOW_PREF_KEY = 'appwatch:snow:v1';

const JANUARY = 0;
const DECEMBER = 11;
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
 * Snow is on by default, except for people who ask their system for reduced
 * motion. Either way, a choice made with the button is remembered.
 */
export function initialSnow(): boolean {
  const saved = readPref(SNOW_PREF_KEY);
  if (saved === '1') return true;
  if (saved === '0') return false;
  return !prefersReducedMotion();
}

export function persistSnow(on: boolean): void {
  writePref(SNOW_PREF_KEY, on ? '1' : '0');
}
