/**
 * What Dan has with him at Easter (see dan.ts): a carrot to ride on, a basket for the
 * eggs that are found, and the chick on his hat once it has hatched.
 */

import { circle, during, limb } from './drawing.ts';
import type { EggLook } from './eggs.ts';
import { CHICK, CHICK_COLORS, CHICK_EYE, drawEgg, EDGE } from './eggs.ts';
import type { Point } from './fireworks.ts';
import { trace } from './shapes.ts';
import type { Shape } from './shapes.ts';

type Ctx = CanvasRenderingContext2D;
/** An egg in his hands, or anything else that is as big as he wants. */
type Placed = Point & { size: number; angle: number };

// ---------------------------------------------------------------- The carrot

/** From its tip to where its leaves begin. With them it is as long as he is tall. */
export const CARROT = 61;
const LEAVES = [
  { angle: -0.62, long: 14.4, wide: 3.1, color: '#2f8a45' },
  { angle: 0.62, long: 14.4, wide: 3.1, color: '#2f8a45' },
  { angle: -0.33, long: 18.6, wide: 3.6, color: '#3fa856' },
  { angle: 0.33, long: 18.6, wide: 3.6, color: '#3fa856' },
  { angle: 0, long: 20.4, wide: 3.8, color: '#5cc46d' },
] as const;
/** The lines across it: where, from which side, and how long. */
const CREASES = [
  [11, 1, 3.1],
  [19, -1, 4.6],
  [26.5, 1, 5],
  [36, -1, 6],
  [42, 1, 4.8],
  [50.5, -1, 5.5],
] as const;

/**
 * From its tip along the x axis. `lean` is where its tip points to: up at 0. Its leaves
 * sway a little in the wind, and stream behind it when it flies, with `power`.
 */
export function drawCarrot(
  ctx: Ctx,
  { tube, stripes, rim }: { tube: string; stripes: string; rim: string },
  { lean, power, clock }: { lean: number; power: number; clock: number },
): void {
  // The light comes from the upper left, whichever way it is turned.
  const lit = Math.max(-1, Math.min(1, -1.13 * Math.sin(lean) - 0.65 * Math.cos(lean)));
  const sway = 0.07 * Math.sin(clock * 1.9) * (1 - power) + 0.1 * power * Math.sin(clock * 24);
  ctx.save();
  for (const { angle: apart, long, wide, color } of LEAVES) {
    const angle = apart * (1 - 0.45 * power);
    const at = angle + sway;
    const [x, y] = [CARROT - 2 + Math.cos(at) * long, Math.sin(at) * long];
    const [aside, up] = [-Math.sin(at) * wide, Math.cos(at) * wide];
    // Wider further up, and a bit frayed.
    const [midX, midY] = [CARROT - 2 + Math.cos(angle) * long * 0.6, Math.sin(angle) * long * 0.6];
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(CARROT - 3, 0);
    ctx.quadraticCurveTo(midX + aside * 1.5, midY + up * 1.5, x, y);
    ctx.quadraticCurveTo(midX - aside * 1.5, midY - up * 1.5, CARROT - 3, 0);
    ctx.fill();
  }
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(0.5, -1.6);
    ctx.bezierCurveTo(14.4, -5, 32.4, -7.4, 48, -7.8);
    ctx.bezierCurveTo(58.2, -7.9, CARROT + 1.7, -4.6, CARROT, 0);
    ctx.bezierCurveTo(CARROT + 1.7, 4.6, 58.2, 7.9, 48, 7.8);
    ctx.bezierCurveTo(32.4, 7.4, 14.4, 5, 0.5, 1.6);
    ctx.quadraticCurveTo(-1.2, 0, 0.5, -1.6);
  };
  body();
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.translate(0, -2 * lit);
  body();
  ctx.fillStyle = tube;
  ctx.fill();
  ctx.restore();
  ctx.save();
  body();
  ctx.clip();
  limb(ctx, stripes, 2, [15.6, -2.6 * lit], [31, -4.3 * lit], [47, -4.8 * lit]);
  for (const [at, side, long] of CREASES) {
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(at, 8.4 * side);
    ctx.quadraticCurveTo(at + 1.9, (6.6 - long * 0.4) * side, at + 0.7, (7.2 - long) * side);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------- His basket

/** Half as wide as it is at its foot and at its rim, how deep, and how high its handle is. */
const [FOOT, RIM, DEEP, HANDLE] = [10.4, 14.6, 12.6, 14];
/** Its rim is lower in front. */
const SAG = 2.4;
const STRAW = { color: '#d99f52', light: '#efc883', shade: '#8f5f2c' };
const BRICK = { long: 5.3, high: 3.1 };

/** How big the eggs in it are, and where: the first ones at the bottom, and the last ones on top. */
export const IN_BASKET = 0.5;
export const HEAP: readonly { x: number; y: number; angle: number }[] = [
  { x: -0.6, y: -14.2, angle: 0.12 },
  { x: -7.8, y: -14.4, angle: -0.4 },
  { x: 7, y: -14.4, angle: 0.36 },
  { x: -4.4, y: -18.6, angle: -0.16 },
  { x: 3.6, y: -18.8, angle: 0.24 },
  { x: -10.8, y: -17.4, angle: -0.62 },
  { x: 10.8, y: -17.6, angle: 0.6 },
  { x: -0.4, y: -22.6, angle: -0.08 },
  { x: -7.8, y: -22, angle: -0.34 },
  { x: 7.4, y: -22.2, angle: 0.4 },
  { x: -3.8, y: -26, angle: -0.2 },
  { x: 3.9, y: -26.2, angle: 0.18 },
];

/** Where the next one has to arrive to fall into it: clear of its rim, and of the ones that are there. */
export function aboveHeap(count: number): (typeof HEAP)[number] & { falls: number } {
  const spot = HEAP[Math.max(0, Math.min(HEAP.length - 1, count))]!;
  const y = Math.min(spot.y - 3.5, -DEEP - 6);
  return { ...spot, y, falls: spot.y - y };
}

/** Around the middle of its foot, with these eggs in it. The last one is still this far up. */
export function drawBasket(ctx: Ctx, eggs: readonly EggLook[], above = 0): void {
  for (const [color, wide] of [
    [STRAW.shade, 3.3],
    [STRAW.color, 2],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1 - RIM, -DEEP);
    ctx.bezierCurveTo(-RIM, -DEEP - HANDLE * 1.33, RIM, -DEEP - HANDLE * 1.33, RIM - 1, -DEEP);
    ctx.stroke();
  }
  // Its far side, from within.
  ctx.fillStyle = '#5f3d1c';
  ctx.beginPath();
  ctx.ellipse(0, -DEEP, RIM, SAG, 0, 0, Math.PI * 2);
  ctx.fill();
  // Some grass, which the eggs lie on.
  ctx.fillStyle = '#4fae52';
  ctx.beginPath();
  ctx.moveTo(1.4 - RIM, -DEEP + 2);
  for (let i = 0; i <= 18; i++) {
    const x = (RIM - 1.4) * (i / 9 - 1);
    ctx.lineTo(x, -DEEP - (i % 2 ? 3.4 : 0.6) - (i % 5 === 1 ? 1.4 : 0));
  }
  ctx.lineTo(RIM - 1.4, -DEEP + 2);
  ctx.fill();
  const lying = eggs.slice(0, HEAP.length);
  for (let i = lying.length - 1; i >= 0; i--) {
    const { x, y, angle } = HEAP[i]!;
    const up = i === eggs.length - 1 ? above : 0;
    drawEgg(ctx, lying[i]!, { x, y: y - up, angle, size: IN_BASKET });
  }

  const wall = () => {
    ctx.beginPath();
    ctx.moveTo(-RIM, -DEEP);
    ctx.quadraticCurveTo(0, -DEEP + 2 * SAG, RIM, -DEEP);
    ctx.quadraticCurveTo(RIM - 0.6, -3, FOOT, 0);
    ctx.quadraticCurveTo(0, SAG, -FOOT, 0);
    ctx.quadraticCurveTo(0.6 - RIM, -3, -RIM, -DEEP);
  };
  wall();
  ctx.fillStyle = STRAW.shade;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Woven: every other bit of straw goes behind the ones above and below.
  ctx.lineCap = 'round';
  ctx.lineWidth = BRICK.high - 0.7;
  for (let row = 0; row < 5; row++) {
    for (let i = -4; i <= 4; i++) {
      const x = (i + (row % 2) / 2) * BRICK.long;
      const y = -DEEP + 1.6 + row * BRICK.high + SAG * (1 - (x / RIM) ** 2);
      ctx.strokeStyle = (i + row) % 2 ? STRAW.color : STRAW.light;
      ctx.beginPath();
      ctx.moveTo(x - BRICK.long / 2 + 1.5, y);
      ctx.lineTo(x + BRICK.long / 2 - 1.5, y);
      ctx.stroke();
    }
  }
  ctx.restore();
  for (const [color, wide] of [
    [STRAW.shade, 3.6],
    [STRAW.light, 2.3],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(-RIM, -DEEP);
    ctx.quadraticCurveTo(0, -DEEP + 2 * SAG, RIM, -DEEP);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- An egg that he paints

/** Before that it looks like this. */
const BARE: EggLook = { base: '#fffaf0', marks: [] };
/** How far to each side of it his brush gets, where it takes the next color. */
const ASIDE = 10;

/** One color after the other, and how long it takes: that of the egg first, and then what is on it. */
const strokesOf = ({ base, marks }: EggLook) => [
  { color: base, seconds: 1, top: -8, bottom: 8 },
  ...marks.map(({ color, lines }) => {
    const heights = lines.flat().map(([, y]) => Math.max(-8, Math.min(8, y)));
    return {
      ...{ color, seconds: 0.8 + 0.07 * lines.length },
      ...{ top: Math.min(...heights), bottom: Math.max(...heights) },
    };
  }),
];
export const paintingTime = (look: EggLook): number =>
  strokesOf(look).reduce((sum, { seconds }) => sum + seconds, 0);

/**
 * Which of its colors he is at after that time, and where on the egg the tip of his brush
 * is. He goes from one side to the other, and back with the next one.
 */
export function strokeAt(
  look: EggLook,
  time: number,
): Point & { index: number; way: number; color: string } {
  const strokes = strokesOf(look);
  let [index, since] = [0, Math.max(0, time)];
  while (index < strokes.length - 1 && since > strokes[index]!.seconds) {
    since -= strokes[index++]!.seconds;
  }
  const { color, seconds, top, bottom } = strokes[index]!;
  const way = index % 2 ? -1 : 1;
  const part = Math.min(1, since / seconds);
  const across = during(part, 0.08, 0.92) * 0.6 + part * 0.4;
  // Up and down on his way, more often where there is more to paint.
  const times = 3 + Math.round(seconds * 2);
  const y = (top + bottom) / 2 + (Math.max(2, bottom - top) / 2) * Math.sin(part * times * Math.PI);
  return { index, way, color, x: way * ASIDE * (2 * across - 1), y };
}

/** What he has painted so far. */
export function drawPainted(ctx: Ctx, look: EggLook, time: number, at: Placed): void {
  if (time >= paintingTime(look)) return drawEgg(ctx, look, at);
  const { index, way, x } = strokeAt(look, time);
  const layers = (count: number) =>
    count === 0 ? BARE : { ...look, marks: look.marks.slice(0, count - 1) };
  const plain = { x: 0, y: 0, size: 1 };
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(at.angle);
  ctx.scale(at.size, at.size);
  drawEgg(ctx, layers(index), plain);
  ctx.beginPath();
  // The next color is where his brush has been.
  if (way > 0) ctx.rect(-14, -14, x + 14, 28);
  else ctx.rect(x, -14, 14 - x, 28);
  ctx.clip();
  drawEgg(ctx, layers(index + 1), plain);
  ctx.restore();
}

/** Four rays: something is brand new. */
export function drawSparkle(ctx: Ctx, x: number, y: number, size: number): void {
  if (size < 0.1) return;
  ctx.fillStyle = '#ffd23f';
  ctx.strokeStyle = '#b77900';
  ctx.lineWidth = 0.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const far = i % 2 ? size * 0.32 : size;
    ctx.lineTo(x + Math.sin((i * Math.PI) / 4) * far, y - Math.cos((i * Math.PI) / 4) * far);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
}

// ---------------------------------------------------------------- A bunny of chocolate

const CHOCOLATE = { color: '#a5663c', light: '#c98d5d', shade: '#5f341a', ribbon: '#ff5f8f' };
/** Its ears: how far from its middle, where they begin, and how long they are. */
const EAR = { x: 2.3, y: -8.6, long: 9.6, wide: 1.75 };

/**
 * Around where he holds it. `eaten` is how much of each of its ears is gone: the one on the
 * left, and the one on the right.
 */
export function drawBunny(ctx: Ctx, eaten: readonly [number, number]): void {
  const { color, light, shade, ribbon } = CHOCOLATE;
  ctx.lineJoin = ctx.lineCap = 'round';
  const shape = (draw: () => void, fill = color) => {
    ctx.beginPath();
    draw();
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const oval = (x: number, y: number, wide: number, high: number) => () =>
    ctx.ellipse(x, y, wide, high, 0, 0, Math.PI * 2);
  eaten.forEach((gone, index) => {
    const side = index ? 1 : -1;
    const { x, y, wide } = EAR;
    const long = EAR.long * (1 - gone);
    ctx.save();
    ctx.translate(side * x, y);
    ctx.rotate(side * 0.13);
    if (gone < 0.05) {
      shape(() => {
        ctx.moveTo(-wide * 0.8, 1);
        ctx.bezierCurveTo(-wide * 1.5, -long * 0.6, -wide * 0.8, -long, 0, -long);
        ctx.bezierCurveTo(wide * 0.8, -long, wide * 1.5, -long * 0.6, wide * 0.8, 1);
      });
      limb(ctx, light, 1, [0, -long * 0.3], [0, -long * 0.72]);
    } else {
      // His teeth have left their marks.
      const top = -long;
      shape(() => {
        ctx.moveTo(-wide * 0.8, 1);
        ctx.lineTo(-wide * 1.15, top);
        ctx.quadraticCurveTo(-wide * 0.55, top + 1.9, 0, top + 0.1);
        ctx.quadraticCurveTo(wide * 0.55, top + 1.7, wide * 1.15, top - 0.5);
        ctx.lineTo(wide * 0.8, 1);
      });
    }
    ctx.restore();
  });
  shape(oval(-3, 8.6, 2.9, 1.8));
  shape(oval(3, 8.6, 2.9, 1.8));
  shape(oval(0, 3.4, 5.4, 6.2));
  shape(oval(0, -5.4, 4.7, 4.5));
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.ellipse(0, 4.8, 3.1, 3.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade;
  for (const side of [-1, 1]) circle(ctx, side * 1.75, -6.1, 0.75);
  ctx.fillStyle = '#ff9db8';
  circle(ctx, 0, -4.3, 0.75);
  // A ribbon around its neck, with a bow.
  limb(ctx, ribbon, 1.9, [-3.6, -1.7], [0, -1], [3.6, -1.7]);
  ctx.fillStyle = ribbon;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -0.9);
    ctx.lineTo(side * 3.3, -2.9);
    ctx.lineTo(side * 3.1, 1.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffa3c0';
  circle(ctx, 0, -0.9, 0.95);
}

// ---------------------------------------------------------------- The chick

/** Where a wing is joined to it. */
const WING = { x: 6.6, y: -1.6 };

const fillShape = (ctx: Ctx, shape: Shape, color: string) => {
  trace(ctx, shape);
  ctx.fillStyle = color;
  ctx.fill();
};

/** Around its middle. `flap` is how far its wings are up, from 0 to 1. It blinks now and then. */
export function drawChick(ctx: Ctx, clock: number, flap: number): void {
  fillShape(ctx, CHICK.hair, CHICK_COLORS.hair);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.translate(WING.x, WING.y);
    ctx.rotate(-1.9 * flap);
    ctx.translate(-WING.x, -WING.y);
    fillShape(ctx, CHICK.wing, CHICK_COLORS.wing);
    ctx.restore();
  }
  fillShape(ctx, CHICK.body, CHICK_COLORS.body);
  ctx.save();
  ctx.globalAlpha *= EDGE.alpha;
  ctx.strokeStyle = EDGE.color;
  ctx.lineWidth = EDGE.width;
  ctx.stroke();
  ctx.restore();
  fillShape(ctx, CHICK.belly, CHICK_COLORS.belly);
  const shut = clock % 3.7 < 0.13;
  for (const side of [-1, 1]) {
    const x = side * CHICK_EYE.x;
    ctx.fillStyle = CHICK_COLORS.eye;
    if (shut) limb(ctx, CHICK_COLORS.eye, 0.8, [x - 1.2, CHICK_EYE.y], [x + 1.2, CHICK_EYE.y]);
    else {
      circle(ctx, x, CHICK_EYE.y, CHICK_EYE.size);
      ctx.fillStyle = '#ffffff';
      circle(ctx, x - 0.4, CHICK_EYE.y - 0.5, 0.45);
    }
    ctx.fillStyle = CHICK_COLORS.cheek;
    ctx.beginPath();
    ctx.ellipse(x + side * 1.7, CHICK_EYE.y + 2.6, 1.3, 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  fillShape(ctx, CHICK.beak, CHICK_COLORS.beak);
}
