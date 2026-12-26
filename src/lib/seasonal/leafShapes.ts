/**
 * What the leaves of the fall look like: in the air and on the page (see leaves.ts), in
 * Dan's hands (see danLeaves.ts), and on the button in the header.
 */

import { mix } from './drawing.ts';
import { trace } from './shapes.ts';
import type { Shape } from './shapes.ts';

export interface LeafKind {
  /** Around its middle, about 2 wide, with its stem down. */
  outline: Shape;
  /** Where its veins go from one to the next. The first one is in the middle, down to the end of its stem. */
  veins: readonly (readonly (readonly [x: number, y: number])[])[];
}

/** The same on both sides, from its tip down to its stem. */
const mirrored = (half: Shape): Shape => {
  const back = half
    .slice(1)
    .map((to, i) => {
      const from = half[i]!.slice(-2);
      const handles = to.length > 2 ? [to[2]!, to[3]!, to[0]!, to[1]!] : [];
      return [...handles, ...from].map((value, j) => (j % 2 ? value : -value));
    })
    .reverse();
  return [...half, ...back];
};

const MAPLE: LeafKind = {
  outline: mirrored([
    [0, -1.12],
    [0.13, -0.78],
    [0.34, -0.86],
    [0.27, -0.4],
    [0.5, -0.62],
    [0.6, -0.46],
    [1.02, -0.5],
    [0.88, -0.22],
    [1.04, -0.08],
    [0.62, 0.2],
    [0.66, 0.44],
    [0.06, 0.4],
  ]),
  veins: [
    [
      [0, -0.86],
      [0, 0.4],
      [0.07, 1.02],
    ],
    [
      [0.76, -0.34],
      [0, 0.34],
      [-0.76, -0.34],
    ],
  ],
};

const OAK: LeafKind = {
  outline: mirrored([
    [0, -1.16],
    [0.2, -1.16, 0.32, -1, 0.26, -0.82],
    [0.36, -0.72, 0.54, -0.7, 0.54, -0.5],
    [0.54, -0.34, 0.38, -0.34, 0.32, -0.26],
    [0.46, -0.16, 0.66, -0.12, 0.64, 0.1],
    [0.62, 0.28, 0.42, 0.24, 0.32, 0.3],
    [0.36, 0.42, 0.44, 0.48, 0.38, 0.6],
    [0.3, 0.74, 0.12, 0.7, 0, 0.8],
  ]),
  veins: [
    [
      [0, -0.9],
      [0, 0.76],
      [-0.06, 1.12],
    ],
    [
      [0.38, -0.5],
      [0, -0.2],
      [-0.38, -0.5],
    ],
    [
      [0.44, 0.06],
      [0, 0.34],
      [-0.44, 0.06],
    ],
  ],
};

const BEECH: LeafKind = {
  outline: mirrored([
    [0, -1.14],
    [0.3, -0.8, 0.66, -0.4, 0.62, 0.02],
    [0.58, 0.42, 0.28, 0.66, 0, 0.76],
  ]),
  veins: [
    [
      [0, -0.94],
      [0, 0.74],
      [0.05, 1.14],
    ],
    [
      [0.4, -0.36],
      [0, 0],
      [-0.4, -0.36],
    ],
    [
      [0.42, 0.08],
      [0, 0.4],
      [-0.42, 0.08],
    ],
  ],
};

export const LEAF_KINDS: readonly LeafKind[] = [MAPLE, OAK, BEECH];
export const MAPLE_OUTLINE = MAPLE.outline;

export interface Tint {
  /** The side that we see when it lies there, its veins and its edge, and its other side. */
  face: string;
  edge: string;
  back: string;
}

/** From the first ones, which are still green, to the last ones. */
export const TINTS: readonly Tint[] = [
  { face: '#8fa63a', edge: '#5f7222', back: '#b3c073' },
  { face: '#f0b429', edge: '#b57a0c', back: '#f7d27c' },
  { face: '#f08a24', edge: '#b4560d', back: '#f7b26c' },
  { face: '#dd5426', edge: '#96300f', back: '#ec8f67' },
  { face: '#b8322a', edge: '#7a1a18', back: '#d3716a' },
  { face: '#96592b', edge: '#623615', back: '#bd8a5c' },
];

/** How many there are of each of them, at the start of the fall and at its end. */
const MOSTLY = [
  [3, 3.4, 2, 1, 0.3, 0.3],
  [0.1, 1.8, 2.6, 2.6, 1.8, 2.4],
] as const;

/** One of the tints. `late` goes from 0 to 1 over the fall. */
export function tintFor(late: number, random: () => number): number {
  const weights = TINTS.map((_, i) => mix(MOSTLY[0][i]!, MOSTLY[1][i]!, late));
  let left = random() * weights.reduce((sum, one) => sum + one, 0);
  const found = weights.findIndex((weight) => (left -= weight) <= 0);
  return found < 0 ? 1 : found;
}

/** A leaf around (0, 0) that is about 2 wide, with its stem down. We see its `back` when it is turned over. */
export function drawLeaf(
  ctx: CanvasRenderingContext2D,
  kind: number,
  tint: number,
  back = false,
): void {
  const [{ outline, veins }, { face, edge, back: other }] = [
    LEAF_KINDS[kind % LEAF_KINDS.length]!,
    TINTS[tint % TINTS.length]!,
  ];
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  trace(ctx, outline);
  ctx.fillStyle = back ? other : face;
  ctx.strokeStyle = back ? face : edge;
  ctx.fill();
  ctx.lineWidth = 0.11;
  ctx.stroke();
  veins.forEach((line, i) => {
    ctx.beginPath();
    line.forEach(([x, y], j) => (j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.lineWidth = i === 0 ? 0.13 : 0.08;
    ctx.stroke();
  });
  ctx.restore();
}
