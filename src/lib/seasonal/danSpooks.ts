/**
 * What Dan is up to on Halloween (see danPlays.ts for how these work): he plays a ghost,
 * throws candy into his mouth, meets a spider, puts on another costume in a cloud of smoke,
 * and lights the pumpkins. At night his lantern is a pumpkin, too.
 */

import type { Game, Hands } from './danPlays.ts';
import { drawFist } from './danLooks.ts';
import type { Grip } from './danLooks.ts';
import { circle, during, limb, mix, traceSparkle } from './drawing.ts';
import type { Spot } from './drawing.ts';
import type { Point } from './fireworks.ts';

type Ctx = CanvasRenderingContext2D;

const between = (from: Point, to: Point, part: number): Point => ({
  x: mix(from.x, to.x, part),
  y: mix(from.y, to.y, part),
});
const LIPS = { x: 0.4, y: -58.6 };

// ---------------------------------------------------------------- A ghost

const HAUNT_S = 8.4;
/** The sheet is over his head from here to there, and he shouts at these times. */
const [COVERED, UNCOVERED] = [1.3, 6.55] as const;
const BOOS = [2.35, 4.75] as const;
/** His hat jumps out of the way of it, both times. */
const HAT_JUMPS: readonly number[] = [0.98, 6.42];

/** How loud he is. He crouches a little before that, and jumps with it. */
function booing(time: number): { loud: number; waits: number; hop: number } {
  const at = (from: (boo: number) => number, to: (boo: number) => number) =>
    BOOS.reduce((sum, boo) => sum + from(boo) - to(boo), 0);
  return {
    loud: at(
      (boo) => during(time, boo, boo + 0.13),
      (boo) => during(time, boo + 0.75, boo + 1.15),
    ),
    waits: at(
      (boo) => during(time, boo - 0.42, boo - 0.12),
      (boo) => during(time, boo - 0.04, boo + 0.08),
    ),
    hop: BOOS.reduce(
      (sum, boo) => sum + 7 * Math.sin(Math.min(1, Math.max(0, (time - boo) / 0.34)) * Math.PI),
      0,
    ),
  };
}

/**
 * The sheet: its upper edge, how far to the side that is, how much of it is over him (1), and
 * whether his hands are on it.
 */
function sheetAt(time: number): { top: number; aside: number; over: number; held: boolean } {
  const up = during(time, 0.45, 0.85) - during(time, 7.05, 7.4);
  const thrown = during(time, 0.88, 1.06) - during(time, 1.08, COVERED);
  const pulled = during(time, UNCOVERED - 0.2, UNCOVERED + 0.12) - during(time, 6.72, 6.92);
  const over = during(time, 1.1, COVERED + 0.02) - during(time, UNCOVERED - 0.12, 6.75);
  const { loud, waits } = booing(time);
  return {
    top: mix(mix(-38, -81, up), -80.5 - 3 * loud + 6 * waits, over) - 22 * (thrown + pulled),
    aside: over * (1 - loud) * 3.4 * Math.sin(time * 2.6),
    over,
    held: time < 1 || time > 6.8,
  };
}

/** Where his hands are under it, or on its corners. */
function hauntingHands(time: number): Hands {
  const { over, top, aside, held } = sheetAt(time);
  const { loud, waits } = booing(time);
  const both = (spot: (side: number) => Point): Hands => [spot(-1), spot(1)];
  // It flies up further than his arms do.
  if (held) return both((side) => ({ x: side * 12, y: Math.max(-81, top + 1) }));
  const waves = Math.sin(time * 2.6);
  return both((side) => {
    const calm = { x: side * 19 + aside, y: -48 - 7 * side * waves + 7 * waits };
    const under = between(calm, { x: side * 23, y: -69 }, loud);
    return between({ x: side * 12, y: -80 }, under, over);
  });
}

const SHEET = { color: '#f5f2ff', shade: '#b3a9d3', fold: '#d6cfec', dark: '#2b2440' };

/** A line through all of these, with round corners. */
function round(ctx: Ctx, spots: readonly Spot[]): void {
  spots.forEach(([x, y], i) => {
    const next = spots[i + 1];
    if (!next || i === 0) ctx.lineTo(x, y);
    else ctx.quadraticCurveTo(x, y, (x + next[0]) / 2, (y + next[1]) / 2);
  });
}

function drawSheet(ctx: Ctx, time: number, hands: readonly [Point, Point], grown: number): void {
  const { top, aside, over, held } = sheetAt(time);
  const { loud } = booing(time);
  const hem = mix(Math.min(-6, top + 74), -6.5, over);
  const bottom = top + (hem - top) * grown;
  const wide = mix(0.5, 1, grown);
  /** One side of it, from the middle of its upper edge down to its hem. */
  const edge = (side: number): Spot[] => {
    const hand = hands[side < 0 ? 0 : 1];
    const out = Math.max(13, Math.abs(hand.x - aside * over) + 1);
    const cloth: Spot[] = [
      [0, top + 1.6],
      [6, top + 1.2],
      [12, top - 0.6],
      [15, top - 0.4],
      [15.6, top + 4],
      [15.3, top + 10],
      [15.4, top + 18],
      [16, mix(top, bottom, 0.6)],
      [17, bottom],
    ];
    const ghost: Spot[] = [
      [0, top - 0.6],
      [9.4, top - 0.4],
      [14.4, top + 8],
      [12.6, top + 21],
      [mix(11, out, 0.55), mix(-57, hand.y, 0.5) - 4],
      [out + 4.6, hand.y - 8.4],
      [out + 7, hand.y + 3.4],
      [mix(14.5, out, 0.45), mix(-36, hand.y, 0.45) + 7],
      [17.6 + 2 * loud, bottom],
    ];
    return cloth.map(([x, y], i) => {
      const [toX, toY] = ghost[i]!;
      // Its upper part goes to and fro, and its hem stays where he stands.
      const leans = aside * over * Math.min(1, (bottom - toY) / 50);
      return [side * mix(x, toX, over) * wide + leans, mix(y, toY, over)];
    });
  };
  const [left, right] = [edge(-1), edge(1)];
  const ends = [right.at(-1)!, left.at(-1)!];
  ctx.beginPath();
  ctx.moveTo(...left[0]!);
  round(ctx, right);
  const waves = 5;
  for (let i = 1; i <= waves; i++) {
    const [before, x] = [(i - 0.5) / waves, i / waves].map((part) =>
      mix(ends[0]![0], ends[1]![0], part),
    );
    const flutters = 1.1 * Math.sin(time * 7 + i * 1.9);
    ctx.quadraticCurveTo(before!, bottom - 5 * grown + flutters, x!, bottom);
  }
  round(ctx, [...left].reverse());
  ctx.closePath();
  ctx.globalAlpha = Math.min(1, grown * 3);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = SHEET.shade;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = SHEET.color;
  ctx.fill();
  ctx.strokeStyle = SHEET.fold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const [x, high] of [
    [-9, 0.42],
    [-1.5, 0.3],
    [7.5, 0.48],
  ] as const) {
    ctx.moveTo(x * wide + aside * over * 0.4, mix(bottom, top, high));
    ctx.quadraticCurveTo(x * wide * 1.05, mix(bottom, top, high * 0.6), x * wide * 1.2, bottom - 5);
  }
  ctx.stroke();
  if (held) {
    for (const [i, side] of [-1, 1].entries()) {
      const { x, y } = hands[i as 0 | 1];
      const grip = { angle: side > 0 ? 0 : Math.PI, side: side > 0 ? -1 : 1, thick: 2.4 };
      drawFist(ctx, [x, y], grip, 0, grown);
    }
  }
  ctx.globalAlpha = 1;
  if (over < 0.5) return;
  // Two holes to look through, and one more for his mouth.
  const blinks = Math.abs(((time + 0.4) % 2.3) - 1.1) < 0.07 && loud < 0.1 ? 0.15 : 1;
  const [x, y] = [aside, top + 13.5 + 4 * loud];
  ctx.globalAlpha *= (over - 0.5) * 2;
  ctx.fillStyle = SHEET.dark;
  const hole = (atX: number, atY: number, across: number, high: number) => {
    ctx.beginPath();
    ctx.ellipse(atX, atY, across, high, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const side of [-1, 1]) {
    hole(x + side * 5, y, 2.9 + 0.5 * loud, (3.9 + 0.7 * loud) * blinks);
  }
  const howls = 0.5 + 0.5 * Math.sin(time * 5.2);
  hole(x, y + 9.4 + 1.6 * loud, mix(2 + 0.5 * howls, 4.4, loud), mix(1.7 + 1.1 * howls, 5.4, loud));
  if (blinks === 1) {
    ctx.fillStyle = '#ffffff';
    for (const side of [-1, 1]) circle(ctx, x + side * 5 + 0.9, y - 1.5, 0.95);
  }
  ctx.globalAlpha = 1;
}

/** While it is over him, his hat is on top of it. Before that it is behind its upper edge. */
export function drawHatOnSheet(ctx: Ctx, time: number, drawIt: () => void): void {
  const { top, over } = sheetAt(time);
  if (over === 0) return;
  ctx.save();
  if (over < 0.97) {
    ctx.beginPath();
    ctx.rect(-60, -170, 120, 170 + top + 7 * over);
    ctx.clip();
  }
  drawIt();
  ctx.restore();
}

const haunt: Game = {
  seconds: [HAUNT_S, HAUNT_S],
  hands: hauntingHands,
  face: (time) => {
    // He can hardly wait. Afterwards he laughs at us.
    const laughs = during(time, 6.95, 7.2);
    return {
      ...{ look: 0, gaze: 0.1, eyes: mix(0.85, 0.35, laughs), brows: 0.3 + 0.5 * laughs },
      ...{ frown: 0.7 * (1 - laughs), wide: 1.15, smile: 1.25 },
      open: laughs * (0.5 + 0.22 * Math.sin(time * 19)),
    };
  },
  draw: drawSheet,
};

// ---------------------------------------------------------------- Trick or treat

/** Out of his bucket, up, and into his mouth. The last one is a bit off. */
const THROW_S = 2.35;
const TREAT_S = THROW_S * 3 + 0.9;
const [REACHES_AT, LEAVES_AT, LANDS_AT] = [0.45, 0.98, 1.72] as const;
const BUCKET = { x: -13, y: -34 };
const HIGHEST = -113;
const CANDY = ['#ff5f8f', '#4fb6ff', '#ffc933'] as const;
const NOSE = { x: 4.5, y: -64 };

function treating(time: number) {
  const index = Math.min(2, Math.floor(time / THROW_S));
  const now = time - index * THROW_S;
  const misses = index === 2;
  return {
    ...{ index, now, misses },
    reaches: during(now, 0.12, REACHES_AT) - during(now, REACHES_AT + 0.08, 0.72),
    throws: during(now, 0.76, LEAVES_AT) - during(now, LEAVES_AT + 0.12, 1.45),
    flies: during(now, LEAVES_AT, LEAVES_AT + 0.2) - during(now, LANDS_AT, LANDS_AT + 0.08),
    chews: misses ? 0 : during(now, LANDS_AT + 0.05, LANDS_AT + 0.2) - during(now, 2.2, 2.34),
    /** After the one that hit his nose. */
    sorry: misses ? during(now, LANDS_AT, LANDS_AT + 0.06) : 0,
  };
}

const fromBucket = (time: number): Point => {
  const { reaches, throws } = treating(time);
  const rests = { x: 14, y: -36 };
  return between(between(rests, { x: -9, y: -29 }, reaches), { x: 15, y: -57 }, throws);
};

/** Where the candy is, or null while it is in the bucket or in his mouth. */
function candyAt(time: number, hand: Point): (Point & { angle: number; fades: number }) | null {
  const { now, misses } = treating(time);
  const inHand = { x: hand.x + 1, y: hand.y - 4 };
  if (now < REACHES_AT) return null;
  if (now < LEAVES_AT) return { ...inHand, angle: 0.4, fades: 1 };
  const from = { x: 16, y: -61 };
  const to = misses ? NOSE : LIPS;
  if (now < LANDS_AT) {
    const part = (now - LEAVES_AT) / (LANDS_AT - LEAVES_AT);
    const line = between(from, to, part);
    const high = (from.y + to.y) / 2 - HIGHEST;
    return { ...line, y: line.y - 4 * high * part * (1 - part), angle: part * 9, fades: 1 };
  }
  if (!misses) return null;
  const since = now - LANDS_AT;
  return {
    ...{ x: to.x + 34 * since, y: to.y - 62 * since + 200 * since ** 2, angle: 9 + since * 8 },
    fades: 1 - during(since, 0.55, 0.7),
  };
}

function drawCandy(
  ctx: Ctx,
  { x, y, angle, fades }: Point & { angle: number; fades: number },
  color: string,
): void {
  if (fades <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha *= fades;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(side * 2, 0);
    ctx.lineTo(side * 6.2, -2.6);
    ctx.lineTo(side * 5.4, 0);
    ctx.lineTo(side * 6.2, 2.6);
    ctx.closePath();
  }
  ctx.fill();
  circle(ctx, 0, 0, 3.2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.ellipse(-0.5, -1.1, 1.7, 0.8, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A round pumpkin with a face, around (0, 0), about 17 wide. `lit` is how much light is in it. */
function drawJack(ctx: Ctx, lit: number): void {
  for (const [x, wide, high, color] of [
    [-5.2, 3.7, 6.2, '#cf5f12'],
    [5.2, 3.7, 6.2, '#c05409'],
    [-2.7, 4, 7, '#ea741b'],
    [2.7, 4, 7, '#dd6a15'],
    [0, 3.5, 7.3, '#f9892a'],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, 0, wide, high, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lit > 0 ? '#ffe27a' : '#3b1705';
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(side * 1.3, -0.4);
    ctx.lineTo(side * 3.1, -3.4);
    ctx.lineTo(side * 5, -0.4);
    ctx.closePath();
  }
  ctx.moveTo(-5.4, 1.6);
  ctx.quadraticCurveTo(0, 4, 5.4, 1.6);
  ctx.quadraticCurveTo(3.8, 5.4, 1.4, 5.4);
  ctx.lineTo(1.2, 4);
  ctx.lineTo(-0.8, 4.1);
  ctx.lineTo(-1, 5.5);
  ctx.quadraticCurveTo(-4, 5.2, -5.4, 1.6);
  ctx.fill();
}

/** It hangs from his hand by its handle. */
function drawBucket(ctx: Ctx, { x, y }: Point, time: number, grown: number): void {
  const { now } = treating(time);
  // It gives way when he reaches into it, and swings a bit.
  const swing = 0.07 * Math.sin(time * 3.1) + 0.12 * Math.exp(-3 * now) * Math.sin(now * 11);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swing);
  ctx.scale(grown, grown);
  ctx.translate(0, 15);
  ctx.strokeStyle = '#4c4263';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -4);
  ctx.bezierCurveTo(-7.4, -12, -3.6, -15, 0, -15);
  ctx.bezierCurveTo(3.6, -15, 7.4, -12, 7, -4);
  ctx.stroke();
  // What is in it looks out at the top.
  for (const [i, color] of CANDY.entries()) {
    drawCandy(ctx, { x: -4 + i * 4, y: -6.4 - (i % 2), angle: 0.6 * i - 0.5, fades: 1 }, color);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(-12, -5, 24, 20);
  ctx.clip();
  drawJack(ctx, 0);
  ctx.restore();
  ctx.fillStyle = '#a8480a';
  ctx.beginPath();
  ctx.ellipse(0, -5, 7.4, 1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const treat: Game = {
  seconds: [TREAT_S, TREAT_S],
  seated: true,
  hands: (time) => [BUCKET, fromBucket(time)],
  face: (time) => {
    const { reaches, flies, chews, sorry, now, throws } = treating(time);
    const chew = chews * (0.5 + 0.5 * Math.sin(now * 17));
    const hurts = sorry * (1 - during(now, LANDS_AT + 0.2, LANDS_AT + 0.4));
    const after = sorry - hurts;
    return {
      look: -0.7 * reaches + 0.35 * throws + 0.6 * after * (1 - during(now, 2.9, 3.05)),
      gaze: -0.9 * reaches + 1 * flies - 0.8 * after * (1 - during(now, 2.9, 3.05)),
      eyes: (1 - 0.95 * chews) * (1 - hurts) + 0.2 * flies,
      brows: 0.35 + 0.5 * flies + 0.3 * chews,
      frown: 0.8 * hurts - 0.5 * after,
      quirk: 0.7 * after,
      puff: 0.5 * chews + 0.25 * chew,
      open: 0.95 * flies * (1 - chews) * (1 - sorry) + 0.12 * chew + 0.3 * hurts,
      wide: 1 - 0.25 * flies - 0.25 * chews - 0.2 * sorry,
      smile: 1.2 - 0.9 * sorry + 0.8 * after * during(now, 2.9, 3.05),
    };
  },
  draw(ctx, time, [far, near], grown) {
    drawBucket(ctx, far, time, grown);
    drawFist(ctx, [far.x, far.y], { angle: 0, side: -1, thick: 2.6 }, 0, grown);
    const { index } = treating(time);
    const candy = candyAt(time, near);
    if (candy) drawCandy(ctx, { ...candy, fades: candy.fades * grown }, CANDY[index]!);
  },
};

// ---------------------------------------------------------------- A spider

const SPIDER_S = 6.9;
/** It is next to his face by then, he sees it, and it is gone again. */
const [ARRIVES, SEES, LEAVES] = [1.75, 2.7, 3.3] as const;
const THREAD = { x: 28, top: -190 };

/** How scared he is, and how glad once it has gone. */
const scared = (time: number) => {
  const shock = during(time, SEES, SEES + 0.08) - during(time, 4, 4.4);
  return {
    shock,
    relief: during(time, 4.3, 4.6),
    wipes: during(time, 4.55, 4.85) - during(time, 5.75, 6.05),
  };
};

function spiderAt(time: number): number {
  const down = during(time, 0.25, ARRIVES);
  // It bounces a bit, and jumps up when he screams.
  const bounces = 3.4 * Math.sin((time - ARRIVES) * 7) * Math.exp(-(time - ARRIVES) * 1.6);
  const jumps = 9 * Math.sin(Math.min(1, Math.max(0, (time - SEES - 0.06) / 0.3)) * Math.PI);
  const up = during(time, LEAVES, LEAVES + 0.62);
  return (
    mix(THREAD.top, -66, down) + (time > ARRIVES ? bounces : 0) - jumps + (THREAD.top + 66) * up
  );
}

const SPIDER = { body: '#6f5d9e', dark: '#463a69', legs: '#8c79bd' };

function drawSpider(ctx: Ctx, time: number): void {
  const y = spiderAt(time);
  if (y < THREAD.top + 1) return;
  const { shock } = scared(time);
  const fright = shock * Number(time < LEAVES + 0.7);
  const thread = ctx.createLinearGradient(0, THREAD.top, 0, THREAD.top + 70);
  thread.addColorStop(0, 'rgba(150, 142, 176, 0)');
  thread.addColorStop(1, 'rgba(150, 142, 176, 1)');
  ctx.strokeStyle = thread;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(THREAD.x, THREAD.top);
  ctx.lineTo(THREAD.x, y - 5);
  ctx.stroke();
  ctx.save();
  // Far up it can't be seen any more.
  ctx.globalAlpha *= during(y, THREAD.top, THREAD.top + 50);
  ctx.translate(THREAD.x + 0.6 * fright * Math.sin(time * 60), y);
  for (const side of [-1, 1]) {
    for (let leg = 0; leg < 4; leg++) {
      const wiggles = 0.9 * Math.sin(time * 9 + leg * 1.7 + side);
      const spread = (leg - 1.5) * 3.1;
      const out = side * (8.4 + (leg === 0 || leg === 3 ? -1 : 0.6) + 2 * fright);
      limb(
        ctx,
        SPIDER.legs,
        1.3,
        [side * 3, spread * 0.4],
        [out * 0.72, spread * 1.05 - 3.4 - 1.6 * fright],
        [out, spread * 1.5 + 2.6 + wiggles - 4 * fright],
      );
    }
  }
  ctx.fillStyle = SPIDER.dark;
  circle(ctx, 0, 0, 5.7);
  ctx.fillStyle = SPIDER.body;
  circle(ctx, -0.4, -0.5, 4.9);
  // It is as surprised as he is.
  const big = 1.75 + 0.75 * fright;
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#ffffff';
    circle(ctx, side * 2.1, -0.4, big);
    ctx.fillStyle = '#1d1828';
    circle(ctx, side * 2.1 - 0.6, -0.2, 0.85 - 0.15 * fright);
  }
  ctx.strokeStyle = ctx.fillStyle = '#1d1828';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  if (fright > 0.3) {
    ctx.ellipse(0, 3, 0.9, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.arc(0, 1.6, 1.3, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

/** Little lines next to his head when he screams, and the sweat that he wipes off. */
function drawFright(ctx: Ctx, time: number): void {
  const { shock } = scared(time);
  const early = shock * (1 - during(time, SEES + 0.5, SEES + 0.8));
  if (early > 0.05) {
    ctx.strokeStyle = '#ff9a2e';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.globalAlpha = early;
    ctx.beginPath();
    for (const angle of [-2, -1.6, -1.2]) {
      const [dx, dy] = [Math.sin(angle), -Math.cos(angle)];
      const from = 17 + 3 * during(time, SEES, SEES + 0.3);
      ctx.moveTo(dx * from, -65 + dy * from);
      ctx.lineTo(dx * (from + 5), -65 + dy * (from + 5));
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const drips = during(time, 4, 4.15) * (1 - during(time, 5.1, 5.3));
  if (drips < 0.05) return;
  ctx.fillStyle = '#6cc0f2';
  ctx.globalAlpha = drips;
  const y = -69 + 3 * during(time, 4.1, 5.1);
  ctx.beginPath();
  ctx.moveTo(10.4, y - 3.4);
  ctx.quadraticCurveTo(13.2, y + 0.6, 10.4, y + 1.6);
  ctx.quadraticCurveTo(7.6, y + 0.6, 10.4, y - 3.4);
  ctx.fill();
  ctx.globalAlpha = 1;
}

const spider: Game = {
  seconds: [SPIDER_S, SPIDER_S],
  around: true,
  hands: (time) => {
    const { shock, wipes } = scared(time);
    if (shock > 0.03) {
      // On his cheeks, and trembling.
      const shakes = 0.7 * Math.sin(time * 47) * shock;
      return [
        between({ x: -13, y: -32 }, { x: -10.6 + shakes, y: -60.5 }, shock),
        between({ x: 13, y: -32 }, { x: 10.6 + shakes, y: -60.5 }, shock),
      ];
    }
    if (wipes < 0.02) return [null, null];
    const along = during(time, 4.95, 5.6);
    return [null, between({ x: 14, y: -34 }, { x: mix(-2, 11, along), y: -70.5 }, wipes)];
  },
  face: (time) => {
    const { shock, relief } = scared(time);
    // He whistles a song. Is there something? No... Yes!
    const whistles = (1 - during(time, 1.9, 2.05)) * during(time, 0.2, 0.4);
    const feels = during(time, 1.95, 2.15) - during(time, SEES, SEES + 0.1);
    const follows = during(time, LEAVES, LEAVES + 0.3) - during(time, 4.2, 4.45);
    const over = during(time, 5.9, 6.15);
    const phew = relief * (1 - over);
    return {
      look: -0.65 * whistles + 0.95 * during(time, 2.35, 2.55) * (1 - relief),
      gaze: 0.35 * whistles + 0.9 * follows,
      eyes: 1 + 0.4 * shock - 0.75 * phew,
      brows: 0.4 * whistles + 0.35 * feels + 1 * shock + 0.6 * phew + 0.3 * over,
      frown: -1 * shock - 0.4 * phew,
      quirk: 0.8 * feels,
      open: (0.24 + 0.08 * Math.sin(time * 11)) * whistles + 0.98 * shock + 0.2 * phew,
      wide: 1 - 0.68 * whistles - 0.12 * shock - 0.5 * phew,
      smile: 1 - whistles - 0.6 * feels - 1.7 * shock - 0.7 * phew,
      puff: 0.6 * phew * (1 - during(time, 5.2, 5.5)),
    };
  },
  draw(ctx, time) {
    drawSpider(ctx, time);
    drawFright(ctx, time);
  },
};

// ---------------------------------------------------------------- Another costume

const DISGUISE_S = 3.4;
/** By then the smoke is all around him, and he has something else on. */
export const CHANGED_AT = 0.98;
const SMOKE = { dark: '#7558bd', color: '#9f86dd', light: '#ab94e4' };

/** Where the puffs of the cloud are: far to the side, up, how big, and how late. */
const CLOUD: readonly (readonly [number, number, number, number])[] = [
  [-17, -8, 15, 0],
  [18, -7, 14, 0.03],
  [1, -12, 18, 0.01],
  [-25, -25, 13, 0.07],
  [25, -28, 14, 0.05],
  [-9, -32, 19, 0.03],
  [12, -38, 18, 0.05],
  [-24, -48, 15, 0.08],
  [25, -54, 13, 0.1],
  [-3, -56, 20, 0.06],
  [16, -69, 16, 0.1],
  [-19, -71, 16, 0.09],
  [1, -80, 18, 0.1],
  [-12, -96, 14, 0.13],
  [13, -94, 14, 0.14],
  [2, -108, 14, 0.16],
];
/** When the smoke starts, and how long it is there. */
const PUFFS_AT = CHANGED_AT - 0.36;

function drawCloud(ctx: Ctx, time: number): void {
  const since = time - PUFFS_AT;
  if (since < 0 || since > 1.6) return;
  const puffs = CLOUD.flatMap(([x, y, size, late], i) => {
    const age = since - late;
    if (age < 0) return [];
    const big = during(age, 0, 0.18);
    // Each gets smaller on its way out, and one is slower than the other.
    const goes = during(age, 0.32 + 0.03 * (i % 4), 0.95 + 0.07 * (i % 5));
    const swirls = 3 * Math.sin(age * 6 + i * 2.1);
    return {
      x: x * (0.4 + 0.6 * big + 0.55 * goes) + swirls,
      y: y * (0.85 + 0.15 * big) - 17 * goes,
      r: size * big * (1 - goes) ** 0.8,
    };
  });
  // Where they touch they are one cloud.
  for (const [color, aside, up, part] of [
    [SMOKE.dark, 0.05, -0.06, 1.04],
    [SMOKE.color, -0.03, 0.04, 0.96],
    [SMOKE.light, -0.2, 0.24, 0.62],
  ] as const) {
    ctx.fillStyle = color;
    for (const { x, y, r } of puffs) if (r > 0.3) circle(ctx, x + aside * r, y - up * r, r * part);
  }
  // Some stars fly out of it.
  const flies = Math.min(1, Math.max(0, (since - 0.2) / 1.1));
  if (flies === 0 || flies === 1) return;
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const far = (34 + 7 * (i % 3)) * (1 - (1 - flies) ** 2);
    ctx.fillStyle = i % 2 ? '#ffc933' : '#ff9a2e';
    const [x, y] = [Math.sin(angle) * far * 1.25, -54 - Math.cos(angle) * far * 1.1];
    traceSparkle(ctx, x, y + 16 * flies ** 2, 4.2 * Math.sin(flies * Math.PI));
    ctx.fill();
  }
}

const disguise: Game = {
  seconds: [DISGUISE_S, DISGUISE_S],
  around: true,
  hands: (time) => {
    // A turn of his hands, up with them, and look at that!
    const up = during(time, 0.35, 0.75) - during(time, 1.3, 1.6);
    const shows = during(time, 1.3, 1.65) - during(time, 3, 3.3);
    const rolls = (1 - during(time, 0.35, 0.6)) * during(time, 0, 0.15);
    const hand = (side: number): Point => {
      const turn = time * 17 + (side < 0 ? Math.PI : 0);
      const low = {
        x: side * 7 + 3.4 * Math.cos(turn) * rolls,
        y: -40 + 3.4 * Math.sin(turn) * rolls,
      };
      const high = between(low, { x: side * 18, y: -75 }, up);
      const sways = 1.5 * Math.sin(time * 5 + side);
      return between(high, { x: side * 25, y: -47 + sways * side }, shows);
    };
    return [hand(-1), hand(1)];
  },
  face: (time) => {
    const ready = 1 - during(time, 0.4, 0.6);
    const down = during(time, 1.75, 1.95) - during(time, 2.3, 2.5);
    const proud = during(time, 1.2, 1.35);
    return {
      ...{ look: 0.3 * down, gaze: -0.9 * down, eyes: 1 - 0.25 * proud + 0.15 * down },
      ...{ brows: 0.25 + 0.6 * Math.max(proud, down), frown: 0.6 * ready },
      ...{ quirk: 0.7 * ready, open: 0.5 * proud + 0.35 * during(time, 0.45, 0.6) * (1 - proud) },
      ...{ wide: 1.1, smile: 1.2 },
    };
  },
  draw: drawCloud,
};

export const SPOOKS = { haunt, treat, spider, disguise };

/** What the rest of him does then: how high he jumps, and how far he goes back (or ahead). */
export function spookedPose(
  play: string,
  time: number,
): { hop: number; bent: number; lean: number } {
  if (play === 'haunt') return { hop: booing(time).hop, bent: 0, lean: 0 };
  if (play === 'spider') {
    const { shock } = scared(time);
    const jumps = Math.sin(Math.min(1, Math.max(0, (time - SEES) / 0.36)) * Math.PI);
    return { hop: 11 * jumps, bent: 0.8 * shock * (1 - jumps), lean: 0 };
  }
  if (play === 'disguise') {
    const down = during(time, 0.1, 0.35) - during(time, 0.4, 0.6);
    const jumps = Math.sin(Math.min(1, Math.max(0, (time - 0.5) / 0.4)) * Math.PI);
    return { hop: 8 * jumps, bent: 0.8 * down, lean: 0 };
  }
  return { hop: 0, bent: 0, lean: 0 };
}

/** When something throws his hat up, in seconds, and how hard. */
export const hatJumps = (play: string): { at: readonly number[]; hard: number } => {
  if (play === 'haunt') return { at: HAT_JUMPS, hard: 115 };
  if (play === 'spider') return { at: [SEES + 0.03], hard: 150 };
  return { at: [], hard: 0 };
};

// ---------------------------------------------------------------- Lighting a pumpkin

/** He bends down to it with a match, and it goes on. */
export const KINDLE_S = 2.3;
export const LIT_AT = 1.35;
const STRIKES_AT = 0.42;
const MATCH = 8;

/** How far down he is for that: 0 when he stands. */
export const bowsToLight = (time: number) =>
  during(time, 0.6, LIT_AT - 0.25) - during(time, LIT_AT + 0.05, LIT_AT + 0.35);

/** How far the match is on its way to the pumpkin. */
export const holdsMatch = (time: number) => during(time, 0.7, LIT_AT - 0.12);

/** His hands: `at` is where the match has to go, next to his feet, that far ahead of him and up. */
export function kindlingHands(time: number, ahead: number, up: number): Hands {
  // He gives a start when the bats come out of it.
  const starts = during(time, LIT_AT + 0.08, LIT_AT + 0.22);
  if (time > 1.95) return [null, null];
  const ready = { x: 13, y: -45 };
  const strikes = 5 * (during(time, 0.3, STRIKES_AT) - during(time, STRIKES_AT, 0.6));
  const at = between(
    { x: ready.x + strikes, y: ready.y },
    { x: ahead - MATCH * 0.8, y: up },
    holdsMatch(time),
  );
  if (starts === 0) return [at, time < 0.6 ? { x: 7.5, y: -43 } : null];
  return [
    between(at, { x: 21, y: -58 }, starts),
    between({ x: 15, y: -34 }, { x: 17.5, y: -50 }, starts),
  ];
}

/** Which way it goes from his hand: up at first, and then ahead, into the pumpkin. */
const matchPoints = (time: number) => mix(-0.95, 0.12, holdsMatch(time));

/** His fingers around its end. */
export function gripOnMatch(way: number, time: number): Grip {
  const angle = matchPoints(time);
  return { angle: way < 0 ? Math.PI - angle : angle, side: way, thick: 1.9 };
}

/** `way` is where he bends to. It burns from its end, until the pumpkin does. */
export function drawMatch(ctx: Ctx, hand: Point, way: number, time: number): void {
  if (time < 0.12 || time > LIT_AT + 0.1) return;
  const angle = matchPoints(time);
  const tip = {
    x: hand.x + way * Math.cos(angle) * MATCH,
    y: hand.y + Math.sin(angle) * MATCH,
  };
  limb(ctx, '#8a5a33', 1.9, [hand.x, hand.y], [tip.x, tip.y]);
  limb(ctx, '#e8c48f', 1.1, [hand.x, hand.y], [tip.x, tip.y]);
  const burns = during(time, STRIKES_AT, STRIKES_AT + 0.12);
  if (burns === 0) {
    ctx.fillStyle = '#c8322b';
    circle(ctx, tip.x, tip.y, 1.4);
    return;
  }
  const flares = 1 + 0.8 * Math.exp(-(time - STRIKES_AT) * 9);
  const flickers = 1 + 0.14 * Math.sin(time * 31) + 0.08 * Math.sin(time * 53);
  for (const [color, part] of [
    ['#ff8f1f', 1],
    ['#ffd24a', 0.68],
    ['#ffffff', 0.34],
  ] as const) {
    const size = 3.1 * part * burns * flares;
    const high = size * 2.5 * flickers;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y - high);
    ctx.quadraticCurveTo(tip.x + size * 1.25, tip.y - size * 0.4, tip.x, tip.y + size * 0.5);
    ctx.quadraticCurveTo(tip.x - size * 1.25, tip.y - size * 0.4, tip.x, tip.y - high);
    ctx.fill();
  }
}

/** The pumpkin that hangs there instead of his lantern, below where its handle ends. */
export function drawJackLantern(ctx: Ctx, flicker: number): void {
  ctx.save();
  ctx.translate(0, 8.4);
  const glow = ctx.createRadialGradient(0, 0.5, 1, 0, 0.5, 9);
  glow.addColorStop(0, 'rgba(255, 214, 110, 0.55)');
  glow.addColorStop(1, 'rgba(255, 150, 40, 0)');
  drawJack(ctx, 1);
  ctx.globalAlpha *= Math.min(1, 0.85 * flicker ** 4);
  ctx.fillStyle = glow;
  circle(ctx, 0, 0.5, 9);
  ctx.restore();
  limb(ctx, '#5f7f35', 2.4, [0, 1.6], [0.8, -0.8]);
}
