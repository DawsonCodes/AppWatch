/**
 * What Dan is up to on April Fools' Day (see danPlays.ts for how these work, and beanie.ts for the
 * hat that he flies with): a can that has no nuts in it, glasses with a nose, a cushion that
 * makes a noise, a flag in his launcher, and a banana. He is the one who slips on its peel.
 */

import { drawFist, SKIN } from './danLooks.ts';
import type { Game, Hands } from './danPlays.ts';
import { circle, during, limb, mix } from './drawing.ts';
import type { Spot } from './drawing.ts';
import type { Point } from './fireworks.ts';

type Ctx = CanvasRenderingContext2D;

const between = (from: Point, to: Point, part: number): Point => ({
  x: mix(from.x, to.x, part),
  y: mix(from.y, to.y, part),
});
/** Up, and down again later. */
const while_ = (time: number, from: number, to: number, soft = 0.25) =>
  during(time, from, from + soft) - during(time, to - soft, to);
/** From 0 to 1 and back, as something that jumps. */
const arc = (part: number) => Math.sin(Math.min(1, Math.max(0, part)) * Math.PI);
const LIPS = { x: 0.4, y: -58.6 };
/** Where his hands are when he takes something out from behind his back, or puts it away. */
const POCKETS: readonly [Point, Point] = [
  { x: -13, y: -30 },
  { x: 13, y: -30 },
];
const laughing = (time: number) => {
  const open = 0.62 + 0.25 * Math.sin(time * 17);
  return { look: 0, gaze: 0.1, eyes: 0.12, brows: 0.8, open, wide: 1.2, smile: 1.45 };
};

// ---------------------------------------------------------------- No nuts

const NUTS_S = 6.6;
/** He turns the lid, it comes off, and he can't stop laughing. */
const [TWISTS, POPS, LAUGHS] = [1.45, 2.3, 2.85] as const;
const CAN = { half: 7, high: 17 };
const SNAKES = [
  { vx: -46, vy: -196, color: '#3fb56b', stripe: '#d7f7a8' },
  { vx: 9, vy: -232, color: '#f0588a', stripe: '#ffd3e2' },
  { vx: 58, vy: -186, color: '#4c8df6', stripe: '#d3e6ff' },
] as const;
const FALLS = 330;

function canAt(time: number): Point {
  const out = during(time, 0.05, 0.45);
  const shakes = while_(time, 0.65, 1.3, 0.15) * Math.sin(time * 34) * 1.6;
  const kicks = 4 * during(time, POPS, POPS + 0.05) * (1 - during(time, POPS + 0.08, POPS + 0.4));
  const lower = during(time, LAUGHS, LAUGHS + 0.4);
  const at = between({ x: -4, y: -36 }, { x: -13, y: -31 }, lower);
  const from = { x: -13, y: -30 };
  const now = between(from, at, out);
  return { x: now.x + shakes, y: now.y + kicks - 0.4 * Math.abs(shakes) };
}

function nutsHands(time: number): Hands {
  const can = canAt(time);
  const onLid = { x: can.x + 2, y: can.y - CAN.high / 2 - 3.2 };
  const turning = while_(time, TWISTS, POPS, 0.1) * Math.sin((time - TWISTS) * 15) * 3.4;
  const reaches = during(time, 1.05, TWISTS);
  let near = between(POCKETS[1], { x: onLid.x + turning, y: onLid.y }, reaches);
  // It flies out of his hand.
  near = between(near, { x: 23, y: -62 }, during(time, POPS, POPS + 0.12));
  const belly = { x: 5.5, y: -35 + 1.2 * Math.sin(time * 17) };
  near = between(near, belly, during(time, LAUGHS - 0.1, LAUGHS + 0.25));
  // He even has to wipe away a tear.
  near = between(near, { x: 8.4, y: -64.5 }, while_(time, 4.5, 5.6, 0.28));
  const ends = during(time, NUTS_S - 0.5, NUTS_S - 0.1);
  return [
    between({ x: can.x - CAN.half + 1, y: can.y + 1 }, POCKETS[0], ends),
    between(near, POCKETS[1], ends),
  ];
}

function drawCanOfNuts(ctx: Ctx, time: number): void {
  const { half, high } = CAN;
  const top = -high / 2;
  const isOpen = time > POPS;
  ctx.fillStyle = '#9d5a12';
  ctx.beginPath();
  ctx.roundRect(-half - 0.6, top - 0.6, 2 * half + 1.2, high + 1.2, 2);
  ctx.fill();
  ctx.fillStyle = '#e8912d';
  ctx.beginPath();
  ctx.roundRect(-half, top, 2 * half, high, 1.6);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(-half, top + 4, 2 * half, 8.6);
  // Two nuts on its label.
  for (const [x, tilt] of [
    [-2.6, -0.5],
    [2.7, 0.55],
  ] as const) {
    for (const [color, room] of [
      ['#8a5220', 0.5],
      ['#c98a45', 0],
    ] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, top + 8.3, 1.7 + room, 3 + room, tilt, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ffffff40';
  ctx.fillRect(-half + 1.4, top + 1, 1.8, high - 2);
  ctx.fillStyle = isOpen ? '#5b3410' : '#c9d2de';
  ctx.beginPath();
  if (isOpen) ctx.ellipse(0, top + 0.2, half - 0.4, 1.7, 0, 0, Math.PI * 2);
  else ctx.roundRect(-half - 0.9, top - 3, 2 * half + 1.8, 3.8, 1.2);
  ctx.fill();
  if (isOpen) return;
  ctx.fillStyle = '#eef2f7';
  ctx.fillRect(-half - 0.2, top - 2.4, 2 * half + 0.4, 1);
}

/** A spring in a sock: it is all coiled up at first, and wriggles on its way. */
function drawSnake(ctx: Ctx, from: Point, since: number, index: number): void {
  const { vx, vy, color, stripe } = SNAKES[index]!;
  const lies = since > 1.42;
  const fades = Math.min(1, (1.9 - since) * 4);
  if (fades <= 0) return;
  const placeAt = (time: number): Point => ({
    x: from.x + vx * time,
    y: Math.min(-2.5, from.y + vy * time + (FALLS / 2) * time * time),
  });
  const head = placeAt(since);
  const before = placeAt(Math.max(0, since - 0.05));
  const way = Math.atan2(head.y - before.y, head.x - before.x);
  const long = 30 * Math.min(1, since / 0.13);
  ctx.save();
  ctx.globalAlpha *= fades;
  ctx.translate(head.x, head.y);
  ctx.rotate(lies ? 0 : way);
  const body: Spot[] = [];
  for (let along = 0; along <= 1; along += 1 / 14) {
    const waves = 3.6 * Math.sin(along * 11 - since * 26 + index) * Math.min(1, 3 * along);
    body.push([-along * long, lies ? Math.min(0, waves) : waves]);
  }
  limb(ctx, '#1f294066', 6.6, ...body);
  limb(ctx, color, 5.4, ...body);
  for (let i = 3; i < body.length - 1; i += 3) limb(ctx, stripe, 5.4, body[i]!, body[i + 1]!);
  ctx.fillStyle = color;
  circle(ctx, 1.4, 0, 3.7);
  limb(ctx, '#d8344a', 1, [4.6, 0.4], [7.4, 0.9]);
  ctx.fillStyle = '#ffffff';
  circle(ctx, 2.6, -1.9, 1.5);
  ctx.fillStyle = '#14181f';
  circle(ctx, 3.1, -1.9, 0.75);
  ctx.restore();
}

const nuts: Game = {
  seconds: [NUTS_S, NUTS_S],
  hands: nutsHands,
  face(time) {
    if (time < TWISTS)
      return { look: 0, eyes: 0.95, brows: 0.6, quirk: 0.5, wide: 1.1, smile: 1.3 };
    if (time < POPS) {
      return { look: -0.2, gaze: -0.8, eyes: 0.7, brows: -0.1, quirk: 0.9, wide: 1.05, smile: 1.3 };
    }
    if (time < LAUGHS) {
      return {
        look: 0,
        gaze: 1,
        eyes: 1.4,
        brows: 1,
        frown: -1,
        open: 0.95,
        wide: 0.7,
        smile: 0.2,
      };
    }
    if (time < 5.6) return laughing(time);
    return { look: 0.2, eyes: 0.7, brows: 0.5, open: 0.2, wide: 1.1, smile: 1.35 };
  },
  draw(ctx, time, [far], grown) {
    const at = { x: far.x + (CAN.half - 1) * grown, y: far.y - 1 };
    const since = time - POPS;
    // They come out of it, so it is in front of where they start.
    if (since > 0) {
      const from = { x: canAt(POPS).x, y: canAt(POPS).y - CAN.high / 2 };
      SNAKES.forEach((_, index) => drawSnake(ctx, from, since, index));
      const flies = { x: from.x + 6 + 74 * since, y: from.y - 128 * since + 200 * since * since };
      ctx.save();
      ctx.globalAlpha *= Math.max(0, Math.min(1, (1 - since) * 4));
      ctx.translate(flies.x, flies.y);
      ctx.rotate(since * 13);
      ctx.fillStyle = '#c9d2de';
      ctx.beginPath();
      ctx.roundRect(-CAN.half - 0.9, -1.9, 2 * CAN.half + 1.8, 3.8, 1.2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.scale(grown, grown);
    drawCanOfNuts(ctx, time);
    ctx.restore();
    const around = { angle: -Math.PI / 2, side: 1, thick: 6 };
    drawFist(ctx, [far.x, far.y], around, 0, grown);
  },
};

// ---------------------------------------------------------------- Who is that?

const GLASSES_S = 7;
/** They are on his nose from here to there. */
const [WORN_FROM, WORN_TO] = [1.05, 6.05] as const;
/** With both hands, at the ends of the frame. */
const FRAME = 9.6;
const FACE = { x: 0, y: -63.6 };

/** Where the glasses are while he has them in his hands. */
function glassesAt(time: number): Point & { grown: number } {
  const chest = { x: 0, y: -44 };
  const up = during(time, 0.45, WORN_FROM - 0.1) - during(time, WORN_TO + 0.1, WORN_TO + 0.45);
  const grown = during(time, 0.12, 0.42) - during(time, WORN_TO + 0.4, WORN_TO + 0.65);
  return { ...between(chest, FACE, up), grown };
}

export const wearsGlasses = (time: number) => time > WORN_FROM && time < WORN_TO;
/** His fake eyebrows, up and down. */
const wiggle = (time: number) =>
  while_(time, 1.55, 2.6, 0.15) * Math.abs(Math.sin((time - 1.55) * 9.4));

const disguised: Game = {
  seconds: [GLASSES_S, GLASSES_S],
  hands(time) {
    const { x, y } = glassesAt(time);
    const holds = (side: number): Point => ({ x: x + side * FRAME, y: y + 0.6 });
    const lets = while_(time, WORN_FROM + 0.05, WORN_TO, 0.3);
    const out = during(time, 0, 0.35) - during(time, GLASSES_S - 0.4, GLASSES_S);
    // One hand on his hip, and with the other one he twirls his mustache.
    const twirls = while_(time, 4.1, 5.5, 0.3);
    const round = (time - 4.1) * 13;
    const curl = { x: 9.4 + 1.4 * Math.cos(round), y: -60.6 + 1.4 * Math.sin(round) };
    const right = between({ x: 11.5, y: -30.5 }, curl, twirls);
    return [
      between(POCKETS[0], between(holds(-1), { x: -11.5, y: -30.5 }, lets), out),
      between(POCKETS[1], between(holds(1), right, lets), out),
    ];
  },
  face(time) {
    if (time < WORN_FROM) return { look: 0, eyes: 0.8, brows: 0.4, wide: 1.1, smile: 1.3 };
    if (time > WORN_TO) return { ...laughing(time), open: 0.5 };
    if (time < 2.7) return { look: 0, eyes: 0.9, brows: wiggle(time), wide: 1.1, smile: 1.2 };
    // Nobody knows him like that.
    const sneaks = time < 4.1 ? 1.1 * Math.sin((time - 2.7) * 4.6) : 0.2;
    return { look: sneaks, eyes: 0.75, brows: 0.2, quirk: time < 4.1 ? 0 : 0.8, smile: 1 };
  },
  draw(ctx, time, [far, near], grown) {
    if (!wearsGlasses(time)) {
      const { grown: there } = glassesAt(time);
      ctx.save();
      ctx.translate((far.x + near.x) / 2, (far.y + near.y) / 2 - 0.6);
      ctx.scale(there * grown, there * grown);
      drawGlasses(ctx, 0);
      ctx.restore();
    }
    const holds = 1 - while_(time, WORN_FROM + 0.05, WORN_TO, 0.2);
    for (const [hand, side] of [
      [far, -1],
      [near, 1],
    ] as const) {
      const temple = { angle: Math.PI / 2, side, thick: 1.4 };
      drawFist(ctx, [hand.x, hand.y], temple, 0, holds * grown);
    }
  },
};

/** Around the middle of his eyes: a frame, a nose, and very big eyebrows, which are `up` or not. */
export function drawGlasses(ctx: Ctx, up: number): void {
  ctx.lineCap = ctx.lineJoin = 'round';
  // His mustache hides his mouth.
  ctx.fillStyle = '#1c1f26';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 3.6);
    ctx.bezierCurveTo(side * 3, 2.9, side * 6, 4.6, side * 9.4, 3.2);
    ctx.bezierCurveTo(side * 9, 7.2, side * 4.4, 9, 0, 6.8);
    ctx.fill();
  }
  ctx.strokeStyle = '#ffffff45';
  ctx.lineWidth = 0.6;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 2.6, 5.7);
    ctx.quadraticCurveTo(side * 5, 7, side * 7.8, 4.9);
    ctx.stroke();
  }
  ctx.strokeStyle = '#14171d';
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#ffffff30';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(side * 4.9, -0.4, 3.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side * 8.5, -0.9);
    ctx.lineTo(side * 10.6, -1.4);
    ctx.stroke();
    // Bushy.
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.moveTo(side * 1.9, -5.6 - 2.6 * up);
    ctx.quadraticCurveTo(side * 5, -8.2 - 3.4 * up, side * 8.8, -5.1 - 2.2 * up);
    ctx.stroke();
  }
  // The nose is in front of all of it.
  for (const [color, room] of [
    ['#a65f4b', 0.55],
    ['#f2a488', 0],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-1.1 - room, -1.9);
    ctx.bezierCurveTo(-1.5 - room, 0.6, -4.1 - room, 1, -3.7 - room, 3.4);
    ctx.bezierCurveTo(-3.4 - room, 5.9 + room, 3.4 + room, 5.9 + room, 3.7 + room, 3.4);
    ctx.bezierCurveTo(4.1 + room, 1, 1.5 + room, 0.6, 1.1 + room, -1.9);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff90';
  circle(ctx, -1.3, 2.4, 0.85);
  ctx.fillStyle = '#a65f4b';
  for (const side of [-1, 1]) circle(ctx, side * 1.35, 4.4, 0.45);
}

/** The same on his face, `turned` to one side with that, at this point in time. */
export function drawWornGlasses(ctx: Ctx, time: number, turned: number): void {
  if (!wearsGlasses(time)) return;
  ctx.save();
  ctx.translate(2.6 * turned, FACE.y);
  drawGlasses(ctx, wiggle(time));
  ctx.restore();
}

// ---------------------------------------------------------------- Excuse me

const CUSHION_S = 8;
/** He blows it up, holds it out to the side, puts it down behind him, and sits down on it. */
const [BLOWN_FROM, BLOWN_TO] = [0.6, 2.2] as const;
const [ASIDE, BEHIND_AT, PUSHES, LIES] = [2.7, 2.75, 3.15, 3.45] as const;
const [SQUATS, TOUCHES, EMPTY, RISES] = [3.85, 4.3, 5.7, 6.1] as const;
const AT_SIDE = { x: 25, y: -30 };

/** How far down he is, from 0 to 1. */
const squatting = (time: number) =>
  during(time, SQUATS, TOUCHES) - during(time, RISES, RISES + 0.4);

function cushionAt(time: number): Point & { full: number; flat: number; turned: number } {
  const breaths = BLOWN_TO - BLOWN_FROM;
  const part = Math.min(1, Math.max(0, (time - BLOWN_FROM) / breaths));
  // Three of them.
  const blown = (Math.floor(part * 3) + during((part * 3) % 1, 0.25, 0.9)) / 3;
  const pressed = during(time, TOUCHES, EMPTY);
  const full = Math.min(1, blown) * (1 - 0.92 * pressed);
  const chest = { x: LIPS.x, y: LIPS.y + 14.5 };
  const side = between(chest, AT_SIDE, during(time, BLOWN_TO + 0.05, ASIDE));
  // Down next to him first, and then he pushes it behind him.
  const ground = -1.9 - 4 * full;
  const lowered = during(time, BEHIND_AT, PUSHES);
  return {
    x: mix(mix(side.x, 21, lowered), 0, during(time, PUSHES - 0.03, LIES + 0.1)),
    y: mix(side.y, ground, lowered),
    full,
    flat: during(time, BEHIND_AT, PUSHES),
    turned: during(time, BLOWN_TO + 0.05, ASIDE) * (1 - lowered),
  };
}

/** Before that he has it in his hands, in front of him. */
export const isBehindHim = (time: number) => time > BEHIND_AT;

/** Around its middle. Its end is at the top, or to the right when it lies there. */
export function drawCushion(ctx: Ctx, time: number): void {
  const { x, y, full, flat, turned } = cushionAt(time);
  const there = during(time, 0.1, 0.4) - during(time, CUSHION_S - 0.75, CUSHION_S - 0.45);
  if (there <= 0.01) return;
  const noise = time > TOUCHES && time < EMPTY ? Math.sin(time * 90) : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(mix(0.5 * turned, Math.PI / 2, flat));
  ctx.scale(there, there);
  // Lying there, it is seen from the side.
  const wide = mix(6 + 4.6 * full, 1.5 + 4 * full, flat);
  const long = mix(7 + 1.8 * full, 11, flat);
  ctx.lineJoin = 'round';
  for (const [color, room] of [
    ['#a83562', 0.7],
    ['#ee6f9d', 0],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, wide + room, long + room, 0, 0, Math.PI * 2);
    ctx.fill();
    // What the air comes out of flutters.
    ctx.beginPath();
    ctx.moveTo(-1.5 - room, -long + 1.5);
    ctx.lineTo(-2.6 - room + noise, -long - 3.6 - room);
    ctx.lineTo(2.6 + room + noise, -long - 3.6 - room);
    ctx.lineTo(1.5 + room, -long + 1.5);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff66';
  ctx.beginPath();
  ctx.ellipse(-wide * 0.42, -long * 0.3, wide * 0.17, long * 0.3, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (time < TOUCHES || time > EMPTY + 0.2) return;
  // Pffffft!
  for (let i = 0; i < 5; i++) {
    const part = ((time - TOUCHES) * 2.1 + i / 5) % 1;
    const strong = Math.min(1, (EMPTY + 0.2 - time) * 2);
    ctx.globalAlpha = 0.75 * strong * (1 - part);
    ctx.fillStyle = '#b9d59a';
    circle(ctx, 17 + part * 27, -5 - part * (3 + 4 * (i % 3)), 1.6 + 3.4 * part);
  }
  ctx.globalAlpha = 1;
}

const cushion: Game = {
  seconds: [CUSHION_S, CUSHION_S],
  // It isn't in his hands for long.
  around: true,
  hands(time) {
    const { x, y } = cushionAt(time);
    const top = { x, y: y - 10.5 };
    const out = during(time, 0, 0.35);
    // One hand takes it to the side, and puts it down.
    const lets = during(time, BLOWN_TO, BLOWN_TO + 0.25);
    const down = during(time, PUSHES + 0.08, LIES + 0.1);
    const near = between(
      { x: top.x + 5, y: top.y + 2.6 },
      { x: Math.max(14, x - 3), y: y - 5 },
      lets,
    );
    const far = between({ x: top.x - 5, y: top.y + 2.6 }, POCKETS[0], lets);
    const sits = squatting(time);
    // Did you hear that? It wasn't him.
    const giggles = while_(time, RISES + 0.45, CUSHION_S - 0.15, 0.25);
    const rests = (side: number): Point =>
      between({ x: side * 13, y: -30 }, { x: side * 12.5, y: -26 }, sits);
    const mouth = { x: 4.2, y: -53.6 };
    return [
      between(POCKETS[0], between(far, rests(-1), lets), out),
      between(between(POCKETS[1], between(near, rests(1), down), out), mouth, giggles),
    ];
  },
  face(time) {
    if (time < BLOWN_TO) {
      const part = ((time - BLOWN_FROM) / (BLOWN_TO - BLOWN_FROM)) * 3;
      const blows = time > BLOWN_FROM ? during(part % 1, 0.2, 0.4) : 0;
      const lips = { open: 0.2, wide: 0.35, smile: 0.1 };
      return { look: 0, gaze: -0.7, eyes: 1 - 0.7 * blows, brows: 0.3, puff: 0.9 * blows, ...lips };
    }
    if (time < SQUATS) {
      return { look: time > LIES ? 0 : 0.7, gaze: -0.5, eyes: 0.9, brows: 0.5, smile: 1.35 };
    }
    if (time < TOUCHES) return { look: 0, eyes: 0.8, brows: 0.3, wide: 1.1, smile: 1.35 };
    if (time < EMPTY) {
      // Oh!
      const lips = { open: 0.5, wide: 0.45, smile: 0 };
      return { look: 0.35 * Math.sin(time * 6), eyes: 1.35, brows: 1, frown: -0.7, ...lips };
    }
    const around = Math.sin((time - EMPTY) * 4.4);
    return { look: around, gaze: 0.2, eyes: 0.85, brows: 0.7, wide: 0.9, smile: 1.2 };
  },
  draw(ctx, time, [far, near], grown) {
    if (!isBehindHim(time)) drawCushion(ctx, time);
    const holds = during(time, 0.1, 0.35) * grown;
    const end = { angle: -Math.PI / 2, thick: 2 };
    const both = 1 - during(time, BLOWN_TO, BLOWN_TO + 0.2);
    drawFist(ctx, [far.x, far.y], { ...end, side: 1 }, 0, holds * both);
    const still = 1 - during(time, PUSHES + 0.05, PUSHES + 0.18);
    drawFist(ctx, [near.x, near.y], { ...end, side: -1 }, 0, holds * still);
  },
};

// ---------------------------------------------------------------- A pie for you

const TREAT_S = 5.2;
/** He winds up, and lets go of it. */
const WINDS_UP = 1.95;
export const THROWS_AT = 2.5;

const tray = (time: number): Point => {
  const out = between(POCKETS[1], { x: 14, y: -46 }, during(time, 0.05, 0.45));
  const back = between(out, { x: 23, y: -60 }, during(time, WINDS_UP, WINDS_UP + 0.32));
  return between(back, { x: 5, y: -58 }, during(time, THROWS_AT - 0.16, THROWS_AT + 0.02));
};

/** From above, more or less, with a lot of cream on it. */
export function drawCreamPie(ctx: Ctx): void {
  const oval = (color: string, y: number, wide: number, high: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, y, wide, high, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  oval('#8f9aab', 1.6, 11, 3.4);
  oval('#d3dae4', 0.9, 11, 3.2);
  oval('#a86a2c', -0.4, 9.7, 3.2);
  oval('#e0a55c', -1.1, 9.4, 2.9);
  for (const [color, room] of [
    ['#d9cdbb', 0.6],
    ['#fffaf0', 0],
  ] as const) {
    ctx.fillStyle = color;
    for (const [x, y, r] of [
      [-5.6, -2.6, 2.7],
      [5.6, -2.6, 2.7],
      [-2.4, -4.3, 3.2],
      [2.7, -4.2, 3.1],
      [0.2, -6.7, 2.7],
    ] as const) {
      circle(ctx, x, y, r + room);
    }
  }
  ctx.fillStyle = '#d8283f';
  circle(ctx, 0.3, -9.8, 1.7);
  ctx.fillStyle = '#ffffffb0';
  circle(ctx, -0.2, -10.4, 0.55);
}

const creampie: Game = {
  seconds: [TREAT_S, TREAT_S],
  hands(time) {
    const hand = tray(time);
    const laughs = while_(time, THROWS_AT + 0.45, TREAT_S - 0.1, 0.3);
    const shakes = 1.2 * Math.sin(time * 17);
    return [
      between(POCKETS[0], { x: -4.5, y: -35 + shakes }, laughs),
      between(
        between(hand, POCKETS[1], during(time, THROWS_AT + 0.25, THROWS_AT + 0.6)),
        { x: 5, y: -34.5 - shakes },
        laughs,
      ),
    ];
  },
  face(time) {
    if (time < 1.1) return { look: 0.8, gaze: -0.2, eyes: 1, brows: 0.6, open: 0.2, smile: 1.25 };
    // He has an idea.
    if (time < WINDS_UP) {
      return { look: 0, eyes: 0.6, brows: 0.1, quirk: 1, frown: 0.4, wide: 1.1, smile: 1.4 };
    }
    if (time < THROWS_AT + 0.35) {
      return { look: 0, eyes: 0.7, brows: -0.5, frown: 0.7, open: 0.5, wide: 1.1, smile: 1.1 };
    }
    return laughing(time);
  },
  draw(ctx, time, [, near], grown) {
    if (time > THROWS_AT) return;
    ctx.save();
    ctx.translate(near.x, near.y - 3.6);
    ctx.scale(grown, grown);
    drawCreamPie(ctx);
    ctx.restore();
    // Flat under it.
    ctx.fillStyle = SKIN;
    circle(ctx, near.x, near.y, 3.2);
    limb(ctx, SKIN, 2.1, [near.x - 4, near.y - 1.4], [near.x + 4.2, near.y - 1.4]);
  },
};

// ---------------------------------------------------------------- A banana

const BANANA_S = 5.9;
/** He peels it, one strip after the other, and eats it. */
const PEELS = [0.65, 1.1, 1.55] as const;
const BITES = [2.45, 3.25, 4.05] as const;
const BITE_S = 0.55;
/** Where it opens, from the end that he holds it by. */
const [OPENS, TIP] = [8.5, 23] as const;

const peeled = (time: number) =>
  PEELS.reduce((sum, at) => sum + during(time, at, at + 0.34), 0) / PEELS.length;
const bites = (time: number) => BITES.filter((at) => time > at + 0.12).length;

function bananaHands(time: number): Hands {
  const out = during(time, 0, 0.4);
  const eats = Math.max(...BITES.map((at) => while_(time, at - 0.28, at + 0.42, 0.24)));
  // What is left of it goes up to his mouth.
  const top = OPENS + (TIP - OPENS) * (1 - bites(time) / BITES.length);
  // Lower while he peels it, or his other hand would be in front of his eyes.
  const chest = between(
    { x: -11, y: -31.5 },
    { x: -8.5, y: -38.5 },
    during(time, PEELS[2] + 0.4, BITES[0] - 0.3),
  );
  const mouth = { x: LIPS.x - 5.5, y: LIPS.y + top * 0.86 };
  const far = between(between(POCKETS[0], chest, out), mouth, eats);
  // Down with it, and up again for the next one.
  const pulls = PEELS.reduce(
    (sum, at) => sum + during(time, at, at + 0.3) - during(time, at + 0.3, at + 0.45),
    0,
  );
  const grabs = during(time, 0.35, PEELS[0]) - during(time, PEELS[2] + 0.36, PEELS[2] + 0.7);
  const high = { x: chest.x + 4.6, y: chest.y - TIP + 2 };
  const near = between(high, { x: high.x + 7, y: chest.y - 3 }, pulls);
  return [far, between(POCKETS[1], near, grabs)];
}

const YELLOW = { skin: '#ffd23c', shade: '#b98a12', inside: '#fff0bd', flesh: '#fff7dc' };

/** Upright, from the end that he holds it by. */
function drawBanana(ctx: Ctx, time: number): void {
  const open = peeled(time);
  const left = 1 - bites(time) / BITES.length;
  const bend = (at: number) => 0.012 * (at - 4) ** 2;
  const along = (from: number, to: number): Spot[] => {
    const spots: Spot[] = [];
    for (let i = 0; i <= 6; i++) {
      const at = mix(from, to, i / 6);
      spots.push([bend(at), -at]);
    }
    return spots;
  };
  const top = mix(OPENS, TIP, left);
  if (left > 0) {
    if (open > 0) {
      limb(ctx, '#cdb98a', 6.6, ...along(OPENS - 2, top - 2));
      limb(ctx, YELLOW.flesh, 5.5, ...along(OPENS - 2, top - 2));
    }
    if (open < 1) {
      ctx.save();
      // The strips that are still on it.
      ctx.beginPath();
      ctx.rect(-12, -40, 12 + mix(9, -5, open) + bend(18), 60);
      ctx.clip();
      limb(ctx, YELLOW.shade, 7.6, ...along(OPENS - 2, TIP - 1.5));
      limb(ctx, YELLOW.skin, 6.4, ...along(OPENS - 2, TIP - 1.5));
      ctx.fillStyle = '#6b4a14';
      circle(ctx, bend(TIP), -TIP - 1.4, 1.5);
      ctx.restore();
    }
  }
  for (const [color, wide] of [
    [YELLOW.shade, 7.6],
    [YELLOW.skin, 6.4],
  ] as const) {
    limb(ctx, color, wide, ...along(0, OPENS - 1));
  }
  // And those that hang down.
  PEELS.forEach((at, index) => {
    const down = during(time, at, at + 0.34);
    if (down === 0) return;
    const side = [1, -1, 0.25][index]!;
    const [reach, drop] = [9.5 * side * down, mix(-9, 7, down)];
    const flap: Spot[] = [
      [side * 1.6, -OPENS + 0.6],
      [side * 4 + reach * 0.45, -OPENS - 2 * (1 - down) + 1.6],
      [reach, -OPENS + drop],
    ];
    limb(ctx, YELLOW.shade, 4.4, ...flap);
    limb(ctx, index === 2 ? YELLOW.skin : YELLOW.inside, 3.2, ...flap);
  });
}

const banana: Game = {
  seconds: [BANANA_S, BANANA_S],
  hands: bananaHands,
  face(time) {
    const bite = BITES.find((at) => time > at - 0.25 && time < at + 0.13);
    if (bite !== undefined) {
      const open = 0.95 * during(time, bite - 0.25, bite - 0.05) * Number(time < bite + 0.06);
      return { look: 0, gaze: -0.3, eyes: 0.6, brows: 0.4, open, wide: 0.9, smile: 0.7 };
    }
    const chews = BITES.some((at) => time > at && time < at + BITE_S + 0.3);
    if (chews) {
      const munches = 0.5 + 0.5 * Math.sin(time * 19);
      const lips = { open: 0.06 + 0.08 * munches, wide: 0.7 + 0.12 * munches, smile: 0.9 };
      return { look: 0.1, gaze: 0, eyes: 0.6, brows: 0.6, puff: 0.6 + 0.3 * munches, ...lips };
    }
    if (time < BITES[0]) return { look: -0.3, gaze: -0.6, eyes: 0.95, brows: 0.4, smile: 1.15 };
    // And what does he do with this now? Oh...
    const plans = time > 5.1;
    return plans
      ? { look: 0.9 * Math.sin((time - 5.1) * 7), eyes: 0.75, brows: 0.1, quirk: 1, smile: 1.35 }
      : { look: -0.3, gaze: -0.5, eyes: 1, brows: 0.6, wide: 0.8, smile: 0.7 };
  },
  draw(ctx, time, [far, near], grown) {
    ctx.save();
    ctx.translate(far.x, far.y + 3);
    ctx.rotate(0.12);
    ctx.scale(grown, grown);
    drawBanana(ctx, time);
    ctx.restore();
    const around = { angle: -Math.PI / 2 + 0.12, side: 1, thick: 5 };
    drawFist(ctx, [far.x, far.y], around, 0, grown);
    const pinches = while_(time, 0.45, PEELS[2] + 0.6, 0.2);
    drawFist(ctx, [near.x, near.y], { angle: -0.9, side: -1, thick: 1.4 }, 0, pinches * grown);
  },
};

// ---------------------------------------------------------------- Its peel

/** How long after he was done with it he throws it behind him, and it lies there. */
export const PEEL_FLIES_AT = 0.42;
export const PEEL_LIES_AT = 0.98;
/** So far behind him, and he goes for a walk after this long. */
export const PEEL_AT = 47;
export const STROLLS_AT = 2.05;
/** From the moment he steps on it: he sits on the ground, the peel lands on his hat, and flies off. */
const SITS_AT = 0.46;
export const CROWNED_AT = 1.62;
const LOOKS_UP_AT = 1.75;
export const SPINS_AT = 3.15;
export const SPUN_OFF_AT = 3.55;
const GETS_UP_AT = 4.35;
export const SLIP_S = 5.1;
/** How much room he needs to both sides of where it lies. */
export const SLIP_ROOM = 46;

/** Where his hand is that throws it, and what it is around: how far ahead of him, and how high. */
export function throwingHand(since: number): Point | null {
  if (since > 0.75) return null;
  const from = { x: 12, y: -45 };
  const up = between(from, { x: 7, y: -76 }, during(since, 0.05, 0.27));
  return between(up, { x: -16, y: -66 }, during(since, 0.24, PEEL_FLIES_AT));
}

/** He looks up at the sky for that. Nobody has seen anything. */
export function slipPose(step: number): {
  floored: number;
  hop: number;
  tuck: number;
  lean: number;
  bent: number;
  /** His arms fly up. */
  flails: boolean;
} {
  if (step < 0) return { floored: 0, hop: 0, tuck: 0, lean: 0, bent: 0, flails: false };
  const up = during(step, GETS_UP_AT, GETS_UP_AT + 0.45);
  const flies = Math.min(1, step / SITS_AT);
  const lands = during(step, SITS_AT, SITS_AT + 0.1) - during(step, SITS_AT + 0.1, SITS_AT + 0.4);
  const rises = up - during(step, GETS_UP_AT + 0.3, SLIP_S - 0.05);
  return {
    floored: during(step, 0, 0.26) - up,
    hop: 17 * arc(flies),
    tuck: 1.15 * arc(flies * 1.05),
    // His feet are ahead of him before he knows it.
    lean: -0.75 * arc(flies * 0.8 + 0.2) * (1 - up) - 0.2 * (1 - up) + 0.55 * rises + 0.1 * lands,
    bent: 1.5 * rises,
    flails: step < SITS_AT,
  };
}

/** Sitting there, he leans on his hands behind him: the far one, and the other. */
export function slippedHands(step: number): readonly [Point | null, Point | null] {
  if (step < SITS_AT - 0.06 || step > GETS_UP_AT + 0.25) return [null, null];
  const ground = -3.4;
  // He feels whether his hat is still there. What is that on it?
  return [
    { x: -14.5, y: ground },
    { x: -11, y: ground + 0.6 },
  ];
}

export function slipFace(since: number, step: number, facing: number) {
  if (step < 0) {
    if (since < PEEL_FLIES_AT) {
      return { look: 0, eyes: 0.8, brows: 0.3, quirk: 0.8, wide: 1.1, smile: 1.35 };
    }
    // La la la.
    const whistles = { open: 0.28 + 0.06 * Math.sin(since * 11), wide: 0.34, smile: 0 };
    return { look: 0.4 * facing, gaze: 1, eyes: 0.8, brows: 0.8, ...whistles };
  }
  if (step < SITS_AT + 0.3) {
    return { look: 0, gaze: 0.4, eyes: 1.45, brows: 1, frown: -1, open: 1, wide: 0.8, smile: -0.4 };
  }
  if (step < LOOKS_UP_AT) {
    const round = { look: Math.cos(step * 7), gaze: Math.sin(step * 7) };
    return { ...round, eyes: 0.75, brows: 0.3, frown: -0.6, open: 0.2, wide: 0.8, smile: -0.4 };
  }
  // It isn't on there, is it?
  if (step < 2.45)
    return { look: 0, gaze: 1, eyes: 1.2, brows: 0.9, open: 0.15, wide: 0.6, smile: -0.2 };
  if (step < SPINS_AT) return { look: 0, eyes: 0.5, brows: -0.2, wide: 0.9, smile: -0.75 };
  if (step < SPUN_OFF_AT) return { look: 0, gaze: 0.6, eyes: 0.9, quirk: 1, wide: 1, smile: 0.9 };
  return { look: 0, eyes: 0.55, brows: 0.8, open: 0.7, wide: 1.2, smile: 1.45 };
}

/** How many of the stars around his head are there. */
export const slipStars = (step: number) =>
  during(step, SITS_AT, SITS_AT + 0.12) - during(step, 1.45, 1.75);
export const HITS_GROUND_AT = SITS_AT;

/** A peel around its end: spread out on the ground, or with its strips `hanging` down (1). */
export function drawPeel(ctx: Ctx, hanging: number): void {
  const strip = (x: number, inside: boolean) => {
    const spots: Spot[] = [
      [0, -3.2],
      [x * 0.55, -3.4 + 0.9 * hanging],
      [x, mix(-0.7, 5.5, hanging)],
    ];
    limb(ctx, YELLOW.shade, 4.2, ...spots);
    limb(ctx, inside ? YELLOW.inside : YELLOW.skin, 3, ...spots);
  };
  const near = 1 - 0.25 * hanging;
  strip(-5.5 * near, true);
  strip(6 * near, true);
  strip(-11 * near, false);
  strip(11.5 * near, false);
  limb(ctx, YELLOW.shade, 4.6, [0, -2.8], [0.6, -5.4]);
  limb(ctx, YELLOW.skin, 3.4, [0, -2.8], [0.6, -5.4]);
  limb(ctx, '#6b4a14', 2, [0.7, -6.6], [0.8, -7.2]);
}

// ---------------------------------------------------------------- Bang!

/** How long his flag stays out of the launcher, and how far that points up, in radians. */
export const BANG_S = 3.6;
export const BANG_LIFTS = [0.3, 0.62] as const;
export const BANGS = ['BANG!', 'BANG!', 'POW!', 'BOOM!', 'PEW!'] as const;
const FLAG = { wide: 38, high: 19, rod: 45 };

/** What he makes of it: `time` since the shot. */
export function bangFace(time: number, facing: number) {
  // Nothing has ever come out of it like that.
  if (time < 1.1) {
    return {
      look: 0.9 * facing,
      gaze: 0.8,
      eyes: 1.25,
      brows: 0.9,
      open: 0.35,
      wide: 0.6,
      smile: 0,
    };
  }
  if (time < 1.75) return { look: 0, eyes: 0.95, quirk: 1, brows: 0.4, wide: 0.9, smile: 0.8 };
  return laughing(time);
}

/**
 * Out of the end of the launcher, which is at (0, 0) and points that way: `out` goes from 0 to 1,
 * and a bit further before it comes to rest. The cloth hangs from a rod.
 */
export function drawBang(
  ctx: Ctx,
  { text, out, time }: { text: string; out: number; time: number },
  angle: number,
): void {
  if (out <= 0.02) return;
  const { wide, high, rod } = FLAG;
  const mirrored = Math.cos(angle) < 0;
  ctx.save();
  ctx.rotate(mirrored ? angle - Math.PI : angle);
  const side = mirrored ? -1 : 1;
  const long = rod * out;
  limb(ctx, '#7a4a20', 2.2, [side * 1, 0], [side * long, 0]);
  limb(ctx, '#c28a4c', 1.2, [side * 1, -0.2], [side * long, -0.2]);
  ctx.fillStyle = '#ffcf3a';
  circle(ctx, side * long, 0, 1.8);
  // It is rolled up at first.
  const down = high * Math.min(1.12, out ** 2);
  const [near, far] = [side * (long - 2 - wide * Math.min(1, out)), side * (long - 2)];
  const [left, right] = [Math.min(near, far), Math.max(near, far)];
  const sways = (at: number, much: number) => much * Math.sin(time * 5 + at * 4.4);
  const cloth = (room: number) => {
    ctx.beginPath();
    ctx.moveTo(left - room, 0.4 - room);
    ctx.lineTo(right + room, 0.4 - room);
    ctx.lineTo(right + room + sways(1, 1.1), down + sways(1, 1.2) + room);
    ctx.bezierCurveTo(
      ...[mix(left, right, 0.68), down + sways(0.68, 2.2) + room],
      ...([mix(left, right, 0.32), down + sways(0.32, 2.2) + room] as const),
      ...([left - room + sways(0, 1.1), down + sways(0, 1.2) + room] as const),
    );
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#8c1f2c';
  cloth(0.8);
  ctx.fill();
  ctx.fillStyle = '#fffdf6';
  cloth(0);
  ctx.fill();
  ctx.save();
  cloth(0);
  ctx.clip();
  const middle = { x: (left + right) / 2, y: down * 0.54 };
  ctx.translate(middle.x + sways(0.5, 0.5), middle.y);
  ctx.rotate(0.03 * Math.sin(time * 5));
  ctx.scale(Math.min(1, out), Math.min(1, down / high));
  // Rays around the word.
  ctx.fillStyle = '#ffdc5e';
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const turn = (i / 24) * Math.PI * 2;
    const reach = i % 2 ? 1 : 0.68;
    ctx.lineTo(Math.cos(turn) * wide * 0.53 * reach, Math.sin(turn) * high * 0.56 * reach);
  }
  ctx.fill();
  ctx.font = `900 ${text.length > 4 ? 11.5 : 13}px "Arial Black", Impact, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#ffffff';
  const most = wide - 4;
  ctx.strokeText(text, 0, 0.4, most);
  ctx.fillStyle = '#d3222f';
  ctx.fillText(text, 0, 0.4, most);
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------- All of them

export const PRANKS = { nuts, disguised, cushion, creampie, banana };

/** How far he is off the ground with that, bends his knees, and has his legs apart. */
export function prankPose(
  play: string,
  time: number,
): { hop: number; bent: number; spread: number } {
  if (play === 'nuts') {
    const jumps = 9 * arc((time - POPS) / 0.36);
    const shakes = time > LAUGHS && time < 5.4 ? 1.1 * Math.abs(Math.sin(time * 8.5)) : 0;
    const winces = while_(time, POPS + 0.36, POPS + 0.62, 0.12);
    return { hop: jumps + shakes, bent: 0.5 * winces, spread: 0 };
  }
  if (play === 'cushion') {
    const sits = squatting(time);
    const lowers = arc((time - BEHIND_AT) / 0.8);
    const trembles = time > TOUCHES && time < EMPTY ? 0.05 * Math.sin(time * 80) : 0;
    return { hop: 0, bent: 2.55 * sits + 1.8 * lowers + trembles, spread: 0.75 * sits };
  }
  if (play === 'creampie') {
    const winds = while_(time, WINDS_UP, THROWS_AT + 0.05, 0.2);
    const shakes =
      time > THROWS_AT + 0.5 && time < TREAT_S - 0.4 ? Math.abs(Math.sin(time * 8.5)) : 0;
    return { hop: 1.1 * shakes, bent: 0.5 * winds, spread: 0 };
  }
  return { hop: 0, bent: 0, spread: 0 };
}

/** When something throws his hat up, in seconds, and how hard. */
export const prankJumps = (play: string): { at: readonly number[]; hard: number } => {
  if (play === 'nuts') return { at: [POPS + 0.02], hard: 135 };
  if (play === 'cushion') return { at: [TOUCHES + 0.05], hard: 60 };
  return { at: [], hard: 0 };
};
