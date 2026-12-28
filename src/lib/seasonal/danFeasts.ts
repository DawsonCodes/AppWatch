/**
 * What Dan does by himself on Thanksgiving (see danPlays.ts for how these work, and danChase.ts
 * for the turkey): a piece of pumpkin pie with far too much cream on it, a football, and what he
 * thinks a turkey does.
 */

import type { Game, Hands } from './danPlays.ts';
import { drawFist, SKIN } from './danLooks.ts';
import { circle, during, limb, mix } from './drawing.ts';
import type { Point } from './fireworks.ts';

type Ctx = CanvasRenderingContext2D;

const between = (from: Point, to: Point, part: number): Point => ({
  x: mix(from.x, to.x, part),
  y: mix(from.y, to.y, part),
});
/** From 0 to 1 and back, as something that jumps. */
const arc = (time: number, from: number, to: number) =>
  Math.sin(Math.min(1, Math.max(0, (time - from) / (to - from))) * Math.PI);
const LIPS = { x: 0.4, y: -58.6 };

// ---------------------------------------------------------------- Pumpkin pie

const PIE_S = 7.6;
/** Cream comes out of the can, all of it is in his face, and he licks that off. */
const [SPRAYS, STOPS] = [0.95, 2.5] as const;
const [UP_AT, DOWN_AT] = [3.35, 4.7] as const;
const [LICKS, CLEAN] = [5.5, 6.8] as const;
const PIECE = { x: 0, y: -40 };

function pieAt(time: number) {
  const up = during(time, UP_AT - 0.35, UP_AT) - during(time, DOWN_AT - 0.1, DOWN_AT + 0.25);
  const munches = time > UP_AT && time < DOWN_AT ? Math.sin(time * 21) : 0;
  return {
    up,
    munches,
    /** How much cream is on it, and on him. */
    cream: during(time, SPRAYS, STOPS),
    eaten: during(time, UP_AT, DOWN_AT - 0.1),
    beard: during(time, UP_AT, UP_AT + 0.15) * (1 - during(time, LICKS, CLEAN)),
    can: during(time, 0.5, 0.8) - during(time, STOPS + 0.15, STOPS + 0.45),
    at: {
      x: PIECE.x + 0.8 * munches,
      y: mix(PIECE.y, LIPS.y + 4.5, up) + 0.9 * munches,
    },
  };
}

function pieHands(time: number): Hands {
  const { at, can, up } = pieAt(time);
  const holds = { x: at.x - 8.5, y: at.y + 3.6 };
  const shakes = time > SPRAYS && time < STOPS ? 0.6 * Math.sin(time * 40) : 0;
  const sprays = { x: 15.5 + shakes, y: -61 - 2.5 * during(time, SPRAYS, STOPS) };
  const other = { x: at.x + 8.5, y: at.y + 3.6 };
  const rests = { x: 13, y: -30 };
  return [holds, between(between(rests, sprays, can), other, up)];
}

/** Whether his other hand has neither the can nor the plate in it. */
export function handFreeFromPie(time: number): boolean {
  const { can, up } = pieAt(time);
  return can <= 0.3 && up <= 0.3;
}

const PIE = { crust: '#e0a55c', shade: '#a86a2c', filling: '#d8722a', light: '#ec9147' };
const CREAM = { color: '#fffaf0', shade: '#d9cdbb' };

/** A swirl that gets smaller further up, and bends over in the end. */
function drawCream(ctx: Ctx, part: number): void {
  const rings = 5;
  for (let i = 0; i < rings; i++) {
    const grown = Math.min(1, Math.max(0, part * rings - i));
    if (grown === 0) return;
    const wide = (6.4 - i * 1.05) * (0.5 + 0.5 * grown);
    const [x, y] = [Math.sin(i * 1.9) * 0.7 + (i > 3 ? 1.1 : 0), -3.8 - i * 2.75];
    for (const [color, room] of [
      [CREAM.shade, 0.6],
      [CREAM.color, -0.1],
    ] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, wide + room, Math.max(0, 2.1 * grown + room), -0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPie(ctx: Ctx, { cream, eaten, up }: ReturnType<typeof pieAt>): void {
  // The plate it is on.
  ctx.fillStyle = '#aeb9c9';
  ctx.beginPath();
  ctx.ellipse(0, 3.7, 12.6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f7fb';
  ctx.beginPath();
  ctx.ellipse(0, 3.1, 12.2, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();
  if (eaten >= 1) {
    ctx.fillStyle = PIE.shade;
    for (const [x, y, r] of [
      [-3, 2.9, 0.9],
      [1.5, 3.3, 0.7],
      [4.4, 2.7, 1],
    ] as const)
      circle(ctx, x, y, r);
    return;
  }
  ctx.save();
  // It gets less behind his nose.
  ctx.scale(1 - 0.35 * eaten, 1 - 0.5 * eaten);
  drawCream(ctx, cream * (1 - 0.75 * up * eaten));
  ctx.lineJoin = 'round';
  ctx.fillStyle = PIE.shade;
  ctx.beginPath();
  ctx.roundRect(-9.4, -4, 18.8, 7, 2);
  ctx.fill();
  ctx.fillStyle = PIE.filling;
  ctx.fillRect(-8.2, -3.1, 15, 4);
  ctx.fillStyle = PIE.light;
  ctx.fillRect(-8.2, -3.1, 15, 1.4);
  ctx.fillStyle = PIE.crust;
  ctx.fillRect(-8.6, 0.8, 16, 1.5);
  // Its thick edge.
  for (const [color, r] of [
    [PIE.shade, 3],
    [PIE.crust, 2.3],
  ] as const) {
    ctx.fillStyle = color;
    circle(ctx, 7.6, -2.5, r);
  }
  ctx.restore();
}

/** Upside down, with its nozzle over the pie. */
function drawCan(ctx: Ctx, hand: Point, part: number): void {
  if (part < 0.05) return;
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(0.72);
  ctx.scale(part, part);
  ctx.fillStyle = '#c9d2de';
  ctx.beginPath();
  ctx.roundRect(-1.5, 8.5, 3, 4.5, 1);
  ctx.fill();
  ctx.fillStyle = '#eef2f7';
  ctx.beginPath();
  ctx.roundRect(-3, 6, 6, 3.4, 1.4);
  ctx.fill();
  ctx.fillStyle = '#c8322b';
  ctx.beginPath();
  ctx.roundRect(-4.3, -10, 8.6, 17, 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-4.3, -4.5, 8.6, 5);
  ctx.fillStyle = '#ffffff55';
  ctx.fillRect(-3.1, -9, 1.7, 15);
  ctx.restore();
}

/** All around his mouth, and on his nose. */
function drawBeard(ctx: Ctx, part: number): void {
  const spots = [
    [-7.6, -59.5, 2.5],
    [-5.6, -56.2, 3],
    [-2, -54.6, 3.1],
    [2.6, -54.7, 3.1],
    [6.2, -56.4, 2.9],
    [8, -59.8, 2.4],
    [-5.4, -61.4, 1.7],
    [5.8, -61.5, 1.7],
    [0.7, -63.4, 1.6],
  ] as const;
  for (const [color, room] of [
    [CREAM.shade, 0.55],
    [CREAM.color, 0],
  ] as const) {
    ctx.fillStyle = color;
    spots.forEach(([x, y, r], i) => {
      // He starts on one side.
      const left = Math.min(1, Math.max(0, part * 2.2 - i / spots.length));
      if (left > 0) circle(ctx, x, y, r * left + room * left);
    });
  }
}

const pie: Game = {
  seconds: [PIE_S, PIE_S],
  seated: true,
  hands: pieHands,
  face(time) {
    const { up, munches, beard, eaten } = pieAt(time);
    if (time < UP_AT - 0.3) {
      // More. Even more!
      const more = during(time, SPRAYS, STOPS);
      const eyes = mix(0.9, 1.25, more);
      const open = 0.35 * during(time, STOPS, STOPS + 0.4);
      return { look: 0, gaze: -0.75, eyes, brows: 0.2 + 0.7 * more, open, wide: 1.05, smile: 1.25 };
    }
    if (up > 0.5) {
      const open = 0.5 + 0.3 * munches;
      return { look: 0, gaze: -0.3, eyes: 0.1, brows: 0.5, puff: 0.8 * eaten, open, wide: 1.1 };
    }
    // Has anyone seen that?
    if (time < LICKS) {
      const looks = time > DOWN_AT + 0.35 ? Math.sin((time - DOWN_AT) * 7) * 0.5 : 0;
      return { look: looks, gaze: 0, eyes: 1.15, brows: 0.7, puff: 0.35, wide: 0.8, smile: 1 };
    }
    const licks = Math.sin((time - LICKS) * 9);
    if (beard > 0.02) {
      return {
        look: 0.2 * licks,
        gaze: -0.4,
        eyes: 0.6,
        brows: 0.4,
        open: 0.35,
        wide: 0.9,
        smile: 1.1,
      };
    }
    return { look: 0, eyes: 0, brows: 0.6, wide: 1.2, smile: 1.35 };
  },
  draw(ctx, time, [far, near], grown) {
    const now = pieAt(time);
    const { beard, can } = now;
    if (beard > 0 && now.up < 0.9) drawBeard(ctx, beard);
    if (time > LICKS && time < CLEAN - 0.1) {
      // The tip of his tongue, from one side to the other.
      const side = Math.sin((time - LICKS) * 9);
      ctx.fillStyle = '#e0607a';
      circle(ctx, LIPS.x + 5.2 * side, LIPS.y + 0.4 - 1.2 * side * side, 1.9);
    }
    ctx.save();
    // He takes it to his mouth with it.
    ctx.translate((far.x + 8.5) * grown, far.y - 3.6);
    ctx.scale(grown, grown);
    drawPie(ctx, now);
    ctx.restore();
    if (time > SPRAYS && time < STOPS) {
      const top = far.y - 7.5 - 12.5 * now.cream;
      limb(ctx, CREAM.color, 2, [near.x - 8.6, near.y + 9.4], [far.x + 9, top]);
    }
    drawCan(ctx, near, can * grown);
    ctx.fillStyle = SKIN;
    if (can > 0.3) {
      drawFist(ctx, [near.x, near.y], { angle: 0.72, side: -1, thick: 7 }, 0, can);
    } else if (now.up > 0.3) circle(ctx, near.x, near.y, 3.3);
    circle(ctx, far.x, far.y, 3.3);
    limb(ctx, SKIN, 2.2, [far.x - 0.5, far.y - 1.8], [far.x + 3, far.y - 2.4]);
  },
};

// ---------------------------------------------------------------- Football

const BALL_S = 6;
/** It goes up twice, comes down again, and then he throws it on the ground. */
const TOSSES = [
  { from: 0.7, to: 1.5, high: 40, spins: 0 },
  { from: 1.95, to: 2.95, high: 58, spins: 3 },
] as const;
const PALM = { x: 17, y: -47 };
const RAISED = { x: 15, y: -84.5 };
const [RAISES, SLAMS, HITS] = [3.15, 3.6, 3.74] as const;
/** Touchdown! */
const CHEERS_AT = 4.05;

function ballAt(time: number, hand: Point): (Point & { angle: number; fades: number }) | null {
  const toss = TOSSES.find(({ from, to }) => time > from && time < to);
  if (toss) {
    const part = (time - toss.from) / (toss.to - toss.from);
    const spun = toss.spins * Math.PI * part;
    return {
      ...{ x: PALM.x, y: PALM.y - 4 * toss.high * part * (1 - part) - 4 },
      ...{ angle: -0.35 + spun, fades: 1 },
    };
  }
  if (time < SLAMS + 0.08) return { x: hand.x, y: hand.y - 4, angle: -0.35, fades: 1 };
  const ground = { x: 24, y: -4 };
  if (time < HITS) {
    const part = (time - SLAMS - 0.08) / (HITS - SLAMS - 0.08);
    return { ...between({ x: hand.x, y: hand.y }, ground, part), angle: 1.2, fades: 1 };
  }
  // It never comes back the way he thinks.
  const since = time - HITS;
  if (since > 0.95) return null;
  return {
    ...{ x: ground.x + 48 * since, y: ground.y - 265 * since + 230 * since * since },
    ...{ angle: 1.2 + since * 13, fades: Math.min(1, (0.95 - since) * 3) },
  };
}

function ballHands(time: number): Hands {
  const dips = TOSSES.reduce(
    (sum, { from, to }) =>
      sum +
      5 * (during(time, from - 0.24, from - 0.09) - during(time, from - 0.07, from + 0.02)) -
      6 * (during(time, from - 0.05, from + 0.04) - during(time, from + 0.06, from + 0.3)) +
      5 * (during(time, to - 0.03, to + 0.07) - during(time, to + 0.1, to + 0.3)),
    0,
  );
  const palm = { x: PALM.x, y: PALM.y + dips };
  const raised = between(palm, RAISED, during(time, RAISES, RAISES + 0.28));
  const slammed = between(raised, { x: 21, y: -30 }, during(time, SLAMS - 0.02, SLAMS + 0.13));
  const cheers = during(time, CHEERS_AT, CHEERS_AT + 0.22) - during(time, BALL_S - 0.4, BALL_S);
  const waves = 2.5 * Math.sin((time - CHEERS_AT) * 11);
  const far = { x: -13, y: -31 };
  return [
    between(far, { x: -22 + waves, y: -80 }, cheers),
    between(slammed, { x: 22 + waves, y: -80 }, cheers),
  ];
}

/** An American football, by its middle. At an angle of 0 it lies there. */
function drawFootball(ctx: Ctx, long: number): void {
  const [half, high] = [long / 2, long * 0.29];
  const outline = (room: number) => {
    ctx.beginPath();
    ctx.moveTo(-half - room, 0);
    ctx.quadraticCurveTo(-half * 0.45, -high * 1.42 - room, 0, -high - room);
    ctx.quadraticCurveTo(half * 0.45, -high * 1.42 - room, half + room, 0);
    ctx.quadraticCurveTo(half * 0.45, high * 1.42 + room, 0, high + room);
    ctx.quadraticCurveTo(-half * 0.45, high * 1.42 + room, -half - room, 0);
  };
  ctx.fillStyle = '#5a2f18';
  outline(0.6);
  ctx.fill();
  ctx.save();
  ctx.fillStyle = '#9a5529';
  outline(-0.1);
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#c07a45';
  ctx.beginPath();
  ctx.ellipse(-half * 0.1, -high * 0.62, half * 0.6, high * 0.3, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fbf7ef';
  ctx.lineWidth = long * 0.075;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(
      side * half * 0.4,
      0,
      half * 0.2,
      high * 1.3,
      0,
      -Math.PI / 2,
      Math.PI / 2,
      side < 0,
    );
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#fbf7ef';
  ctx.lineWidth = long * 0.05;
  ctx.beginPath();
  ctx.moveTo(-half * 0.3, -high * 0.2);
  ctx.lineTo(half * 0.3, -high * 0.2);
  for (const along of [-0.2, 0, 0.2]) {
    ctx.moveTo(half * along, -high * 0.46);
    ctx.lineTo(half * along, high * 0.06);
  }
  ctx.stroke();
}

const football: Game = {
  seconds: [BALL_S, BALL_S],
  hands: ballHands,
  face(time) {
    const ball = ballAt(time, PALM);
    if (time > CHEERS_AT) {
      const shouts = 0.65 + 0.25 * Math.sin((time - CHEERS_AT) * 11);
      return { look: 0, gaze: 0.2, eyes: 0.75, brows: 1, open: shouts, wide: 1.2, smile: 1.4 };
    }
    if (time > RAISES) {
      const down = during(time, SLAMS, HITS);
      const tries = { eyes: 0.75, brows: -0.4, frown: 0.8, open: 0.35 * down, wide: 1, smile: 0.8 };
      return { look: 0.5 * down, gaze: -0.8 * down, ...tries };
    }
    const up = ball ? Math.min(1, Math.max(0, (PALM.y - 6 - ball.y) / 30)) : 0;
    const sees = { eyes: 1 + 0.15 * up, brows: 0.3 + 0.5 * up, open: 0.3 * up };
    return { look: 0.5, gaze: mix(-0.4, 1, up), ...sees, wide: 0.9, smile: 1.1 };
  },
  draw(ctx, time, [, near], grown) {
    const ball = ballAt(time, near);
    if (!ball) return;
    ctx.save();
    ctx.globalAlpha *= ball.fades;
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.angle);
    ctx.scale(grown, grown);
    drawFootball(ctx, 17);
    ctx.restore();
    if (time < SLAMS + 0.08 && Math.hypot(ball.x - near.x, ball.y - near.y) < 8) {
      // His fingers are around it.
      const angle = -0.35;
      drawFist(ctx, [near.x, near.y + 0.6], { angle, side: -1, thick: 5 }, 0, 0.8 * grown);
    }
  },
};

// ---------------------------------------------------------------- Gobble!

const GOBBLES_S = 4.4;
/** How far his wings are up, and how loud he is. */
const flapping = (time: number) =>
  (0.5 - 0.5 * Math.cos(Math.max(0, time - 0.45) * 15)) *
  (during(time, 0.4, 0.7) - during(time, 3.7, 4)) *
  (1 - (during(time, 1.75, 1.9) - during(time, 2.3, 2.45)));
/** In between he has his hands at his chest, and listens whether anyone answers. */
const gobble: Game = {
  seconds: [GOBBLES_S, GOBBLES_S],
  hands(time) {
    const wings = during(time, 0.1, 0.45) - during(time, 3.95, 4.3);
    const tucks = during(time, 1.75, 1.95) - during(time, 2.25, 2.45);
    const up = flapping(time);
    const wing = (side: number): Point => {
      const flaps = { x: side * (20 + 2.5 * up), y: -36 - 25 * up };
      const spot = between(flaps, { x: side * 8, y: -46 }, tucks);
      return between({ x: side * 13, y: -30 }, spot, wings);
    };
    return [wing(-1), wing(1)];
  },
  face(time) {
    const loud = during(time, 0.55, 0.7) - during(time, 3.6, 3.9);
    const pauses = during(time, 1.75, 1.9) - during(time, 2.3, 2.45);
    const trills = Math.abs(Math.sin(time * 19));
    const around = Math.sin(time * 5.5);
    return {
      look: 0.75 * around * loud * (1 - pauses) + 0.6 * pauses,
      gaze: 0.3 * loud,
      eyes: 1 + 0.25 * loud,
      brows: 0.8 * loud,
      quirk: 0.8 * pauses,
      open: (0.25 + 0.6 * trills) * loud * (1 - pauses),
      wide: 1 - 0.35 * loud,
      smile: 1.1 - 0.5 * loud * (1 - pauses),
    };
  },
};

export const FEASTS = { pie, football, gobble };
/** When a turkey would answer him. */
export const GOBBLED_AT = 1.8;

/** How far he is off the ground with that, and how far he bends his knees. */
export function feastingPose(play: string, time: number): { hop: number; bent: number } {
  if (play === 'football') {
    const cheers = [0, 0.42, 0.84].reduce(
      (sum, after) => sum + arc(time, CHEERS_AT + after, CHEERS_AT + after + 0.36),
      0,
    );
    const slams = during(time, SLAMS - 0.03, SLAMS + 0.12) - during(time, HITS + 0.1, CHEERS_AT);
    return { hop: 8 * cheers, bent: 0.75 * slams };
  }
  if (play === 'gobble') {
    const struts = during(time, 0.4, 0.7) - during(time, 3.7, 4);
    return { hop: 3 * flapping(time), bent: 0.55 * struts };
  }
  return { hop: 0, bent: 0 };
}
