/**
 * Hearts for Valentine's Day, and the arrows that Dan shoots: in his hands and on
 * his back (see danBow.ts), and on their way through the sky (see fireworks.ts).
 */

import type { Point } from './fireworks.ts';

const OUTLINE_PARTS = 96;

/** The outline of an upright heart around (0, 0) that is 2 wide, in equal steps. */
const OUTLINE: readonly Point[] = (() => {
  const fine = Array.from({ length: 601 }, (_, i): Point => {
    const angle = (i / 600) * Math.PI * 2;
    const [one, two, three, four] = [1, 2, 3, 4].map((times) => Math.cos(times * angle)) as [
      number,
      number,
      number,
      number,
    ];
    const up = 13 * one - 5 * two - 2 * three - four - 2.5;
    return { x: Math.sin(angle) ** 3, y: -up / 16 };
  });
  const gone = [0];
  fine.slice(1).forEach(({ x, y }, i) => {
    gone.push(gone[i]! + Math.hypot(x - fine[i]!.x, y - fine[i]!.y));
  });
  return Array.from({ length: OUTLINE_PARTS }, (_, i) => {
    const far = (gone.at(-1)! * i) / OUTLINE_PARTS;
    return fine[gone.findIndex((at) => at >= far)]!;
  });
})();

/** A spot on that outline: `part` of the way around it. */
export function heartAt(part: number): Point {
  const at = (((part % 1) + 1) % 1) * OUTLINE_PARTS;
  const [from, to] = [Math.floor(at), Math.floor(at) + 1].map(
    (index) => OUTLINE[index % OUTLINE_PARTS]!,
  ) as [Point, Point];
  const on = at % 1;
  return { x: from.x + (to.x - from.x) * on, y: from.y + (to.y - from.y) * on };
}

/** Whether a spot is inside of that heart. */
export function isInHeart(x: number, y: number): boolean {
  // On the way to the right, its outline is crossed once more than it is on the way out.
  const crossed = OUTLINE.filter((from, index) => {
    const to = OUTLINE[(index + 1) % OUTLINE_PARTS]!;
    if (from.y > y === to.y > y) return false;
    return x < from.x + ((y - from.y) / (to.y - from.y)) * (to.x - from.x);
  });
  return crossed.length % 2 === 1;
}

/** Fill a heart that is `size` wide. It is turned by `angle`: at 0 it is upright, with its tip down. */
export function fillHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size / 2, size / 2);
  ctx.beginPath();
  ctx.moveTo(0, 0.95);
  ctx.bezierCurveTo(-0.5, 0.5, -1, 0.15, -1, -0.32);
  ctx.bezierCurveTo(-1, -0.98, -0.24, -1.06, 0, -0.46);
  ctx.bezierCurveTo(0.24, -1.06, 1, -0.98, 1, -0.32);
  ctx.bezierCurveTo(1, 0.15, 0.5, 0.5, 0, 0.95);
  ctx.fill();
  ctx.restore();
}

const PIXELS = ['.#.#.', '#####', '#####', '.###.', '..#..'];

/** The same out of hard squares of `cell` px, for MS Paint. */
export function fillPixelHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
): void {
  const [left, top] = [Math.round(x / 2) * 2 - 2.5 * cell, Math.round(y / 2) * 2 - 2.5 * cell];
  PIXELS.forEach((line, down) => {
    [...line].forEach((mark, across) => {
      if (mark === '#') ctx.fillRect(left + across * cell, top + down * cell, cell, cell);
    });
  });
}

/** The big heart with Cupid's arrow through it: where all of its sparks go. */
export interface Cupid {
  middle: Point;
  heart: Point[];
  arrow: Point[];
  /** Where the arrow points, and how much bigger than one of Dan's it is on its way there. */
  ahead: Point;
  size: number;
}

/** It goes where the numbers go on other days (see fireworks.ts). `shift` is up to 0.5 either way. */
export function cupidFor(width: number, height: number, shift: () => number): Cupid {
  const half = Math.min((width * 0.9) / 3.8, height * 0.24, 160);
  const middle = { x: width / 2, y: height * 0.37 };
  const at = (x: number, y: number, loose = 0): Point => ({
    x: middle.x + x * half + shift() * loose,
    y: middle.y + y * half + shift() * loose,
  });
  const edge = Math.round((half * 6) / 7);
  const heart = Array.from({ length: edge }, (_, i) => {
    const { x, y } = heartAt(i / edge);
    return at(x, y, 1.5);
  });
  const step = Math.max(6.5, half / 13) / half;
  for (let y = -1; y < 1; y += step) {
    for (let x = -1; x < 1; x += step) {
      if (isInHeart(x * 1.1, y * 1.1)) heart.push(at(x, y, step * half * 0.7));
    }
  }
  const ahead = { x: Math.cos(0.3), y: -Math.sin(0.3) };
  /** This far along the arrow from its middle, and to the side of it. */
  const on = (along: number, aside: number) =>
    at(ahead.x * along - ahead.y * aside, ahead.y * along + ahead.x * aside);
  const arrow: Point[] = [];
  const line = (long: number, spot: (part: number) => Point) => {
    const count = Math.max(2, Math.round((long * half) / 6));
    for (let i = 0; i < count; i++) arrow.push(spot(i / (count - 1)));
  };
  // The heart hides the middle of it.
  line(0.76, (part) => on(-1.8 + 0.76 * part, 0));
  line(0.48, (part) => on(1.02 + 0.48 * part, 0));
  for (const side of [-1, 1]) {
    for (const from of [-1.8, -1.67, -1.54, -1.41]) {
      line(0.24, (part) => on(from - 0.13 * part, side * 0.19 * part));
    }
  }
  for (const size of [0.21, 0.1]) {
    line(size * 5, (part) => {
      const { x, y } = heartAt(part);
      return on(1.7 + y * size, x * size);
    });
  }
  return { middle, heart, arrow, ahead, size: (half * 1.3) / ARROW };
}

/** How long an arrow is, in Dan's own units (see danLooks.ts), and how far its feathers reach along it. */
export const ARROW = 40;
export const FEATHERS = 8.5;
const WOOD = '#d79a56';
const TIP = '#ff3f70';
const TIP_SHADE = '#c01c4c';
const FEATHER = '#ff8fae';
const FEATHER_SHADE = '#e25a82';

/** The feathers at the end of an arrow that points to the right from (0, 0). */
export function drawFeathers(ctx: CanvasRenderingContext2D): void {
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? FEATHER : FEATHER_SHADE;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(-0.4, side * 3.3);
    ctx.lineTo(FEATHERS - 3.6, side * 3.3);
    ctx.lineTo(FEATHERS, 0);
    ctx.fill();
  }
}

/** An arrow with a heart for a tip, that points to the right from (0, 0). */
export function drawArrow(ctx: CanvasRenderingContext2D): void {
  ctx.lineCap = 'round';
  ctx.strokeStyle = WOOD;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ARROW - 5, 0);
  ctx.stroke();
  drawFeathers(ctx);
  ctx.fillStyle = TIP_SHADE;
  fillHeart(ctx, ARROW - 4.4, 0, 10.6, -Math.PI / 2);
  ctx.fillStyle = TIP;
  fillHeart(ctx, ARROW - 4.4, 0, 9, -Math.PI / 2);
}

/** The same in hard squares: from its feathers to its heart, `ahead` being where it points. */
export function drawPixelArrow(
  ctx: CanvasRenderingContext2D,
  { x, y }: Point,
  ahead: Point,
  size: number,
): void {
  const long = ARROW * size;
  const cell = 2 * Math.max(1, Math.round(size * 0.8));
  for (let along = 0; along < long - 3 * cell; along += 1.5 * cell) {
    const feathered = along < FEATHERS * size;
    ctx.fillStyle = feathered ? FEATHER : WOOD;
    const wide = feathered ? 2 * cell : cell;
    ctx.fillRect(
      Math.round((x + ahead.x * along) / 2) * 2 - wide / 2,
      Math.round((y + ahead.y * along) / 2) * 2 - wide / 2,
      wide,
      wide,
    );
  }
  ctx.fillStyle = TIP;
  const tip = long - 2.5 * cell;
  fillPixelHeart(ctx, x + ahead.x * tip, y + ahead.y * tip, cell);
}
