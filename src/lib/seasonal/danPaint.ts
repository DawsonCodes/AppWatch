/**
 * Dan as a painter, in the MS Paint theme only: how he paints a picture (see danPictures.ts)
 * with the colors at the bottom of the page, and the wall that it ends up on. That wall is
 * behind the words of the footer, and also gets the drops and the prints of his soles.
 *
 * Everything on it is in px from its upper left corner, and made of big, hard pixels.
 */

import type { PaintColor } from '../paintColors.ts';
import { colorOf } from './danPictures.ts';
import type { Picture } from './danPictures.ts';
import { circle, during, limb } from './drawing.ts';
import type { Spot } from './drawing.ts';
import type { Point } from './fireworks.ts';

/** How long his brush is from his hand to its tip, in his units. */
export const BRUSH = 16;
/** It paints this many columns at a time, and this many squares in a second. */
const BROAD = 2;
const PAINTS = 44;
/** To the next spot it goes faster than that. */
const HURRIES = 1.7;
/** Getting to the picture, and some more paint. */
export const STARTS_S = 0.5;
const LOADS_S = 0.66;
/** For a simple one he takes his time. */
const LEAST_S = 2.6;

/** One dab of the brush. */
interface Dab {
  at: number;
  /** Where the tip of it is, in squares from the upper left corner of the picture. */
  x: number;
  y: number;
  color: PaintColor;
  /** The squares that get that color, by their place in the picture. */
  squares: readonly number[];
}

/** All of what his brush does for a picture. */
export interface Strokes {
  columns: number;
  rows: number;
  dabs: readonly Dab[];
  seconds: number;
}

/**
 * How to paint a picture: one color after the other, up and down and on to the next columns,
 * from the side that he is on (`from` is -1 for the left). His first color goes on without
 * leaving out what gets another one later, like the eyes in a face.
 */
export function strokesFor({ rows }: Picture, main: PaintColor, from: number): Strokes {
  const [columns, height] = [rows[0]!.length, rows.length];
  const letterAt = (x: number, y: number) => rows[y]?.[x] ?? '.';
  const count = new Map<string, number>();
  for (const letter of rows.join('')) {
    if (letter !== '.') count.set(letter, (count.get(letter) ?? 0) + 1);
  }
  // His own color first, and then the one that there is the most of.
  const letters = [...count.keys()].sort(
    (a, b) => Number(b === 'X') - Number(a === 'X') || count.get(b)! - count.get(a)!,
  );
  const dabs: Dab[] = [];
  let time = STARTS_S;
  for (const [index, letter] of letters.entries()) {
    if (index > 0) time += LOADS_S;
    const color = colorOf(letter, main);
    let down = true;
    let last: Dab | null = null;
    for (let step = 0; step < columns; step += BROAD) {
      const pair = [step, step + 1]
        .filter((one) => one < columns)
        .map((one) => (from < 0 ? one : columns - 1 - one));
      const paints = (x: number, y: number) => letterAt(x, y) === letter;
      const has = Array.from({ length: height }, (_, y) => pair.some((x) => paints(x, y)));
      const [top, bottom] = [has.indexOf(true), has.lastIndexOf(true)];
      if (top < 0) continue;
      const along = Array.from({ length: bottom - top + 1 }, (_, y) => top + y);
      for (const y of down ? along : along.reverse()) {
        const squares = pair
          .filter((x) => (letter === 'X' ? letterAt(x, y) !== '.' : paints(x, y)))
          .map((x) => y * columns + x);
        const spot = { x: (pair[0]! + pair.at(-1)! + 1) / 2, y: y + 0.5 };
        if (last) {
          const far = Math.hypot(spot.x - last.x, spot.y - last.y);
          time += far / PAINTS / (far > 2.3 ? HURRIES : 1);
        }
        last = { at: time, ...spot, color, squares };
        dabs.push(last);
      }
      down = !down;
    }
  }
  const slower = Math.max(1, (LEAST_S - STARTS_S) / (time - STARTS_S));
  for (const dab of dabs) dab.at = STARTS_S + (dab.at - STARTS_S) * slower;
  return { columns, rows: height, dabs, seconds: Math.max(LEAST_S, time) };
}

/** Where the tip of his brush is after that time, its color, and how much he is getting more paint. */
export function brushAt(
  { dabs }: Strokes,
  time: number,
): Point & { color: PaintColor; loads: number } {
  const after = dabs.findIndex(({ at }) => at > time);
  const next = after < 0 ? dabs.at(-1)! : dabs[after]!;
  const before = after < 0 ? next : (dabs[after - 1] ?? next);
  const long = next.at - before.at;
  const part = long > 0 ? Math.min(1, Math.max(0, (time - before.at) / long)) : 1;
  const { x, y } = before;
  return {
    x: x + (next.x - x) * part,
    y: y + (next.y - y) * part,
    color: part < 0.5 ? before.color : next.color,
    // Over to the paint, and back again.
    loads: before.color === next.color ? 0 : during(Math.min(part, 1 - part), 0, 0.42),
  };
}

// ------------------------------------------------------------------ The wall

/** A picture on the wall, as far as he has got with it. */
export interface Painted {
  left: number;
  top: number;
  /** How big its squares are, in px. */
  square: number;
  columns: number;
  rows: number;
  /** The color of every square, from the upper left corner on. */
  squares: (PaintColor | null)[];
  /** Seconds since he was done with it, or null while he isn't. */
  age: number | null;
}

interface Drop extends Point {
  vx: number;
  vy: number;
  size: number;
  color: PaintColor;
}

/** A bit of paint on what he walks on. */
interface Print extends Point {
  wide: number;
  color: PaintColor;
  age: number;
}

/** A picture stays this long, and falls apart in this time. */
const STAYS_S = 95;
const GOES_S = 1.4;
const MOST_PICTURES = 5;
const PRINT_S = 14;
const DRIES_S = 1.2;
const MOST_PRINTS = 60;
const MOST_DROPS = 80;
const DROP_GRAVITY = 620;
/** The ground that he stands on is this far from the lower end of it. */
const GROUND = 4;

export interface Paper {
  /** How big it is. Another size takes everything off it. */
  fit(width: number, height: number): void;
  readonly width: number;
  readonly height: number;
  readonly pictures: readonly Painted[];
  /** An empty spot for a picture. */
  start(
    spot: Pick<Painted, 'left' | 'top' | 'square'>,
    size: Pick<Strokes, 'columns' | 'rows'>,
  ): Painted;
  /** He is done with it, or has given up on it. */
  finish(picture: Painted): void;
  /** Make room. */
  takeOff(picture: Painted): void;
  /** Drops fly up from there, and land at the bottom of the page. */
  splash(at: Point, color: PaintColor, count: number): void;
  print(at: Point, wide: number, color: PaintColor): void;
  step(seconds: number): void;
  /** Gives false if nothing on it has changed. */
  draw(ctx: CanvasRenderingContext2D): boolean;
  clear(): void;
}

export function createPaper(random: () => number = Math.random): Paper {
  let [width, height] = [0, 0];
  let pictures: Painted[] = [];
  let drops: Drop[] = [];
  let prints: Print[] = [];
  let changed = true;
  const between = (low: number, high: number) => low + random() * (high - low);
  /** When each square goes, as a share of that time: always the same for the same one. */
  const goesAt = (index: number) => ((index * 7919) % 101) / 101;

  return {
    fit(wide, high) {
      if (wide === width && high === height) return;
      [width, height] = [wide, high];
      this.clear();
    },
    get width() {
      return width;
    },
    get height() {
      return height;
    },
    get pictures() {
      return pictures;
    },
    start(spot, { columns, rows }) {
      const squares = new Array<PaintColor | null>(columns * rows).fill(null);
      const picture: Painted = { ...spot, columns, rows, squares, age: null };
      pictures.push(picture);
      const old = pictures.filter(({ age }) => age !== null && age < STAYS_S);
      if (old.length >= MOST_PICTURES) old[0]!.age = STAYS_S;
      return picture;
    },
    finish(picture) {
      picture.age ??= picture.squares.some((square) => square !== null) ? 0 : STAYS_S;
    },
    takeOff(picture) {
      picture.age = Math.max(picture.age ?? 0, STAYS_S);
    },
    splash({ x, y }, color, count) {
      for (let i = 0; i < count && drops.length < MOST_DROPS; i++) {
        const way = i % 2 === 0 ? 1 : -1;
        drops.push({
          ...{ x: x + way * between(0, 5), y },
          ...{ vx: way * between(14, 105), vy: -between(60, 215) },
          ...{ size: random() < 0.4 ? 3 : 2, color },
        });
      }
    },
    print({ x, y }, wide, color) {
      // Not one on top of the other.
      prints = prints.filter((one) => Math.abs(one.x - x) > wide * 0.6 || Math.abs(one.y - y) > 3);
      prints.push({ x, y, wide, color, age: 0 });
      if (prints.length > MOST_PRINTS) prints.shift();
      changed = true;
    },
    step(seconds) {
      for (const drop of drops) {
        drop.vy += DROP_GRAVITY * seconds;
        drop.x += drop.vx * seconds;
        drop.y += drop.vy * seconds;
        if (drop.y < height - GROUND) continue;
        this.print({ x: drop.x, y: height - GROUND }, drop.size + 1, drop.color);
        prints.at(-1)!.age = PRINT_S - DRIES_S - between(0.5, 3);
      }
      if (drops.length > 0) changed = true;
      drops = drops.filter(({ y }) => y < height - GROUND);
      for (const print of prints) print.age += seconds;
      if (prints.some(({ age }) => age > PRINT_S - DRIES_S)) changed = true;
      prints = prints.filter(({ age }) => age < PRINT_S);
      for (const picture of pictures) if (picture.age !== null) picture.age += seconds;
      if (pictures.some(({ age }) => age === null || age > STAYS_S)) changed = true;
      pictures = pictures.filter(({ age }) => age === null || age < STAYS_S + GOES_S);
    },
    draw(ctx) {
      if (!changed) return false;
      changed = false;
      ctx.clearRect(0, 0, width, height);
      for (const { left, top, square, columns, squares, age } of pictures) {
        const gone = age === null ? -1 : (age - STAYS_S) / GOES_S;
        squares.forEach((color, index) => {
          if (!color || goesAt(index) < gone) return;
          ctx.fillStyle = color;
          const [x, y] = [index % columns, Math.floor(index / columns)];
          ctx.fillRect(left + x * square, top + y * square, square, square);
        });
      }
      for (const { x, y, wide, color, age } of prints) {
        const left = Math.min(1, (PRINT_S - age) / DRIES_S);
        const long = Math.max(1, Math.round(wide * left));
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x - long / 2), Math.round(y) - 1, long, 2);
      }
      for (const { x, y, size, color } of drops) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y), size, size);
      }
      return true;
    },
    clear() {
      [pictures, drops, prints] = [[], [], []];
      changed = true;
    },
  };
}

// ------------------------------------------------------------------ In his hands

const [WOOD, WOOD_SHADE] = ['#d9a05b', '#8f5f2a'];

/** From his hand to its tip. A bit of it sticks out on the other side of his hand. */
export function drawBrush(
  ctx: CanvasRenderingContext2D,
  hand: Point,
  tip: Point,
  color: PaintColor | null,
  grown: number,
): void {
  const [dx, dy] = [tip.x - hand.x, tip.y - hand.y];
  const on = (far: number): Spot => [hand.x + dx * far * grown, hand.y + dy * far * grown];
  limb(ctx, WOOD_SHADE, 3 * grown, on(-0.55), on(0.62));
  limb(ctx, '#c9ced6', 4.2 * grown, on(0.5), on(0.68));
  limb(ctx, '#3a3f47', 5 * grown, on(0.76), on(0.86));
  limb(ctx, color ?? '#6b4a2f', 4.6 * grown, on(0.86), on(1));
}

/** What a painter holds in his other hand, with some of each color on it. */
export function drawPalette(
  ctx: CanvasRenderingContext2D,
  { x, y }: Point,
  colors: readonly PaintColor[],
  grown: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  ctx.scale(grown, grown);
  for (const [color, wide, high] of [
    [WOOD_SHADE, 11.4, 7.4],
    [WOOD, 10.4, 6.4],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, wide, high, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  colors.slice(0, 5).forEach((color, index) => {
    const around = Math.PI * (1.12 + 0.24 * index);
    ctx.fillStyle = color;
    circle(ctx, Math.cos(around) * 6.9, 0.6 + Math.sin(around) * 3.7, 1.75);
  });
  ctx.restore();
}
