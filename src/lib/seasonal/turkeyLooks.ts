/**
 * What the turkey of Thanksgiving looks like (see turkey.ts for what it does). It is drawn around
 * the spot where it stands, in the same units as Dan (see danLooks.ts), so what is above that has
 * a negative y.
 */

import { circle, limb, mix } from './drawing.ts';
import type { Spot } from './drawing.ts';
import { trace } from './shapes.ts';
import { drawTail, featherShape } from './turkeyTail.ts';

type Ctx = CanvasRenderingContext2D;

/** How it looks right now. All of it changes gradually, so that it never snaps from one to another. */
export interface TurkeyPose {
  /** Which way it is turned: 1 is right, -1 left, and 0 straight towards us. */
  turn: number;
  /** Where it is in its stride, and how much of one it is: 0 when it stands still. */
  stride: number;
  walking: number;
  /** How much lower it is than standing up, its legs pulled up, and its beak down (above 0), in radians. */
  crouch: number;
  tuck: number;
  lean: number;
  /** Its head: stretched up (1) or pulled in (-1), out ahead, down on the ground, and nodding. */
  neck: number;
  ahead: number;
  peck: number;
  nod: number;
  /** Its tail, from closed to a whole wheel, and all of its feathers up. */
  fan: number;
  puff: number;
  /** Its wings away from it, and how far up they are: from -1 to 1. */
  wings: number;
  beat: number;
  /** Its beak open, its eyes (0 is shut, 1 as usual), and how cross it is. */
  beak: number;
  eyes: number;
  blink: number;
  cross: number;
  /** How far what hangs from its beak swings, in radians. */
  swing: number;
  /** The ribbon that it has got from Dan. */
  ribbon: number;
}

export const turkeyAtRest = (): TurkeyPose => ({
  ...{ turn: 1, stride: 0, walking: 0, crouch: 0, tuck: 0, lean: 0 },
  ...{ neck: 0, ahead: 0, peck: 0, nod: 0, fan: 0, puff: 0, wings: 0, beat: 0 },
  ...{ beak: 0, eyes: 1, blink: 0, cross: 0, swing: 0, ribbon: 0 },
});

/** How far everything of it can get from where it stands. */
export const TURKEY_REACH = { side: 46, up: 58, down: 10 };
/** How far ahead of its feet its beak gets, and how high its back is. */
export const TURKEY_BEAK = 23;
export const TURKEY_HIGH = 44;

const BODY = '#99603a';
const BODY_SHADE = '#5f3820';
const BREAST = '#b87a49';
const SCALLOP = '#7c4a2a';
const WING = '#7a4828';
const WING_TIP = '#ead3a4';
const HEAD = '#c78d62';
const HEAD_SHADE = '#85532f';
const RED = '#e2403c';
const RED_SHADE = '#a32328';
const BEAK = '#f7b733';
const BEAK_SHADE = '#b87a14';
const LEGS = '#eb9f38';
const LEGS_SHADE = '#a8661a';
const INK = '#23272e';
const RIBBON = '#3f7df0';
const RIBBON_SHADE = '#2450ad';

/** Where its hips are: it leans from there. */
const HIPS = 12;
/** How long its steps are to each side of that, and how high it lifts its feet. */
const STEP = 6;
const LIFTS = 4.6;
/** How far it gets with a whole stride: its feet stay where they are on the ground. */
export const STRIDE = STEP * 4;

/** Where a foot is, from below its hip: ahead, and off the ground. */
export function turkeyFoot(stride: number, walking: number): { ahead: number; raised: number } {
  const whole = Math.PI * 2;
  const at = (((stride % whole) + whole) % whole) / Math.PI;
  if (at < 1) return { ahead: STEP * (1 - 2 * at) * walking, raised: 0 };
  const part = at - 1;
  const swung = part * part * (3 - 2 * part);
  return {
    ahead: STEP * (2 * swung - 1) * walking,
    raised: LIFTS * Math.sin(part * Math.PI) * walking,
  };
}

/** Someone has pinned this on it: from where it is, with two ends that hang down. */
function drawRibbon(ctx: Ctx, [x, y]: Spot, turn: number, swing: number, grown: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(grown * (1 - 0.18 * Math.abs(turn)), grown);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(-0.34 * side + 0.35 * swing);
    ctx.beginPath();
    ctx.moveTo(-1.7, 1);
    ctx.lineTo(1.7, 1);
    ctx.lineTo(2.1, 10);
    ctx.lineTo(0, 8.2);
    ctx.lineTo(-2.1, 10);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? RIBBON_SHADE : RIBBON;
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = RIBBON_SHADE;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const at = (i / 10) * Math.PI * 2;
    ctx.moveTo(Math.cos(at) * 3.5 + 1.5, Math.sin(at) * 3.5);
    ctx.arc(Math.cos(at) * 3.5, Math.sin(at) * 3.5, 1.5, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = RIBBON;
  circle(ctx, 0, 0, 3.9);
  ctx.fillStyle = '#ffffff';
  circle(ctx, 0, 0, 2.5);
  // A star on it.
  ctx.fillStyle = '#f2b632';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const far = i % 2 ? 0.85 : 2.05;
    ctx.lineTo(Math.sin((i * Math.PI) / 5) * far, -Math.cos((i * Math.PI) / 5) * far);
  }
  ctx.fill();
  ctx.restore();
}

/** All of it. */
export function drawTurkey(ctx: Ctx, pose: TurkeyPose): void {
  const { turn, crouch, tuck, lean, fan, puff, wings, beat, peck, swing } = pose;
  const side = Math.abs(turn);
  /** How much of its front we see. */
  const toUs = Math.sqrt(Math.max(0, 1 - turn ** 2));
  const drop = 5 * crouch;
  /** So far ahead of its feet, up from them, and to its left is there for us. */
  const at = (ahead: number, up: number, aside = 0): [number, number] => [
    ahead * turn + aside * toUs,
    -up + 0.22 * ahead * toUs,
  ];
  const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
  /** The same for what leans along with its body. */
  const on = (ahead: number, up: number, aside = 0): [number, number] => {
    const high = up - HIPS;
    return at(ahead * cos + high * sin, HIPS + high * cos - ahead * sin - drop, aside);
  };

  ctx.save();
  ctx.translate(...on(-8.5, 18.5));
  ctx.rotate(lean * turn * 0.8);
  drawTail(ctx, turn, fan);
  ctx.restore();

  const leg = (left: number) => {
    const { ahead, raised } = turkeyFoot(pose.stride + (left > 0 ? 0 : Math.PI), pose.walking);
    const hip = on(-1, HIPS - 1, 3.4 * left);
    const foot = [mix(ahead, -7 - left, tuck), mix(raised, 4.5 + left, tuck)] as const;
    const ankle = at(foot[0], foot[1] + 1.4, 3.6 * left);
    // Its knee bends the other way around.
    const bent = 1.8 + 0.5 * raised + 2.4 * crouch + 3 * tuck;
    const knee: Spot = [
      (hip[0] + ankle[0]) / 2 - bent * turn,
      (hip[1] + ankle[1]) / 2 + 0.15 * bent,
    ];
    const toes = [-1, 0, 1].map((toe): Spot[] => {
      const [far, wide] = [4.4 - 0.7 * Math.abs(toe), 2.3 * toe];
      const down = 1.5 * tuck;
      return [ankle, [ankle[0] + far * turn + wide * toUs, ankle[1] + 1 + 0.5 * toUs + down]];
    });
    toes.push([ankle, [ankle[0] - 2.2 * turn, ankle[1] + 1 - 0.4 * toUs]]);
    limb(ctx, LEGS_SHADE, 3.2, hip, knee, ankle);
    for (const toe of toes) limb(ctx, LEGS_SHADE, 2.5, ...toe);
    limb(ctx, LEGS, 2, hip, knee, ankle);
    for (const toe of toes) limb(ctx, LEGS, 1.4, ...toe);
    limb(ctx, BODY_SHADE, 7.6, on(-0.5, HIPS + 2, 3.2 * left), hip);
    limb(ctx, BODY, 6.2, on(-0.7, HIPS + 2, 3.2 * left), hip);
  };

  /** `near` is how close it is to us. */
  const wing = (left: number, near: number) => {
    const root = on(1.5, 21, 7.4 * left);
    // Folded it lies along its side, and open it goes up and down next to it.
    const folded: Spot = [-12.5 * turn + 1.6 * left * toUs, 5 + 5.5 * toUs];
    const up = beat * 17;
    const open: Spot = [-5.5 * turn + 17 * left * toUs, 2 - up - 3 * near * side];
    const to: Spot = [mix(folded[0], open[0], wings), mix(folded[1], open[1], wings)];
    const long = Math.max(8, Math.hypot(...to)) * (1 + 0.16 * wings);
    ctx.save();
    ctx.translate(...root);
    ctx.rotate(Math.atan2(to[0], -to[1]));
    // The ends of its feathers, and what covers them.
    const back = turn * side - left * toUs;
    for (const [i, short] of [0.86, 0.94, 1].entries()) {
      ctx.save();
      ctx.rotate(-0.34 * (2 - i) * back * mix(0.55, 1, wings));
      trace(ctx, featherShape(long * short + 0.8, 6.8, 0.7));
      ctx.fillStyle = BODY_SHADE;
      ctx.fill();
      trace(ctx, featherShape(long * short, 5.6, 0.7));
      ctx.fillStyle = WING_TIP;
      ctx.fill();
      trace(ctx, featherShape(long * short * 0.82, 5.8, 0.7));
      ctx.fillStyle = WING;
      ctx.fill();
      ctx.restore();
    }
    trace(ctx, featherShape(long * 0.6, 8.2, 0.75));
    ctx.fillStyle = SCALLOP;
    ctx.fill();
    trace(ctx, featherShape(long * 0.54, 6.8, 0.75));
    ctx.fillStyle = BODY;
    ctx.fill();
    ctx.restore();
  };

  // Its right side is on our left when it faces us.
  const sides = [-1, 1]
    .map((left) => ({ left, near: -left * turn }))
    .sort((a, b) => a.near - b.near);
  const [far, close] = [sides[0]!, sides[1]!];
  leg(far.left);
  if (side > 0.12) wing(far.left, far.near);
  leg(close.left);

  // Its body, and its breast in front of that.
  const round = 1 + 0.13 * puff;
  const [bodyX, bodyY] = on(-0.6, 17.5);
  const [breastX, breastY] = on(4.6, 18.2);
  const angle = (lean - 0.24) * turn;
  const [wide, high] = [mix(10.6, 12.6, side) * round, mix(10.6, 9.4, side) * round];
  const chest = mix(8.4, 7.9, side) * round;
  const shape = (color: string, more: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(bodyX, bodyY, wide + more, high + more, angle, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, breastX, breastY, chest + more);
  };
  shape(BODY_SHADE, 0.9);
  shape(BODY, -0.1);
  ctx.fillStyle = BREAST;
  circle(ctx, breastX + 0.6 * turn, breastY + 0.3, chest - 1.2);
  ctx.strokeStyle = SCALLOP;
  ctx.lineWidth = 0.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [row, count] of [2, 3, 2].entries()) {
    for (let i = 0; i < count; i++) {
      const aside = (i - (count - 1) / 2) * 4.1;
      const [x, y] = [breastX + 0.9 * turn + aside, breastY - 2.6 + 3.2 * row];
      ctx.moveTo(x - 1.4, y);
      ctx.quadraticCurveTo(x, y + 1.9, x + 1.4, y);
    }
  }
  ctx.stroke();

  // Its neck goes to wherever its head is.
  const base = on(6.4, 22);
  const calm = [9.5 + pose.nod, 38.5 + 4.5 * pose.neck] as const;
  const out = [17.5 + 0.6 * pose.nod, 31 + 3 * pose.neck] as const;
  const [stands, runs] = [on(...calm), on(...out)];
  const reaches: Spot = [mix(stands[0], runs[0], pose.ahead), mix(stands[1], runs[1], pose.ahead)];
  const ground = at(14.5, 10.2);
  const head: [number, number] = [
    mix(reaches[0], ground[0], peck),
    mix(reaches[1], ground[1], peck),
  ];
  const bend = on(mix(mix(6.6, 11.5, pose.ahead), 15.5, peck), mix(30, 24.5, peck));
  const neck = (color: string, size: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.moveTo(...base);
    ctx.quadraticCurveTo(...bend, ...head);
    ctx.stroke();
  };
  neck(BODY_SHADE, 7.2 + puff);
  neck(HEAD_SHADE, 6.2 + puff);
  neck(HEAD, 5 + puff);
  // The feathers that it comes out of.
  ctx.fillStyle = BODY_SHADE;
  circle(ctx, base[0], base[1] + 0.6, 5.5 + puff);
  ctx.fillStyle = BREAST;
  circle(ctx, base[0], base[1] + 1.4, 4.9 + puff);

  if (pose.ribbon > 0.02) {
    const [x, y] = on(10.5, 20.5);
    drawRibbon(ctx, [x, y], turn, swing, pose.ribbon);
  }

  // From here on everything is around its head, which bows down to the ground.
  ctx.save();
  ctx.translate(...head);
  ctx.rotate((1.02 * peck + 0.25 * lean) * turn);
  const near = (ahead: number, up: number, aside = 0): [number, number] => [
    ahead * turn + aside * toUs,
    -up + 0.3 * ahead * toUs,
  ];
  const drops = (from: Spot, long: number, size: number, swings: number) => {
    const to: Spot = [from[0] - Math.sin(swings) * long, from[1] + Math.cos(swings) * long];
    limb(ctx, RED_SHADE, size + 1.1, from, to);
    limb(ctx, RED, size, from, to);
  };
  const hangs = swing - (1.02 * peck + 0.25 * lean) * turn;
  drops(near(1.8, -2.6), 5.2 * (1 - 0.4 * peck), 3.4, hangs);
  ctx.fillStyle = HEAD_SHADE;
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HEAD;
  ctx.beginPath();
  ctx.ellipse(-0.15, -0.25, 4.85, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const open = pose.beak;
  /** Half of its beak, from where it grows to its tip. */
  const bill = (color: string, tip: Spot, over: Spot, corner: Spot) => {
    const [[tipX, tipY], [overX, overY]] = [near(...tip), near(...over)];
    const [[leftX, leftY], [rightX, rightY]] = [near(...corner, -2.4), near(...corner, 2.4)];
    ctx.beginPath();
    ctx.moveTo(leftX, leftY);
    ctx.quadraticCurveTo(overX - 1.6 * toUs, overY, tipX, tipY);
    ctx.quadraticCurveTo(overX + 1.6 * toUs, overY, rightX, rightY);
    ctx.quadraticCurveTo(
      near(3, 0)[0],
      near(3, corner[1] + 1.6 * Math.sign(over[1]))[1],
      leftX,
      leftY,
    );
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = BEAK_SHADE;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
    // Seen from the side, it is as high as it is wide.
    if (side < 0.05) return;
    ctx.beginPath();
    ctx.moveTo(...near(3.4, over[1]));
    ctx.quadraticCurveTo(...near(over[0] + 1.6, over[1]), tipX, tipY);
    ctx.lineTo(...near(3.4, corner[1]));
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  };
  bill('#d9952a', [9.6 - 1.4 * open, -1.6 - 3.4 * open], [6, -3.1 - 2 * open], [3.6, -1.1]);
  bill(BEAK, [11.2, -1.4 + 1.6 * open], [6.6, 2.6 + 0.5 * open], [3.6, -0.7]);
  // One hangs over its beak.
  drops(near(5.2, 2.1), 4.6 - 0.8 * open, 1.6, hangs - 0.2 * turn - 0.5 * toUs);

  for (const left of [-1, 1]) {
    const [cosEye, sinEye] = [Math.cos(0.82 * left), Math.sin(0.82 * left)];
    const seen = cosEye * toUs - sinEye * turn;
    if (seen < 0.06) continue;
    const [x, y] = near(cosEye * 3.4, 1.5, sinEye * 3.6);
    const flat = Math.min(1, 0.35 + seen);
    const opens = Math.max(0.1, pose.eyes * (1 - pose.blink));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flat, 1);
    ctx.fillStyle = HEAD_SHADE;
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.6, 2.5 * Math.min(1.25, opens) + 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.15, 2.15 * Math.min(1.25, opens), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0.55 * turn, 0.1, 1.12, 1.2 * Math.min(1, opens), 0, 0, Math.PI * 2);
    ctx.fill();
    if (pose.cross > 0.03) {
      // Its lids come down to its beak, under a brow.
      const way = Math.sign(turn * side - left * toUs || 1);
      const edge = -2.6 + 1.7 * pose.cross;
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.6, 2.85, 0, 0, Math.PI * 2);
      ctx.save();
      ctx.clip();
      ctx.rotate(0.44 * pose.cross * way);
      ctx.fillStyle = HEAD;
      ctx.fillRect(-4, -5, 8, 5 + edge);
      ctx.restore();
      ctx.rotate(0.44 * pose.cross * way);
      ctx.globalAlpha *= Math.min(1, 2 * pose.cross);
      limb(ctx, HEAD_SHADE, 1.3, [-2.7, edge], [2.7, edge]);
    }
    ctx.restore();
  }
  ctx.restore();

  if (side <= 0.12) wing(far.left, far.near);
  wing(close.left, close.near);
}
