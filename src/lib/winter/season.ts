/**
 * Seasonal touches, by the visitor's own clock and time zone: snow through
 * December and January, and a Santa hat on the logo in December. They start
 * and end at midnight; outside its season each doesn't exist at all.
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

/** Milliseconds until the month turns, in local time: seasons only change then. */
export function msUntilNextMonth(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime() - now.getTime();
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
      timer = setTimeout(check, Math.min(msUntilNextMonth(now), MAX_WAIT_MS));
    };
    check();
    // A laptop waking up in a new month shouldn't still show last month's.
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
