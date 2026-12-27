/**
 * What Dan wears on Halloween (see danLooks.ts): a wizard, a vampire, a skeleton with a
 * pumpkin on its head, or a pirate. Their hats, and what else belongs to them.
 *
 * Hats are drawn around the middle of their brim, everything else from where he stands.
 */

import type { Outfit, Pose } from './danLooks.ts';
import { circle, limb, mix } from './drawing.ts';
import type { Spot } from './drawing.ts';
import type { Ctx } from './hatParts.ts';
import { around, disc, SAGS, shine, solid, spaced, WHOLE } from './hatParts.ts';

// ---------------------------------------------------------------- Hats

const FELT = { color: '#5b3aa6', shade: '#35206a', light: '#8463cf' };
const BAND = { color: '#ff8d2e', shade: '#bf5a10' };
const GOLD = '#ffd968';

/** How far up the middle of a pointed hat is there, and how far to the side it hangs. */
function middleOfCone(part: number, flop: number): Spot {
  const [b, c, d] = [3 * part * (1 - part) ** 2, 3 * part ** 2 * (1 - part), part ** 3];
  return [-flop * b + 0.4 * flop * c + 10.5 * flop * d, -9 * b - 20.5 * c - (22 - flop ** 2) * d];
}
const wideOfCone = (part: number) =>
  1.1 + 8 * (1 - part) ** 0.95 + 0.5 * Math.sin(part * 9) * (1 - part);

/** Tall and pointed, with a wide brim. Its tip hangs over, and nods when he moves. */
export function drawWitchHat(ctx: Ctx, flop: number, turn: number): void {
  const edge = (part: number, side: number, less = 0): Spot => {
    const [x, y] = middleOfCone(part, flop);
    const [[fromX, fromY], [toX, toY]] = [
      middleOfCone(part - 0.01, flop),
      middleOfCone(part + 0.01, flop),
    ];
    const [dx, dy] = [toX - fromX, toY - fromY];
    const out = (side * Math.max(0, wideOfCone(part) - less)) / Math.hypot(dx, dy);
    return [x - dy * out, y + dx * out];
  };
  const brim = (less: number) => {
    const half = 17.2 - less;
    ctx.moveTo(-half, 1.7);
    ctx.bezierCurveTo(-11, -3.6 + less, 11, -3.6 + less, half, 1.7);
    ctx.bezierCurveTo(11.5, 3.3 - less, -11.5, 3.3 - less, -half, 1.7);
  };
  solid(ctx, brim, FELT.color, FELT.shade, 0.9);
  const cone = (less: number) => {
    ctx.moveTo(...edge(0, -1, less));
    for (let i = 1; i <= 24; i++) ctx.lineTo(...edge(i / 24, -1, less));
    for (let i = 24; i >= 0; i--) ctx.lineTo(...edge(i / 24, 1, less));
    ctx.quadraticCurveTo(0, 2 * SAGS, ...edge(0, -1, less));
    // Its tip is round.
    disc(ctx, ...middleOfCone(1, flop), wideOfCone(1) - less * 0.6);
  };
  solid(ctx, cone, FELT.color, FELT.shade, 2, () => {
    // The folds where it bends.
    ctx.lineCap = 'round';
    ctx.lineWidth = 1;
    const over = Math.max(-1, Math.min(1, flop * 3));
    ctx.strokeStyle = FELT.shade;
    for (const [from, to, long] of [
      [0.44, 0.53, 0.1],
      [0.62, 0.66, -0.15],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(...edge(from, over));
      ctx.quadraticCurveTo(...edge(from + 0.04, over * 0.5), ...edge(to, -over * long));
      ctx.stroke();
    }
    ctx.strokeStyle = FELT.light;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) ctx.lineTo(...edge(0.3 + i * 0.04, -0.56));
    ctx.stroke();
    drawBand(ctx, turn);
  });
}

/** Around the hat, with a buckle in front. */
function drawBand(ctx: Ctx, turn: number): void {
  const band = (color: string, top: number, low: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-11, -top);
    ctx.quadraticCurveTo(0, -top + 2 * SAGS, 11, -top);
    ctx.lineTo(11, 3 - low);
    ctx.lineTo(-11, 3 - low);
    ctx.fill();
  };
  band(BAND.shade, 4.9, 0);
  band(BAND.color, 4.5, 0);
  const { side, near } = around(0, turn);
  ctx.save();
  ctx.translate(side * 8.3, near * SAGS - 2);
  ctx.scale(Math.max(0.25, near), 1);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = GOLD;
  ctx.fillStyle = BAND.shade;
  ctx.beginPath();
  ctx.rect(-2.3, -1.9, 4.6, 3.8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Black, with a red band. */
export function drawVampireHat(ctx: Ctx, turn: number): void {
  const [low, high, flat] = [8.8, 14.8, 0.24];
  const top = 9.6;
  const [cloth, shade, light, red] = ['#3a3549', '#1d1a27', '#554e6b', '#d0263e'];
  const brim = (less: number) =>
    ctx.ellipse(0, 0, 13.4 - less, (13.4 - less) * flat * 0.86, 0, 0, WHOLE);
  solid(ctx, brim, cloth, shade, 1);
  const body = (less: number) => {
    ctx.moveTo(-low + less, 0);
    ctx.quadraticCurveTo(-low + 0.7 + less, -high / 2, -top + less, -high);
    ctx.ellipse(0, -high, top - less, top * flat, 0, Math.PI, WHOLE);
    ctx.quadraticCurveTo(low - 0.7 - less, -high / 2, low - less, 0);
    ctx.ellipse(0, 0, low - less, low * flat, 0, 0, Math.PI);
  };
  solid(ctx, body, cloth, shade, 2.4, () => {
    ctx.fillStyle = red;
    ctx.beginPath();
    ctx.ellipse(0, -4.6, low + 1, low * flat, 0, Math.PI, 0, true);
    ctx.lineTo(low + 1, 4);
    ctx.lineTo(-low - 1, 4);
    ctx.fill();
    shine(ctx, -5.6, -9.6, 3, 0.05);
  });
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.ellipse(0, -high, top, top * flat, 0, 0, WHOLE);
  ctx.fill();
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(0, -high + 0.35, top - 1, top * flat - 0.7, 0, 0, WHOLE);
  ctx.fill();
  // A red stone in the middle of the band.
  const { side, near } = around(0, turn);
  if (near < 0.1) return;
  ctx.save();
  ctx.translate(side * 8.8, near * low * flat - 2.6);
  ctx.scale(near, 1);
  ctx.fillStyle = GOLD;
  circle(ctx, 0, 0, 2.1);
  ctx.fillStyle = '#7d1022';
  circle(ctx, 0, 0, 1.2);
  ctx.restore();
}

const PUMPKIN = { skin: '#f5862a', shade: '#bd5410', light: '#ffb25a' };
const STEM = { color: '#7ba045', shade: '#4d6b27' };

/** The upper half of a pumpkin, with its stem. It is cut in zigzags. */
export function drawPumpkinHat(ctx: Ctx, flop: number, turn: number, bob: number): void {
  const [half, high] = [11.7, 11.6];
  const stem = (wide: number, color: string) => {
    const tip: Spot = [1.6 + 1.6 * flop, -high - 5.6 - 5 * bob];
    limb(ctx, color, wide, [0, -high + 1.4], [0.2 + 0.5 * flop, -high - 2.4], tip);
  };
  stem(4, STEM.shade);
  stem(2.4, STEM.color);
  // A curl of its vine.
  ctx.strokeStyle = STEM.color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-0.6, -high + 0.5);
  ctx.bezierCurveTo(-4, -high - 6 - 3 * bob, -8.5, -high - 3, -6.4 - flop, -high - 0.6);
  ctx.bezierCurveTo(-5, -high + 0.6, -4.2, -high - 2, -6 - flop, -high - 2.4);
  ctx.stroke();
  const teeth = 14;
  const shape = (less: number) => {
    const wide = half - less;
    ctx.moveTo(-wide, 0);
    ctx.bezierCurveTo(-wide - 0.6, -high * 0.8, -wide * 0.62, -high + less, -2, -high + 0.5 + less);
    ctx.quadraticCurveTo(0, -high + 1.3 + less, 2, -high + 0.5 + less);
    ctx.bezierCurveTo(wide * 0.62, -high + less, wide + 0.6, -high * 0.8, wide, 0);
    for (let i = 0; i <= teeth; i++) {
      const at = i / teeth;
      const x = wide * Math.cos(at * Math.PI);
      ctx.lineTo(x, SAGS * Math.sin(at * Math.PI) + (i % 2 ? 1.5 : -0.7));
    }
  };
  solid(ctx, shape, PUMPKIN.skin, PUMPKIN.shade, 1.9, () => {
    ctx.lineWidth = 1.1;
    for (const { side } of spaced(10, turn, 0.5)) {
      ctx.strokeStyle = PUMPKIN.shade;
      ctx.beginPath();
      ctx.moveTo(side * 1.5, -high + 0.8);
      ctx.bezierCurveTo(side * 9, -high + 0.4, side * half * 1.06, -5, side * half, 3);
      ctx.stroke();
    }
    ctx.strokeStyle = PUMPKIN.light;
    ctx.globalAlpha *= 0.75;
    ctx.beginPath();
    ctx.moveTo(-4.4, -high + 2.2);
    ctx.quadraticCurveTo(-7.6, -high + 3.4, -8.6, -4.6);
    ctx.stroke();
  });
}

/** Black and wide, turned up in front, with a skull on it. */
export function drawPirateHat(ctx: Ctx, flop: number, turn: number): void {
  const [cloth, shade, trim] = ['#40394f', '#211c2c', '#e8b64a'];
  const out = Math.abs(turn);
  const half = mix(16.4, 13.4, out);
  const [peak, tips] = [0.4 * flop, -1.6];
  const edge = (less: number) => {
    const [wide, high] = [half - less, 13.4 - less];
    ctx.moveTo(-wide, tips);
    ctx.bezierCurveTo(-wide * 0.72, -2.4, -wide * 0.72, -high * 0.88, peak - 3, -high);
    ctx.quadraticCurveTo(peak, -high - 0.7, peak + 3, -high);
    ctx.bezierCurveTo(wide * 0.72, -high * 0.88, wide * 0.72, -2.4, wide, tips);
  };
  const shape = (less: number) => {
    edge(less);
    ctx.bezierCurveTo(half * 0.86, 2.4, 9, 0.8, 0, 2.6 - less);
    ctx.bezierCurveTo(-9, 0.8, -half * 0.86, 2.4, -half + less, tips);
  };
  solid(ctx, shape, cloth, shade, 1.8, () => {
    const { side, near } = around(0, turn);
    ctx.save();
    ctx.translate(side * 7.4, -5.6);
    ctx.scale(Math.max(0.2, near), 1);
    drawSkull(ctx);
    ctx.restore();
  });
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  edge(0.2);
  ctx.stroke();
}

function drawSkull(ctx: Ctx): void {
  ctx.strokeStyle = ctx.fillStyle = '#f6f1e4';
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 1);
  ctx.lineTo(4, 4.4);
  ctx.moveTo(4, 1);
  ctx.lineTo(-4, 4.4);
  ctx.stroke();
  circle(ctx, 0, -0.9, 2.9);
  ctx.fillRect(-1.6, 1, 3.2, 1.9);
  ctx.fillStyle = '#211c2c';
  circle(ctx, -1.15, -0.8, 0.85);
  circle(ctx, 1.15, -0.8, 0.85);
}

// ---------------------------------------------------------------- Capes

/** Which way he goes, what is under his arms and around his neck, and what the wind does to it. */
export type Wind = Pick<Pose, 'turn' | 'scarf' | 'scarfTip' | 'clock'>;

/** How long it is, down from his neck. */
const CAPE = 40;

/** Behind him, from his shoulders to his knees. It swings and blows like his scarf does in winter. */
export function drawCape(
  ctx: Ctx,
  { outside, lining, shade, collar }: NonNullable<Outfit['cape']>,
  { turn, scarf, scarfTip, clock }: Wind,
): void {
  const out = Math.abs(turn);
  const calm = (angle: number) => 1.35 * Math.tanh(Math.max(-0.2, angle) / 1.6);
  const [upper, lower] = [0.55 * calm(scarf), 0.95 * calm(scarfTip)];
  // Turned to us, the wind only blows it a bit to the side.
  const aside = -(1.7 * turn) / (1 + 0.7 * out);
  const flutters = Math.sin(clock * 9) * 0.9 * Math.min(1, Math.max(0, lower));
  /** A spot on it: how far to one side (-1 to 1), and how far down (0 to 1). */
  const at = (side: number, down: number): Spot => {
    const [first, then] = [Math.min(0.5, down) * CAPE, Math.max(0, down - 0.5) * CAPE];
    const half = mix(mix(7.4, 3.2, out), mix(14.5, 6.2, out), down ** 0.8);
    const back = -mix(0, 4.2, out) * Math.sign(turn);
    return [
      back + side * half + aside * (Math.sin(upper) * first + Math.sin(lower) * then),
      -51 +
        2.4 * Math.abs(side) * (1 - down) +
        Math.cos(upper) * first +
        Math.cos(lower) * then +
        flutters * down * (1 + side),
    ];
  };
  const waves = 5;
  const outline = (from: number, to: number, long: number) => {
    ctx.beginPath();
    ctx.moveTo(...at(from, 0));
    for (const down of [0.25, 0.5, 0.75, 1]) ctx.lineTo(...at(from, down * long));
    for (let i = 1; i <= waves; i++) {
      const [before, side] = [(i - 0.5) / waves, i / waves].map((part) => mix(from, to, part));
      ctx.quadraticCurveTo(...at(before!, long - 0.13), ...at(side!, long));
    }
    for (const down of [0.75, 0.5, 0.25, 0]) ctx.lineTo(...at(to, down * long));
    ctx.closePath();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = outside;
  outline(-1, 1, 1);
  ctx.fill();
  ctx.strokeStyle = shade;
  ctx.lineWidth = 1;
  ctx.stroke();
  // From the front we look at its inside. From the side, only along the edge next to him.
  const way = turn < 0 ? -1 : 1;
  const inner = [mix(-0.86, 0.35, out) * way, 0.86 * way] as const;
  ctx.fillStyle = lining;
  outline(Math.min(...inner), Math.max(...inner), 0.95);
  ctx.fill();
  ctx.strokeStyle = shade;
  ctx.globalAlpha *= 0.55;
  ctx.beginPath();
  for (const side of [-0.45, 0.05, 0.5]) {
    ctx.moveTo(...at(side, 0.3));
    ctx.quadraticCurveTo(...at(side, 0.65), ...at(side * 1.05, 0.93));
  }
  ctx.stroke();
  ctx.restore();
  if (!collar) return;
  // It stands up behind his head.
  for (const side of [-1, 1]) {
    const x = -2.4 * turn + side * mix(1, 0.72, out);
    const tip: Spot = [x + side * mix(13.6, 11, out) - 1.2 * turn, -65.5];
    for (const [color, less] of [
      [outside, 0],
      [lining, 1.5],
    ] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, -49 + less);
      ctx.quadraticCurveTo(x + side * 10.5, -52, tip[0] - side * less, tip[1] + less * 1.8);
      ctx.quadraticCurveTo(x + side * 7, -61, x, -58 + less);
      ctx.fill();
    }
  }
}

/** The end of it that is around his neck, with its clasp. */
export function drawClasp(ctx: Ctx, { outside }: NonNullable<Outfit['cape']>, turn: number): void {
  limb(ctx, outside, 4.6, [-6.6, -52], [0, -50.6], [6.6, -52]);
  ctx.fillStyle = GOLD;
  circle(ctx, 3.4 * turn, -50.4, 1.9);
}

// ---------------------------------------------------------------- What is on his clothes, and his face

/** A bone from one end of a limb to the other, a little shorter. */
export function drawBone(ctx: Ctx, color: string, from: Spot, to: Spot): void {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 5) return;
  const [ahead, down] = [dx / long, dy / long];
  const less = Math.min(2.2, long * 0.2);
  const ends = [
    [from[0] + ahead * less, from[1] + down * less],
    [to[0] - ahead * less, to[1] - down * less],
  ] as const;
  limb(ctx, color, 1.5, ...ends);
  ctx.fillStyle = color;
  for (const [x, y] of ends) {
    for (const side of [-1, 1]) circle(ctx, x - down * side * 0.95, y + ahead * side * 0.95, 1.15);
  }
}

/** His ribs and his spine. They turn along with him. */
export function drawRibs(ctx: Ctx, color: string, turn: number): void {
  const x = 3.1 * turn;
  limb(ctx, color, 1.7, [x, -47], [x * 0.8, -30]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [y, wide] of [
    [-45.5, 5.2],
    [-41.6, 5.6],
    [-37.7, 4.6],
  ] as const) {
    for (const side of [-1, 1]) {
      const near = 1 + side * -0.55 * turn;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + side * wide * 0.8 * near, y - 1, x + side * wide * near, y + 2.4);
    }
  }
  ctx.stroke();
}

/** Over one of his eyes, with its band around his head. */
export function drawPatch(ctx: Ctx, color: string, turned: number, head: number): void {
  const [x, y] = [3.9 + 2.6 * turned, head + 2.6];
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-10.9, head - 3.4);
  ctx.quadraticCurveTo(x - 6, head - 1.8, x, y - 1.6);
  ctx.quadraticCurveTo(x + 4, y - 1.6, 11, head + 1.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 3.7, y - 2.5);
  ctx.quadraticCurveTo(x, y - 3.7, x + 3.7, y - 2.1);
  ctx.quadraticCurveTo(x + 3.5, y + 3.7, x - 0.2, y + 3.7);
  ctx.quadraticCurveTo(x - 3.5, y + 3.3, x - 3.7, y - 2.5);
  ctx.fill();
}

/** Out from under his upper lip, further apart than those of a bunny. */
export function drawFangs(ctx: Ctx, x: number, lip: number, half: number): void {
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#8d97a6';
  ctx.lineWidth = 0.4;
  for (const side of [-1, 1]) {
    const at = x + side * half * 0.52;
    ctx.beginPath();
    ctx.moveTo(at - 0.95, lip);
    ctx.lineTo(at + 0.95, lip);
    ctx.lineTo(at + side * 0.1, lip + 2.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

/** Stripes all the way around his shirt. */
export function drawStripes(ctx: Ctx, color: string): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-7.5, -52.5, 15, 27, 7.5);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  for (const y of [-47.6, -42.6, -37.6, -32.6]) {
    ctx.moveTo(-8, y - 0.8);
    ctx.quadraticCurveTo(0, y + 1, 8, y - 0.8);
  }
  ctx.stroke();
  ctx.restore();
}
