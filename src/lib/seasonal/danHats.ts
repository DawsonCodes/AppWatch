/**
 * Dan's hats (see danLooks.ts). Snowmen and the logo get one of them, too.
 *
 * Each is drawn around the middle of its brim, seen from a little above: what goes
 * around his head hangs lower in front. The light comes from the upper left, and
 * what is on a hat comes around with him when he turns.
 */

import { drawPirateHat, drawPumpkinHat, drawVampireHat, drawWitchHat } from './danCostumes.ts';
import { drawBeanie } from './beanie.ts';
import type { Spin } from './beanie.ts';
import type { Outfit } from './danLooks.ts';
import { circle, during, mix } from './drawing.ts';
import type { Spot } from './drawing.ts';
import type { Ctx } from './hatParts.ts';
import { around, disc, SAGS, shine, solid, spaced, TURNS, WHOLE } from './hatParts.ts';
import { fillHeart } from './hearts.ts';
import { EAR_COLORS, LOGO_EARS } from './logoHats.ts';
import { trace } from './shapes.ts';
import { BANDS, featherShape, fromTheSides, TURKEY_HAT } from './turkeyTail.ts';

// ---------------------------------------------------------------- Fur

const FUR = '#ffffff';
const FUR_SHADE = '#c3cfdd';
const TUFTS = 9;
/** It is as white as some pages are, and needs an edge on the bright side, too. */
const BRIGHT = 0.35;

/** A ball of it, rolled by `angle`. */
function drawPompom(ctx: Ctx, x: number, y: number, r: number, angle = 0): void {
  const outline = (less: number) => {
    disc(ctx, x, y, r * 0.8);
    for (let i = 0; i < TUFTS; i++) {
      const at = angle + (i / TUFTS) * WHOLE;
      disc(ctx, x + Math.cos(at) * r * 0.7, y + Math.sin(at) * r * 0.7, r * 0.34 - less);
    }
  };
  solid(ctx, outline, FUR, FUR_SHADE, BRIGHT);
}

/** A band of it around his head, this wide to each side. */
function drawFur(ctx: Ctx, half: number, r: number, turn: number, shade = FUR_SHADE): void {
  const outline = (less: number) => {
    for (const side of [-1, 1]) disc(ctx, side * half, 0, r - less);
    for (const { side, near } of spaced(18, turn)) {
      disc(ctx, side * half, near * SAGS * 1.2, r * (1.03 + 0.07 * near) - less);
    }
  };
  solid(ctx, outline, FUR, shade, BRIGHT);
}

// ---------------------------------------------------------------- What fits closely

interface Dome {
  /** How wide it is to each side, how high, and how far to the right its top is. */
  half: number;
  high: number;
  top: number;
}

function dome(ctx: Ctx, { half, high, top }: Dome): void {
  ctx.moveTo(-half, 0);
  ctx.bezierCurveTo(-half, -high * 0.95, top - half * 0.6, -high, top, -high);
  ctx.bezierCurveTo(top + half * 0.6, -high, half, -high * 0.95, half, 0);
  ctx.quadraticCurveTo(0, 2 * SAGS, -half, 0);
}

/** Lines from its top down to its edge. */
function seams(ctx: Ctx, { half, high, top }: Dome, count: number, turn: number): void {
  ctx.beginPath();
  for (const { side, near } of spaced(count, turn, 0.5)) {
    const x = side * half;
    ctx.moveTo(top, -high);
    ctx.bezierCurveTo(top + (x - top) * 0.6, -high, x, -high * 0.85, x, near * SAGS);
  }
  ctx.stroke();
}

/** A spot on it, `up` from its edge. */
function onDome({ half, high, top }: Dome, side: number, near: number, up: number): Spot {
  const part = up / high;
  return [side * half * Math.sqrt(1 - part ** 4) + top * part ** 2, near * SAGS - up];
}

function drawCap(ctx: Ctx, { shirt, shade, stripes }: Outfit, turn: number): void {
  const shape = { half: 10.7, high: 11.4, top: 0.9 * turn };
  const front = around(0, turn);
  solid(
    ctx,
    () => dome(ctx, shape),
    shirt,
    shade.shirt,
    2.2,
    () => {
      ctx.strokeStyle = shade.shirt;
      ctx.lineWidth = 0.75;
      seams(ctx, shape, 6, turn);
      shine(ctx, -6.1, -8.9, 2.3, 0.8);
      // The mark of AppWatch, in front.
      ctx.translate(front.side * 9.3, -5.8);
      ctx.scale(front.near, 1);
      ctx.strokeStyle = ctx.fillStyle = stripes;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 2.3, 0, WHOLE);
      ctx.stroke();
      circle(ctx, 0, 0, 0.9);
    },
  );
  ctx.fillStyle = shade.shirt;
  circle(ctx, shape.top, -shape.high, 1.3);
  drawPeak(ctx, shirt, shade.shirt, turn);
}

const TWEED = { wool: '#a37a52', shade: '#6d4c31', thread: '#c9a479' };

/** A flat one, soft and wide. It lies down in front, on a short peak. */
function drawFlatCap(ctx: Ctx, turn: number): void {
  const [out, way] = [Math.abs(turn), turn < 0 ? -1 : 1];
  // From the back to the front, as seen from the side, or from one ear to the other.
  const shape = (less: number) => {
    const [back, front] = [mix(-10.7, -10.9, out) + less, mix(10.7, 12.4, out) - less];
    const low = mix(0.4, -1.2, out);
    ctx.moveTo(back * way, 0.6);
    ctx.bezierCurveTo(
      (back - mix(3.4, 1.6, out)) * way,
      -7.2 + less,
      mix(-7, -8, out) * way,
      -10 + less,
      mix(0, -2.4, out) * way,
      -9.9 + less,
    );
    ctx.bezierCurveTo(
      mix(7, 5.4, out) * way,
      mix(-10, -9.7, out) + less,
      (front + mix(3.4, 0.6, out)) * way,
      mix(-7.2, -5.4, out) + less,
      front * way,
      low,
    );
    ctx.quadraticCurveTo(mix(0, 3, out) * way, 2 * SAGS, back * way, 0.6);
  };
  drawPeak(ctx, TWEED.wool, TWEED.shade, turn * 0.72);
  solid(ctx, shape, TWEED.wool, TWEED.shade, 2, () => {
    const { globalAlpha } = ctx;
    ctx.strokeStyle = TWEED.thread;
    ctx.lineWidth = 0.6;
    ctx.globalAlpha = globalAlpha * 0.75;
    ctx.beginPath();
    for (let i = -6; i <= 6; i++) {
      const x = i * 3.4 + 2.2 * turn;
      ctx.moveTo(x - 5, 3);
      ctx.lineTo(x + 5, -12);
      ctx.moveTo(x + 5, 3);
      ctx.lineTo(x - 5, -12);
    }
    ctx.stroke();
    ctx.globalAlpha = globalAlpha;
    shine(ctx, -5.8, -7.4, 1.9, 1);
  });
  ctx.fillStyle = TWEED.shade;
  circle(ctx, mix(0, -2.2, out) * way, -9.9, 1.25);
}

/** It goes across his forehead when he is turned to us, and sticks out from the side. */
function drawPeak(ctx: Ctx, color: string, shade: string, turn: number): void {
  const [out, way] = [Math.abs(turn), turn < 0 ? -1 : 1];
  const [from, to] = [mix(-9.8, -1.2, out) * way, mix(9.8, 18.6, out) * way];
  const middle = (from + to) / 2;
  const [start, tip] = [mix(-0.5, 0.4, out), mix(-0.5, 1.5, out)];
  const [top, low] = [mix(-4.4, -5, out), mix(5.2, 4.8, out)];
  const outline = () => {
    ctx.moveTo(from, start);
    ctx.quadraticCurveTo(middle, top, to, tip);
    ctx.quadraticCurveTo(middle, low, from, start);
  };
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.fillStyle = ctx.strokeStyle = shade;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  outline();
  ctx.fill();
  ctx.stroke();
  ctx.clip();
  // Below its edge we look at its lower side.
  ctx.globalAlpha *= 0.28;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(from, start);
  ctx.quadraticCurveTo(middle, low, to, tip);
  ctx.stroke();
  ctx.restore();
  // Its seam.
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.moveTo(mix(from, to, 0.12), start + 0.1);
  ctx.quadraticCurveTo(middle, low - 3.2, mix(from, to, 0.9), tip - 0.25);
  ctx.stroke();
}

function drawKnitHat(ctx: Ctx, outfit: Outfit, flop: number, turn: number, bob: number): void {
  const { wool, shade } = outfit.scarf!;
  const shape = { half: 10.4, high: 13, top: 0.7 * flop };
  // It bobs along when he moves.
  const loose = 1 - Math.min(1, Math.abs(flop));
  const up = 2 + loose * 1.2 + 4 * bob;
  drawPompom(ctx, shape.top + flop * 1.7, -shape.high - up, 4.1, flop * 0.9);
  solid(
    ctx,
    () => dome(ctx, shape),
    wool,
    shade,
    2.2,
    () => {
      ctx.strokeStyle = shade;
      ctx.lineWidth = 0.7;
      seams(ctx, shape, 14, turn);
      // A pattern goes around it.
      ctx.strokeStyle = outfit.stripes;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (let i = -11; i < 11; i++) {
        const { side, near } = around((i / 22) * WHOLE, turn % ((4 * Math.PI) / 22 / TURNS));
        if (near > -0.25) ctx.lineTo(...onDome(shape, side, near, i % 2 ? 5.6 : 7.9));
      }
      ctx.stroke();
    },
  );
  drawCuff(ctx, wool, shade, turn);
}

/** Its edge is turned up, and has ribs. */
function drawCuff(ctx: Ctx, wool: string, shade: string, turn: number): void {
  const [half, up, down] = [11, 3.4, 2];
  const outline = () => {
    ctx.moveTo(-half + 1.2, -up);
    ctx.quadraticCurveTo(0, -up + 2 * SAGS, half - 1.2, -up);
    ctx.quadraticCurveTo(half + 0.9, -0.7, half - 1, down);
    ctx.quadraticCurveTo(0, down + 2 * SAGS, -half + 1, down);
    ctx.quadraticCurveTo(-half - 0.9, -0.7, -half + 1.2, -up);
  };
  solid(ctx, outline, wool, shade, 1.3, () => {
    ctx.strokeStyle = shade;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (const { side, near } of spaced(22, turn, 0.5)) {
      ctx.moveTo(side * (half - 0.9), near * SAGS - up);
      ctx.lineTo(side * (half - 0.9), near * SAGS + down);
    }
    ctx.stroke();
  });
  // The shadow of the edge on the rest of it.
  ctx.strokeStyle = shade;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-half + 1.2, -up);
  ctx.quadraticCurveTo(0, -up + 2 * SAGS, half - 1.2, -up);
  ctx.stroke();
}

// ---------------------------------------------------------------- What is stiff

/** For the Fourth of July: stars around it, stripes on top, and a brim that curls up. */
function drawTopHat(ctx: Ctx, { tube, stripes, rim, shade }: Outfit, turn: number): void {
  const [low, high, flat] = [8.9, 16.6, 0.24];
  const top = 9.9;
  const wide = (up: number) => mix(low, top, up / high);
  // Its brim, from ear to ear.
  solid(ctx, () => ctx.ellipse(0, 0, 13.2, 13.2 * flat * 0.86, 0, 0, WHOLE), rim, '#182a63', 1.2);
  const body = () => {
    ctx.moveTo(-low, 0);
    ctx.lineTo(-top, -high);
    ctx.ellipse(0, -high, top, top * flat, 0, Math.PI, WHOLE);
    ctx.lineTo(low, 0);
    ctx.ellipse(0, 0, low, low * flat, 0, 0, Math.PI);
  };
  ctx.save();
  ctx.beginPath();
  body();
  ctx.clip();
  ctx.fillStyle = stripes;
  ctx.fillRect(-top, -high - 4, 2 * top, high + 8);
  // Each of its stripes is as wide as the gap to the next one.
  ctx.fillStyle = tube;
  const count = 9;
  for (let i = 0; i < count; i++) {
    const [from, to] = [
      around((i / count) * WHOLE, turn),
      around(((i + 0.5) / count) * WHOLE, turn),
    ];
    if (from.near < 0 && to.near < 0) continue;
    const ends = [from, to].map(({ side, near }) => (near < 0 ? Math.sign(side) : side));
    const depth = [from, to].map(({ near }) => Math.max(0, near));
    ctx.beginPath();
    ctx.moveTo(ends[0]! * top, -high + depth[0]! * top * flat);
    ctx.lineTo(ends[1]! * top, -high + depth[1]! * top * flat);
    ctx.lineTo(ends[1]! * low, depth[1]! * low * flat);
    ctx.lineTo(ends[0]! * low, depth[0]! * low * flat);
    ctx.fill();
  }
  // The band with its stars.
  const band = 5.4;
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.ellipse(0, -band, wide(band), wide(band) * flat, 0, Math.PI, 0, true);
  ctx.lineTo(low, 4);
  ctx.lineTo(-low, 4);
  ctx.fill();
  ctx.fillStyle = stripes;
  for (const { side, near } of spaced(8, turn)) {
    drawStar(ctx, side * wide(2.7), near * low * flat - 2.7, 1.75, near);
  }
  // The side away from the light.
  ctx.globalAlpha *= 0.2;
  ctx.fillStyle = '#0d1a40';
  ctx.beginPath();
  ctx.moveTo(4.6, 4);
  ctx.quadraticCurveTo(6.2, -high / 2, 5.4, -high - 4);
  ctx.lineTo(14, -high - 4);
  ctx.lineTo(14, 4);
  ctx.fill();
  ctx.restore();
  // Its top, which we see a bit of.
  ctx.fillStyle = shade.shirt;
  ctx.beginPath();
  ctx.ellipse(0, -high, top, top * flat, 0, 0, WHOLE);
  ctx.fill();
}

function drawStar(ctx: Ctx, x: number, y: number, r: number, near: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const at = (i / 10) * WHOLE - Math.PI / 2;
    const far = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(at) * far * near, y + Math.sin(at) * far);
  }
  ctx.fill();
}

/** For a birthday: a cone of paper with dots all over it, and a tassel on top. `back` is how far he wears it there. */
function drawPartyHat(
  ctx: Ctx,
  outfit: Outfit,
  flop: number,
  turn: number,
  back: number,
  bob: number,
): void {
  const { rim, stripes, tube } = outfit;
  const [half, high] = [7.8, 18];
  ctx.save();
  ctx.translate(-0.7 * back, -1.8 * Math.abs(back));
  ctx.rotate(-0.13 * back);
  // Strips of paper that swing along.
  ctx.lineCap = 'round';
  for (const [i, color] of [stripes, tube, stripes, rim, tube].entries()) {
    const lean = (i - 2) * (0.42 - 0.5 * bob) - flop * 0.5;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -high + 1);
    ctx.quadraticCurveTo(
      Math.sin(lean) * 3.4,
      -high - 4.4 * Math.cos(lean),
      Math.sin(lean * 1.7) * 5.4,
      -high - 4.6 * Math.cos(lean * 1.5) + 0.6,
    );
    ctx.stroke();
  }
  const cone = () => {
    ctx.moveTo(-half, 0);
    ctx.lineTo(-0.7, -high);
    ctx.lineTo(0.7, -high);
    ctx.lineTo(half, 0);
    ctx.quadraticCurveTo(0, 2 * 1.7, -half, 0);
  };
  solid(ctx, cone, tube, rim, 1.5, () => {
    ctx.fillStyle = stripes;
    for (const [up, count, from] of [
      [2.6, 8, 0],
      [7, 6, 0.5],
      [11.2, 4, 0],
    ] as const) {
      const wide = half * (1 - up / high);
      for (const { side, near } of spaced(count, turn, from)) {
        ctx.beginPath();
        ctx.ellipse(side * wide, near * 1.7 * (wide / half) - up, 1.35 * near, 1.35, 0, 0, WHOLE);
        ctx.fill();
      }
    }
  });
  // Its edge, cut into waves.
  ctx.fillStyle = stripes;
  ctx.beginPath();
  for (const side of [-1, 1]) disc(ctx, side * half, 0.1, 0.9);
  for (const { side, near } of spaced(22, turn)) {
    disc(ctx, side * half, near * 1.7 + 0.1, 1.15);
  }
  ctx.fill();
  ctx.restore();
}

/** A band with two hearts on springs, which bounce along with him. */
function drawHearts(ctx: Ctx, { shirt, rim, tube }: Outfit, flop: number, bob: number): void {
  // It goes over the top of his head, from ear to ear.
  ctx.lineCap = 'round';
  for (const [color, wide, up] of [
    [rim, 2.8, 0],
    [shirt, 1, 0.55],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(-9.6, 0.6 - up);
    ctx.bezierCurveTo(-8.6, -6.4 - up, 8.6, -6.4 - up, 9.6, 0.6 - up);
    ctx.stroke();
  }
  // At rest they hang back a little, and the slightest move makes them bounce.
  const back = 0.2 * flop + 0.45 * flop * (flop ** 2 - 1);
  for (const side of [-1, 1]) {
    const bend = 0.36 * side + back * (side < 0 ? 1 : 0.8);
    const [fromX, fromY] = [side * 4.6, -4.6];
    const long = 1 + 0.8 * bob;
    const [x, y] = [fromX + Math.sin(bend) * 12 * long, fromY - Math.cos(bend) * 11 * long];
    // The coils of a spring, seen from the side.
    const coil = (part: number): Spot => {
      const at = part * WHOLE * 4;
      const [along, out] = [part * 0.9 + Math.sin(at) * 0.05, Math.cos(at) * 1.7];
      return [
        fromX + (x - fromX) * along + Math.cos(bend) * out,
        fromY + (y - fromY) * along + Math.sin(bend) * out,
      ];
    };
    ctx.strokeStyle = '#9a93a6';
    ctx.lineWidth = 0.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(...coil(0));
    for (let i = 1; i <= 45; i++) ctx.lineTo(...coil(i / 45));
    ctx.stroke();
    ctx.fillStyle = rim;
    fillHeart(ctx, x, y - 1.6, 10.8, bend * 0.7);
    ctx.fillStyle = shirt;
    fillHeart(ctx, x, y - 1.7, 9, bend * 0.7);
    ctx.fillStyle = tube;
    ctx.beginPath();
    ctx.ellipse(x - 2, y - 3.6, 0.9, 1.5, 0.7 + bend * 0.7, 0, WHOLE);
    ctx.fill();
  }
}

/** What a bunny hat is made of, and how wide to each side and how high it is without its ears. */
const BUNNY = { fur: '#ffe2ec', shade: '#dd8fb0', inside: '#ff93ba', half: 10.3, high: 11.6 };
const BRIM_SHADE = '#d3b3cf';
/** How far from its middle the ears are, how long one is, and how wide to each side. */
const EARS = { apart: 5.5, long: 27.5, wide: 3.75 };

/** An ear from its root up: which way it goes there, and how wide it is to each side. */
function earShape(
  ctx: Ctx,
  long: number,
  angle: (part: number) => number,
  half: (part: number) => number,
  { from, to } = { from: 0, to: 1 },
): void {
  const [left, right]: [Spot[], Spot[]] = [[], []];
  let [x, y, before] = [0, 0, 0];
  for (let i = 0; i <= 40; i++) {
    // Its tip is round, so there are more of them up there.
    const part = 1 - (1 - i / 40) ** 1.6;
    const way = angle((part + before) / 2);
    x += Math.sin(way) * long * (part - before);
    y -= Math.cos(way) * long * (part - before);
    before = part;
    if (part < from || part > to) continue;
    const out = Math.max(0, half(part));
    left.push([x - Math.cos(way) * out, y - Math.sin(way) * out]);
    right.unshift([x + Math.cos(way) * out, y + Math.sin(way) * out]);
  }
  const [first, ...others] = [...left, ...right];
  ctx.moveTo(...first!);
  for (const spot of others) ctx.lineTo(...spot);
  ctx.closePath();
}

/**
 * For Easter: a soft one with the ears of a bunny. They lean back when he runs or turns
 * around, and one of them hangs over, but flies up when he comes down.
 */
function drawEars(ctx: Ctx, flop: number, turn: number, bob: number): void {
  const { fur, shade, inside, half, high } = BUNNY;
  const [much, aside] = [Math.abs(flop), Math.abs(turn)];
  const back = flop * (0.15 + 0.9 * (1 - much));
  const top = 0.5 * flop;
  /** With an edge all around, for pages that are as bright as it is. */
  const soft = (outline: (less: number) => void, depth: number) => {
    solid(ctx, outline, fur, shade, depth);
    ctx.beginPath();
    outline(0);
    ctx.stroke();
  };
  ctx.lineJoin = 'round';
  ctx.strokeStyle = shade;
  ctx.lineWidth = 0.7;
  const long = EARS.long * (1 + 0.3 * bob);
  const wide = EARS.wide * mix(1, 0.88, aside);
  const full = (part: number) =>
    part < 0.55
      ? wide * mix(0.6, 1, during(part, 0, 0.55))
      : wide * Math.sqrt(1 - ((part - 0.55) / 0.45) ** 2.2);
  // The one on the far side of his head first.
  const far = turn > 0 ? 1 : -1;
  for (const side of [far, -far]) {
    const hangs = side > 0;
    const root = 0.19 * side + back * (hangs ? 0.75 : 1);
    const more = hangs ? mix(0.5, 2.1, Math.min(1.1, much)) - 1.2 * bob : 0.05 * side + 0.7 * back;
    const angle = (part: number) => root + more * (hangs ? during(part, 0.34, 0.74) : part);
    ctx.save();
    ctx.translate(top + side * EARS.apart * Math.cos(TURNS * turn * 0.8), -high * 0.55);
    soft((less) => earShape(ctx, long, angle, (part) => full(part) - less), 0.8);
    // Its inside is turned the same way as he is.
    ctx.translate(0.8 * turn, 0);
    const less = mix(0.54, 0.42, aside);
    const pink = (part: number) => less * full(part) * Math.sqrt(1 - during(part, 0.78, 0.92));
    ctx.beginPath();
    earShape(ctx, long, angle, pink, { from: 0.1, to: 0.92 });
    ctx.fillStyle = inside;
    ctx.fill();
    ctx.restore();
  }
  soft(() => {
    ctx.moveTo(-half, 0);
    ctx.bezierCurveTo(-half, -high * 0.72, top - half * 0.6, -high, top, -high);
    ctx.bezierCurveTo(top + half * 0.6, -high, half, -high * 0.72, half, 0);
    ctx.quadraticCurveTo(0, 2 * SAGS, -half, 0);
  }, 1.7);
  drawFur(ctx, 8.8, 2.6, turn, BRIM_SHADE);
}

// ---------------------------------------------------------------- What hangs over

const SANTA_RED = '#dc3340';
const SANTA_SHADE = '#a81f2e';
const SANTA_LIGHT = '#ee6a70';
/** His nightcap: its color, in the shade and in the light, and its stripes. */
const NIGHTCAP = ['#4f73cf', '#34509a', '#8ba6e8'] as const;
const STRIPE = '#eaf0ff';
const PARTS = 40;

/** Long and soft: a Santa hat, or his nightcap, which has stripes and no fur. */
function drawFloppyHat(ctx: Ctx, flop: number, turn: number, night: boolean): void {
  const [color, shade, light] = night ? NIGHTCAP : [SANTA_RED, SANTA_SHADE, SANTA_LIGHT];
  const angle = flop * 1.95;
  const tip = { x: Math.sin(angle) * 14.5, y: -11 - Math.cos(angle) * 12 };
  const bend = { x: flop * 1.2, y: -27 };
  const along = (axis: 'x' | 'y', part: number) =>
    2 * bend[axis] * part * (1 - part) + tip[axis] * part ** 2;
  const wide = (part: number) => 1.5 + 7.2 * (1 - part) ** 1.05;
  /** On one side of its middle: -1 is the left when it stands up straight. */
  const edge = (part: number, side: number): Spot => {
    const [x, y] = [along('x', part), along('y', part)];
    const [dx, dy] = [along('x', part + 0.01) - x, along('y', part + 0.01) - y];
    const out = (side * wide(part)) / Math.hypot(dx, dy);
    return [x - dy * out, y + dx * out];
  };
  const outline = () => {
    for (let i = 0; i <= PARTS; i++) {
      const part = i / PARTS;
      disc(ctx, along('x', part), along('y', part), wide(part));
    }
  };
  const line = (from: number, to: number, side: number) => {
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) ctx.lineTo(...edge(mix(from, to, i / 12), side));
    ctx.stroke();
  };
  const stripes = () => {
    ctx.fillStyle = STRIPE;
    for (let i = 0; i < 4; i++) {
      const [from, to] = [0.06 + i * 0.25, 0.185 + i * 0.25];
      ctx.beginPath();
      for (const part of [from, (from + to) / 2, to]) ctx.lineTo(...edge(part, -1.2));
      for (const part of [to, (from + to) / 2, from]) ctx.lineTo(...edge(part, 1.2));
      ctx.fill();
    }
  };
  const over = Math.sign(flop) || 1;
  const { globalAlpha } = ctx;
  ctx.save();
  // Nothing of it comes out below the brim.
  ctx.beginPath();
  ctx.rect(-30, -50, 60, 50);
  ctx.clip();
  solid(ctx, outline, color, shade, 1.9, () => {
    if (night) stripes();
    ctx.lineCap = 'round';
    // The fold under the part that hangs over.
    ctx.globalAlpha = globalAlpha * Math.min(1, Math.abs(flop) * 1.4);
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1.3;
    line(0.9, 0.44, over);
    ctx.strokeStyle = light;
    ctx.lineWidth = 1.5;
    line(0.16, 0.55, -over * 0.62);
  });
  ctx.restore();
  drawPompom(ctx, tip.x, tip.y, night ? 3.5 : 4, angle);
  if (!night) return drawFur(ctx, 8.7, 2.7, turn);
  // It is turned up at its edge.
  const cuff = (less: number) => {
    const [half, up, down] = [10 - less, -2.7 + less, 2 - less];
    ctx.moveTo(-half, down - 1);
    ctx.quadraticCurveTo(-half, up, -half + 1.6, up);
    ctx.quadraticCurveTo(0, up + 1.6 * SAGS, half - 1.6, up);
    ctx.quadraticCurveTo(half, up, half, down - 1);
    ctx.quadraticCurveTo(half, down + 0.6, half - 1.6, down + 0.6);
    ctx.quadraticCurveTo(0, down + 2.6 * SAGS, -half + 1.6, down + 0.6);
    ctx.quadraticCurveTo(-half, down + 0.6, -half, down - 1);
  };
  solid(ctx, cuff, STRIPE, '#b3c0dd', 1.1);
}

/** Brown, with the face of a turkey, and its tail behind that. */
function drawTurkeyHat(ctx: Ctx, turn: number, bob: number): void {
  const { color, shade, beak, beakShade, red, redShade, tail, half, high, eyes } = TURKEY_HAT;
  // The wheel is at the back of his head, and we see less of it from the side.
  const behind = around(Math.PI, turn).side;
  ctx.save();
  ctx.translate(behind * 5.2, -tail.up);
  ctx.rotate(0.3 * behind);
  ctx.scale(tail.size * (1 - 0.34 * Math.abs(behind)), tail.size);
  for (const step of fromTheSides(tail.count)) {
    ctx.save();
    // They open up a bit more when he comes down.
    ctx.rotate((step * 2 * tail.spread * (1 - 0.5 * bob)) / (tail.count - 1));
    for (const { color: band, long, wide } of BANDS) {
      trace(ctx, featherShape(long, wide));
      ctx.fillStyle = band;
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
  const shape = { half, high, top: 0 };
  solid(
    ctx,
    () => dome(ctx, shape),
    color,
    shade,
    1.6,
    () => {
      shine(ctx, -4, -6.6, 2.2, 0.6);
      ctx.lineWidth = 2;
      ctx.strokeStyle = shade;
      ctx.beginPath();
      ctx.moveTo(-half, -0.6);
      ctx.quadraticCurveTo(0, 2 * SAGS - 0.6, half, -0.6);
      ctx.stroke();
    },
  );
  // What hangs down over its beak, and its beak.
  const nose = around(0, turn);
  const [x, y] = [nose.side * (half + 0.6), nose.near * SAGS - 4.4];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const lobe = (dx: number, long: number, wide: number) => {
    for (const [paint, more] of [
      [redShade, 1],
      [red, 0],
    ] as const) {
      ctx.strokeStyle = paint;
      ctx.lineWidth = wide + more;
      ctx.beginPath();
      ctx.moveTo(x + dx, y + 1.4);
      ctx.lineTo(x + dx + 1.4 * bob, y + 1.4 + long);
      ctx.stroke();
    }
  };
  lobe(-1.1 * nose.near, 3.4, 1.9);
  lobe(1.1 * nose.near, 2.6, 1.9);
  for (const angle of [-0.44, 0.44]) {
    const { side, near } = around(angle, turn);
    if (near < 0.1) continue;
    const [atX, atY] = [side * half * 0.86, near * SAGS - eyes.up];
    for (const [paint, r, dx] of [
      [shade, eyes.r + 0.45, 0],
      ['#ffffff', eyes.r, 0],
      ['#23272e', 1.25, 0.7 * turn],
    ] as const) {
      ctx.fillStyle = paint;
      ctx.beginPath();
      ctx.ellipse(atX + dx, atY + (dx === 0 ? 0 : 0.2), r * (0.4 + 0.6 * near), r, 0, 0, WHOLE);
      ctx.fill();
    }
  }
  ctx.fillStyle = beak;
  ctx.strokeStyle = beakShade;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  const [wide, out] = [2.7 * (0.35 + 0.65 * nose.near), 3.4 * nose.side];
  ctx.moveTo(x - wide, y - 0.6);
  ctx.quadraticCurveTo(x + out * 0.4, y - 2.2, x + wide, y - 0.6);
  ctx.quadraticCurveTo(x + out + 0.5, y + 1, x + out, y + 2.9);
  ctx.quadraticCurveTo(x + out * 0.4 - 0.5, y + 1.4, x - wide, y - 0.6);
  ctx.fill();
  ctx.stroke();
}

/**
 * Around the middle of its brim. The tip of a Santa hat hangs over to one side:
 * all the way to the left at -1, straight up at 0, and all the way to the right at 1.
 * `worn` is where he is turned to with it on. Without him, its front is on the other
 * side of where a tip would be. `bob` pulls it up, or presses it down (below 0), and `spin` is
 * for one with a propeller.
 */
export function drawHat(
  ctx: Ctx,
  outfit: Outfit,
  flop: number,
  worn?: number,
  bob = 0,
  spin: Spin = AT_REST,
): void {
  const turn = worn ?? Math.max(-1, Math.min(1, -1.6 * flop));
  const gives = GIVES[outfit.hat] * bob;
  ctx.save();
  ctx.scale(1 - 0.45 * gives, 1 + gives);
  if (outfit.hat === 'santa' || outfit.hat === 'nightcap') {
    drawFloppyHat(ctx, flop, turn, outfit.hat === 'nightcap');
  } else if (outfit.hat === 'cap') drawCap(ctx, outfit, turn);
  else if (outfit.hat === 'flat') drawFlatCap(ctx, turn);
  else if (outfit.hat === 'hearts') drawHearts(ctx, outfit, flop, bob);
  else if (outfit.hat === 'ears') drawEars(ctx, flop, turn, bob);
  else if (outfit.hat === 'knit') drawKnitHat(ctx, outfit, flop, turn, bob);
  else if (outfit.hat === 'party') drawPartyHat(ctx, outfit, flop, turn, worn ?? 0, bob);
  else if (outfit.hat === 'witch') drawWitchHat(ctx, flop, turn);
  else if (outfit.hat === 'turkey') drawTurkeyHat(ctx, turn, bob);
  else if (outfit.hat === 'beanie') drawBeanie(ctx, turn, bob, spin);
  else if (outfit.hat === 'vampire') drawVampireHat(ctx, turn);
  else if (outfit.hat === 'pumpkin') drawPumpkinHat(ctx, flop, turn, bob);
  else if (outfit.hat === 'pirate') drawPirateHat(ctx, flop, turn);
  else drawTopHat(ctx, outfit, turn);
  ctx.restore();
}

/** As it is on the logo. */
const AT_REST: Spin = { angle: Math.PI / 2, blur: 0 };

/** Without the hat that Dan has below them: on a band, which bends to its shape until it is on the logo. */
function drawLogoEars(ctx: Ctx, flop: number, part: number): void {
  const [first, last] = [LOGO_EARS[0]!, LOGO_EARS.at(-1)!];
  const bend = 1 - part;
  const band = () => {
    ctx.beginPath();
    ctx.moveTo(first.x - 3 * bend, 4.5 * bend);
    ctx.bezierCurveTo(
      first.x - 2 * bend,
      -3 * bend,
      last.x + 2 * bend,
      -3 * bend,
      last.x + 3 * bend,
      4.5 * bend,
    );
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.globalAlpha *= Math.min(1, 4 * bend);
  for (const [color, width] of [
    [EAR_COLORS.edge, 2.6],
    [EAR_COLORS.inside, 1.4],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    band();
  }
  ctx.restore();
  for (const { x, tilt, wide, high, fur, inside } of LOGO_EARS) {
    ctx.save();
    ctx.translate(x, 0);
    ctx.rotate((tilt / 180) * Math.PI + 0.24 * flop * bend);
    ctx.scale(wide, high);
    trace(ctx, fur);
    ctx.fillStyle = EAR_COLORS.fur;
    ctx.fill();
    ctx.strokeStyle = EAR_COLORS.edge;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    trace(ctx, inside);
    ctx.fillStyle = EAR_COLORS.inside;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The one that he puts on the logo. `part` goes from 0 in his hands to 1, where it looks like it does on the page. */
export function drawLogoHat(ctx: Ctx, outfit: Outfit, flop: number, part: number): void {
  if (outfit.hat === 'ears') return drawLogoEars(ctx, flop, part);
  // The tip of a Santa hat hangs over to the right there, and that of a wizard, too.
  const [santa, witch] = [outfit.hat === 'santa', outfit.hat === 'witch'];
  const leans = mix(flop, santa || witch ? 1 : 0, part);
  // The buckle of that one ends up in the middle, and so does the face of a turkey.
  const faces = witch || outfit.hat === 'turkey';
  const turn = faces ? Math.max(-1, Math.min(1, -1.6 * leans)) * (1 - part) : undefined;
  drawHat(ctx, outfit, leans, turn);
}

/** How soft each of them is. */
const GIVES = {
  santa: 0.42,
  nightcap: 0.42,
  knit: 0.42,
  flat: 0.3,
  cap: 0.24,
  party: 0.2,
  top: 0.14,
  hearts: 0,
  ears: 0.36,
  witch: 0.26,
  vampire: 0.14,
  pumpkin: 0.16,
  pirate: 0.18,
  turkey: 0.3,
  beanie: 0.24,
};
