/** How rockets fly, for the show (see fireworks.ts) and for Dan's launcher (see dan.ts). */

import type { Point } from './fireworks.ts';

/**
 * How much faster than on average a rocket rises when it leaves. One that is
 * fired by hand flies straighter, and goes off while it is still on its way up.
 */
export const steepness = (whole = false) => (whole ? 1.3 : 2);

/** The angle above level, in radians, at which a rocket fired by hand leaves to get there. */
export function angleOfFire(from: Point, to: Point): number {
  return Math.atan2((from.y - to.y) * steepness(true), Math.abs(to.x - from.x));
}
