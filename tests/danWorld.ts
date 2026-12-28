// A page for Dan to be on, with nothing left to chance, and what he is drawn with.
import type { Point } from '../src/lib/seasonal/fireworks.ts';
import { PAINT_COLORS } from '../src/lib/paintColors.ts';
import type { PaintColor } from '../src/lib/paintColors.ts';
import { createDan, wallAt } from '../src/lib/seasonal/dan.ts';
import type { Dan, Doing, Floor, Gear, Studio, World } from '../src/lib/seasonal/dan.ts';
import { wallsOf } from '../src/lib/seasonal/danStage.ts';
import type { Box } from '../src/lib/seasonal/danStage.ts';
import { OUTFITS, SKIN } from '../src/lib/seasonal/danLooks.ts';
import type { Outfit, Visit } from '../src/lib/seasonal/danLooks.ts';
import { createPaper } from '../src/lib/seasonal/danPaint.ts';
import { picturesFor } from '../src/lib/seasonal/danPictures.ts';
import { atRest, createRow, FEELS } from '../src/lib/seasonal/ground.ts';
import type { Feel } from '../src/lib/seasonal/ground.ts';

export const TICK = 1 / 60;
export const SIZE = 0.94;
const VIEW = { top: 0, bottom: 900 };

/** Always the same "random" numbers, so he does the same things. */
export function steadyRandom(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** A line that was drawn: where it goes for each step, without how he leans, and how solid it is. */
export interface Line {
  color: string;
  solid: number;
  points: number[][];
}

/** What a browser doesn't draw, but throws. After that he would stand still for good. */
function expectRound(kind: string, radii: number[], numbers: number[]): void {
  if (radii.some((radius) => !(radius >= 0)) || !numbers.every(Number.isFinite)) {
    throw new RangeError(`${kind}(${numbers.join(', ')})`);
  }
}
const gradient = () => ({
  addColorStop(at: number) {
    if (!(at >= 0 && at <= 1)) throw new RangeError(`addColorStop(${at})`);
  },
});
export const STRICT = {
  arc: (...at: number[]) => expectRound('arc', [at[2]!], at.slice(0, 5)),
  ellipse: (...at: number[]) => expectRound('ellipse', [at[2]!, at[3]!], at.slice(0, 7)),
  createRadialGradient(...at: number[]) {
    expectRound('createRadialGradient', [at[2]!, at[5]!], at);
    return gradient();
  },
  createLinearGradient(...at: number[]) {
    expectRound('createLinearGradient', [], at);
    return gradient();
  },
};

/** The lines that something is drawn with, in their order. */
export function linesOf(draw: (ctx: CanvasRenderingContext2D) => void): Line[] {
  const lines: Line[] = [];
  let points: number[][] = [];
  const kept: number[] = [];
  const ctx: Record<string, unknown> = {
    globalAlpha: 1,
    save: () => kept.push(ctx.globalAlpha as number),
    restore: () => (ctx.globalAlpha = kept.pop()),
    beginPath: () => (points = []),
    moveTo: (...at: number[]) => points.push(at),
    lineTo: (...at: number[]) => points.push(at),
    quadraticCurveTo: (...at: number[]) => points.push(at),
    bezierCurveTo: (...at: number[]) => points.push(at),
    ...STRICT,
    stroke: () =>
      lines.push({ color: ctx.strokeStyle as string, solid: ctx.globalAlpha as number, points }),
  };
  const canvas = new Proxy(ctx, { get: (all, name: string) => all[name] ?? (() => undefined) });
  draw(canvas as unknown as CanvasRenderingContext2D);
  return lines;
}
export const drawn = (dan: Dan, outfit = OUTFITS.december) =>
  linesOf((ctx) => dan.draw(ctx, outfit));

/**
 * His arms are the only lines in the colour of his shirt with one bend: shoulder, elbow and hand.
 * While he turns, the one on his far side is there twice: solid behind him, and fading in front.
 */
export const isArm = ({ color, solid, points }: Line, { shirt }: Outfit = OUTFITS.december) =>
  color === shirt && solid === 1 && points.length === 3;
export const armsOf = (lines: Line[], outfit = OUTFITS.december) =>
  lines.filter((line) => isArm(line, outfit)).map(({ points }) => points);

export type Shape = [left: number, right: number, top: number, bottom: number, key?: string];

export function floorOf(
  shapes: Shape[],
  feel: Feel,
  charm: number,
  more: Partial<Floor> = {},
): Floor {
  const boxes: Box[] = shapes.map(([left, right, top, bottom, key = `${left} ${top}`]) => ({
    ...{ key, left, right, top, bottom },
  }));
  const pieces = boxes.map(({ key, left, right, top }) => ({
    ...{ key, left, right, top },
    give: atRest(),
  }));
  return {
    left: boxes[0]!.left + 11,
    right: boxes.at(-1)!.right - 11,
    y: boxes[0]!.top,
    size: SIZE,
    row: createRow(pieces, feel, SIZE),
    walls: feel === FEELS.letters ? [] : wallsOf(boxes),
    charm,
    ...more,
  };
}

export const title = (more: Partial<Floor> = {}) =>
  floorOf(
    Array.from({ length: 11 }, (_, i): Shape => [40 + i * 18, 57 + i * 18, 130, 160]),
    FEELS.letters,
    3,
    more,
  );
export const search = (more: Partial<Floor> = {}) =>
  floorOf(
    [
      [30, 222, 190, 230],
      [238, 760, 190, 230],
    ],
    FEELS.tiles,
    2.5,
    { lean: { x: 254, side: -1 }, ...more },
  );
export const cards = (row: number) =>
  floorOf(
    [0, 1, 2, 3].map((i): Shape => [30 + i * 334, 350 + i * 334, 340 + row * 234, 560 + row * 234]),
    FEELS.tiles,
    1,
  );
/** The top of the home page. */
export const home = () => [title(), search(), cards(0), cards(1), cards(2)];

/** How big he is at the bottom of the page. */
export const BIG = 1.4;
/** The words of the footer, and the ground next to them. */
export const words = () =>
  floorOf(
    Array.from({ length: 38 }, (_, i): Shape => [32 + i * 8.3, 40 + i * 8.3, 706, 722]),
    FEELS.letters,
    3,
    { size: BIG, big: true },
  );
export const ground = () =>
  floorOf([[389, 1232, 796, 800]], FEELS.solid, 1, { size: BIG, big: true, flat: true, walls: [] });
/** The bottom of the home page. */
export const bottom = () => {
  const row = (top: number, count: number) =>
    floorOf(
      Array.from({ length: count }, (_, i): Shape => [30 + i * 304, 320 + i * 304, top, top + 154]),
      FEELS.tiles,
      1,
    );
  return [row(40, 4), row(230, 4), row(420, 2), words(), ground()];
};

/** The same in MS Paint, where he can walk on its colors and paint with them. */
export function studio(random: () => number, visit: Visit = 'everyday') {
  const across = PAINT_COLORS.map((_, i): Shape => [473 + i * 27, 498 + i * 27, 766, 786]);
  const more: Partial<Floor> = { size: BIG, big: true, flat: true, walls: [] };
  const colors = floorOf(across, FEELS.keys, 2, more);
  const beside = floorOf([[821, 1233, 796, 800]], FEELS.solid, 1, more);
  const letters = words();
  const wall = (floor: Floor, left: number) => ({ ...wallAt(floor), left, right: 1233, floor });
  const paper = createPaper(random);
  paper.fit(1265, 244);
  let pick: PaintColor | null = null;
  const place: Studio = {
    ...{ colors, paper, corner: { x: 0, y: 556 } },
    colorAt: (x) => PAINT_COLORS[Math.max(0, Math.min(11, Math.floor((x - 472) / 27)))]!,
    whereIs: (color) => 485.5 + PAINT_COLORS.indexOf(color) * 27,
    walls: [wall(colors, 358), wall(letters, 32), wall(beside, 803)],
    pictures: picturesFor(visit, 1),
    likes: ({ best }) => best?.includes(visit) ?? false,
    get pick() {
      return pick;
    },
    take() {
      const taken = pick;
      pick = null;
      return taken;
    },
  };
  const floors = [...bottom().slice(0, 3), letters, colors, beside];
  return { studio: place, floors, press: (color: PaintColor) => (pick = color) };
}

/** Something he has shot, and where he and his hands were at that moment. */
export interface Fired {
  from: Point;
  to: Point;
  seconds: number;
  size: number;
  x: number;
  facing: number;
  hands: [Point, Point];
}

export function onDuty(seed = 11, floors: readonly Floor[] = home(), gear: Gear = {}) {
  const random = steadyRandom(seed);
  const shots: Fired[] = [];
  const dan = createDan(
    (from, to, seconds, size) => {
      const { holdAX, holdAY, holdBX, holdBY } = dan.pose;
      const hands: Fired['hands'] = [
        { x: holdAX, y: holdAY },
        { x: holdBX, y: holdBY },
      ];
      shots.push({ from, to, seconds, size, x: dan.x, facing: dan.facing, hands });
    },
    random,
    gear,
  );
  const world: World = {
    floors,
    view: { ...VIEW },
    findTarget: () => ({ x: random() * 1400, y: 20 + random() * 200 }),
  };
  /** `each` is called after every step. */
  const run = (seconds: number, each: () => void = () => undefined) => {
    for (let i = 0; i < Math.round(seconds / TICK); i++) {
      dan.step(TICK, world);
      for (const { row } of world.floors) row.step(TICK);
      each();
    }
  };
  return { dan, shots, world, run };
}

export const IN_THE_AIR: Doing[] = ['jump', 'climb', 'hang', 'hoist', 'fall', 'fly', 'ride'];

/** How many fingers he has, thumbs too: short lines from the middle of a hand. */
export const fingersIn = (lines: Line[]): number =>
  lines.filter(({ color, points }) => {
    const [from] = points as [number, number][];
    return color === SKIN && points.length < 4 && Math.hypot(...from!) < 3.6;
  }).length;
export const fingersOf = (dan: Dan, outfit = OUTFITS.december): number =>
  fingersIn(drawn(dan, outfit));
