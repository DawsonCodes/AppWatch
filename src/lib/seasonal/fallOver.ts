/**
 * The first time that someone opens the page on April Fools' Day, it falls over: it hangs upside
 * down for a moment, and then swings the right way up again. Nothing in it changes, and whoever
 * does anything in the meantime gets it back at once.
 */

import { eased, prefersReducedMotion } from '../motion.ts';
import { readPref, writePref } from '../prefs.ts';

const FELL_KEY = 'appwatch:fell-over:v1';

/** Whether it still has to do that this year. */
export const mayFallOver = (now: Date): boolean =>
  !prefersReducedMotion() && readPref(FELL_KEY) !== String(now.getFullYear());

const FALLS_MS = 4900;
/** Where it is after how much of that time, in degrees, and how it gets on from there. */
const FALL: readonly (readonly [part: number, turned: number, easing: string])[] = [
  // It creaks first.
  [0, 0, 'ease-out'],
  [0.03, 1.1, 'ease-in-out'],
  [0.07, -0.8, 'ease-in-out'],
  [0.11, 0.5, 'linear'],
  [0.17, 2.6, 'cubic-bezier(0.6, 0, 0.85, 0.4)'],
  [0.35, 180, 'ease-out'],
  [0.395, 168, 'ease-in'],
  [0.44, 180, 'ease-out'],
  [0.47, 176, 'ease-in'],
  [0.5, 180, 'linear'],
  // Upside down. And up again.
  [0.71, 180, 'ease-in-out'],
  [0.76, 173, 'cubic-bezier(0.5, 0, 0.3, 1)'],
  [0.91, 367, 'ease-in-out'],
  [0.955, 357, 'ease-in-out'],
  [0.985, 361, 'ease-in-out'],
  [1, 360, 'linear'],
];

const HURRIES_MS = 260;

/** Resolves once it is the right way up again. */
export function fallOver(page: HTMLElement, year: number): Promise<void> {
  const frame = page.parentElement!;
  // Around the middle of what someone sees of it.
  const { left, top } = page.getBoundingClientRect();
  const [x, y] = [window.innerWidth / 2 - left, window.innerHeight / 2 - top];
  page.style.transformOrigin = `${x.toFixed(0)}px ${y.toFixed(0)}px`;
  frame.classList.add('is-falling');
  writePref(FELL_KEY, String(year));
  const listening = new AbortController();
  let falls = page.animate(
    FALL.map(([offset, turned, easing]) => ({
      ...{ offset, rotate: `${turned}deg` },
      easing: eased(easing, 7),
    })),
    { duration: FALLS_MS },
  );

  return new Promise((resolve) => {
    const isOver = () => {
      listening.abort();
      frame.classList.remove('is-falling');
      page.style.transformOrigin = '';
      resolve();
    };
    const hurry = () => {
      listening.abort();
      const turned = parseFloat(getComputedStyle(page).rotate) || 0;
      falls.onfinish = null;
      falls.cancel();
      falls = page.animate(
        [{ rotate: `${turned}deg` }, { rotate: `${turned > 180 ? 360 : 0}deg` }],
        { duration: HURRIES_MS, easing: eased('ease-out', 5) },
      );
      falls.onfinish = isOver;
    };
    falls.onfinish = isOver;
    for (const name of ['pointerdown', 'wheel', 'touchmove', 'keydown', 'resize'] as const) {
      window.addEventListener(name, hurry, { passive: true, signal: listening.signal });
    }
  });
}
