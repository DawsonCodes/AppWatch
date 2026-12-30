/** The hats that the logo gets, on the page (see Icons.tsx) and in Dan's hands (see danHats.ts). */

import type { Shape } from './shapes.ts';

export type LogoHatKind = 'santa' | 'ears' | 'top' | 'party' | 'witch' | 'turkey' | 'beanie';

/** Where the middle of its brim is on the logo, which is 32 wide, how far it is tipped, and how big it is. */
export const ON_LOGO: Record<LogoHatKind, { x: number; y: number; tilt: number; size: number }> = {
  santa: { x: 8.5, y: 3.5, tilt: -20, size: 0.91 },
  party: { x: 8.4, y: 3.4, tilt: -20, size: 0.84 },
  top: { x: 8.7, y: 3.6, tilt: -20, size: 0.8 },
  witch: { x: 8.9, y: 4.1, tilt: -18, size: 0.74 },
  turkey: { x: 8.9, y: 4, tilt: -18, size: 0.8 },
  beanie: { x: 8.7, y: 3.7, tilt: -19, size: 0.84 },
  // Behind its ring, which hides their roots.
  ears: { x: 15.4, y: 1.7, tilt: 0, size: 1 },
};

interface Ear {
  x: number;
  tilt: number;
  wide: number;
  high: number;
  fur: Shape;
  inside: Shape;
}
export const EAR_COLORS = { fur: '#ffe2ec', edge: '#dd8fb0', inside: '#ff93ba' };
/** Bunny ears without a hat: one stands up, the other one hangs over. */
export const LOGO_EARS: readonly Ear[] = [
  {
    ...{ x: -5.4, tilt: -13, wide: 1.12, high: 1 },
    fur: [
      [-1.9, 0],
      [-2, -3.6, -3.3, -6.4, -3.2, -10.1],
      [-3, -14.2, -1.7, -17, 0, -17],
      [1.7, -17, 3, -14.2, 3.2, -10.1],
      [3.3, -6.4, 2, -3.6, 1.9, 0],
    ],
    inside: [
      [-1, 0],
      [-1.1, -3.8, -1.8, -6.7, -1.7, -9.9],
      [-1.6, -12.6, -0.9, -14.5, 0, -15],
      [0.9, -14.5, 1.6, -12.6, 1.7, -9.9],
      [1.8, -6.7, 1.1, -3.8, 1, 0],
    ],
  },
  {
    ...{ x: 5.4, tilt: 9, wide: 1.08, high: 1.08 },
    fur: [
      [-1.9, 0],
      [-2, -3, -2.9, -5.6, -2.3, -8.2],
      [-1.4, -11.8, 1.8, -13, 5.2, -11.9],
      [8.6, -10.7, 11.2, -7.7, 10.9, -5.6],
      [10.7, -3.9, 8.2, -4.3, 6.5, -5],
      [4.5, -5.8, 3.2, -6.3, 2.6, -4.9],
      [2.1, -3.4, 2, -1.6, 1.9, 0],
    ],
    inside: [
      [-1, 0],
      [-1, -2.8, -1.6, -5.4, -1, -7.7],
      [-0.3, -10.3, 2, -11.1, 4.7, -10.2],
      [7.2, -9.3, 9, -7.4, 9.4, -5.7],
      [7.6, -5.8, 6.1, -6.9, 4.4, -7.3],
      [2.9, -7.6, 1.8, -7, 1.4, -5.6],
      [1.1, -4, 1.1, -1.8, 1, 0],
    ],
  },
];
