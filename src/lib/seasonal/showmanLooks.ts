/**
 * What the man with the fireworks looks like (see showman.ts for what he does).
 * He is drawn around the spot where he stands, so what is above it has a negative y.
 */

import type { Occasion, Point } from './fireworks.ts';

/** How he looks right now. All of it changes gradually, so that he never snaps from one to another. */
export interface Pose {
  /** Which way he is turned: 1 is right, -1 left, and 0 straight towards us. */
  turn: number;
  /** Where he is in his stride, and how much of one it is: 0 when he stands still. */
  stride: number;
  walking: number;
  /** The angle of the launcher above level, and whether it is on his shoulder (1) or in his hands (0). */
  lift: number;
  shoulder: number;
  /** How far the last shot has pushed him back, and how bright its flash still is. */
  recoil: number;
  flash: number;
  /** His arm up to wave, or out to his hat. */
  wave: number;
  reach: number;
  /** His knees bent, and his legs pulled up. */
  crouch: number;
  tuck: number;
  /** Leaning forward (or back, below 0), in radians, and his arm waving about to keep his balance. */
  lean: number;
  flail: number;
  /** The angles of the two halves of his scarf: 0 hangs down, and more is out behind him. */
  scarf: number;
  scarfTip: number;
  /** How much lower than the floor his body and each of his feet are, on ground that gives way. */
  sink: number;
  frontFoot: number;
  backFoot: number;
  /** Where he looks: from left (-1) to right, and from down (-1) to up. */
  look: number;
  gaze: number;
  /** His eyes: 0 is shut, 1 as usual, and more is wide. A wink shuts one, a blink both. */
  eyes: number;
  wink: number;
  blink: number;
  /** His eyebrows: from low (-1) to high, from worried (-1) to fierce, and one higher than the other. */
  brows: number;
  frown: number;
  quirk: number;
  /** His mouth: from closed to wide open, how wide it is, and from sad (-1) to a smile (1). */
  open: number;
  wide: number;
  smile: number;
  clock: number;
}

export interface Outfit {
  shirt: string;
  pants: string;
  tube: string;
  stripes: string;
  rim: string;
  hat: 'top' | 'party';
  /** For winter. */
  scarf: string | null;
}

export const OUTFITS: Record<Occasion, Outfit> = {
  'new-year': {
    shirt: '#7a4bd0',
    pants: '#2b3550',
    tube: '#e9a93a',
    stripes: '#fff1cf',
    rim: '#8a5d10',
    hat: 'party',
    scarf: '#2fae85',
  },
  'fourth-of-july': {
    shirt: '#3f74e6',
    pants: '#22336b',
    tube: '#d9323f',
    stripes: '#ffffff',
    rim: '#27408b',
    hat: 'top',
    scarf: null,
  },
};

const SKIN = '#e5b083';
const HAIR = '#5b3a22';
const INK = '#23272e';
/** Where he holds the back end of the launcher in his hands: clear of him at any angle. */
const HELD: Point = { x: 21, y: -42 };
const BARREL = 52;
export const BARREL_WIDTH = 12.5;
/** How far from its back end the launcher rests on his shoulder. */
const RESTS_AT = 22;
/** Where the brim of his hat is when he stands up straight. */
export const HAT_Y = -73;

/**
 * Where the launcher is if he faces right: `shoulder` is 1 when it is on his
 * shoulder, and `kick` is 1 right after a shot.
 */
export function launcherAt(
  lift: number,
  kick: number,
  shoulder: number,
): { back: Point; front: Point } {
  const [ahead, up] = [Math.cos(lift), Math.sin(lift)];
  // It comes forward as it points up, or his head would be in front of it.
  const rest = { x: 11 * up - 1 - ahead * RESTS_AT, y: -56 + up * RESTS_AT };
  const back = {
    x: HELD.x + (rest.x - HELD.x) * shoulder - ahead * kick * 4,
    y: HELD.y + (rest.y - HELD.y) * shoulder + up * kick * 4,
  };
  return { back, front: { x: back.x + ahead * BARREL, y: back.y - up * BARREL } };
}

/** How much lower than standing straight his body is. */
export function dropOf({ crouch, stride, walking, clock, sink }: Pose): number {
  const bob = (1 - Math.cos(stride * 2)) * 0.9 * walking + Math.sin(clock * 2.4) * 0.4;
  return crouch * 7 - bob + sink;
}

/** How high his hips are: he leans from there. */
const HIPS = -28;

/** Where his hat belongs, from where he stands. */
export function headTop(pose: Pose): Point & { angle: number } {
  const angle = pose.lean * pose.turn;
  const above = HIPS - HAT_Y;
  return {
    x: Math.sin(angle) * above,
    y: HIPS + dropOf(pose) - Math.cos(angle) * above,
    angle,
  };
}

/** Where a foot is, to the side of him, and how far it is off the ground. */
export function footOf(pose: Pose, front: boolean): { x: number; raised: number } {
  const { stride, walking, tuck, turn } = pose;
  const phase = front ? stride : stride + Math.PI;
  // In a jump he pulls his legs up, one more than the other.
  const forward = Math.sin(phase) * 11 * walking + tuck * (front ? 5 : -6);
  const apart = (front ? 4.5 : -4.5) * Math.max(0, 1 - walking);
  return {
    x: forward * turn + apart,
    raised: Math.max(0, Math.cos(phase)) * 5 * walking + tuck * (front ? 11 : 5),
  };
}

export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A limb or anything else that is a thick line. */
function limb(
  ctx: CanvasRenderingContext2D,
  color: string,
  size: number,
  ...points: [x: number, y: number][]
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
}

/**
 * Everything that sticks out in front of him is at x times `turn`. That makes
 * it come around in front of him when he turns, instead of flipping over.
 */
export function drawMan(
  ctx: CanvasRenderingContext2D,
  outfit: Outfit,
  pose: Pose,
  hat: Point & { angle: number },
): void {
  const { turn, walking, shoulder, wave, reach, crouch, flail, clock } = pose;
  const drop = dropOf(pose);
  // He lowers the launcher while it passes in front of him.
  const lift = pose.lift * (0.2 + 0.8 * turn ** 2);
  const { back } = launcherAt(lift, pose.recoil, shoulder);
  /** A spot on the launcher: this far from its back end, and this far below its middle. */
  const on = (along: number, below: number): [number, number] => [
    (back.x + Math.cos(lift) * along + Math.sin(lift) * below) * turn,
    back.y - Math.sin(lift) * along + Math.cos(lift) * below,
  ];
  const launcher = () =>
    drawLauncher(ctx, outfit, on(0, 0), on(BARREL, 0), Math.sqrt(1 - turn ** 2) * Math.cos(lift));
  // On his far shoulder it is behind his head. It changes over while it is clear of him.
  const behind = shoulder > 0.06;

  /** From his hips up, he leans. */
  const lean = () => {
    ctx.save();
    ctx.translate(0, HIPS + drop);
    ctx.rotate(pose.lean * turn);
    ctx.translate(0, -HIPS);
  };

  lean();
  if (behind) launcher();
  ctx.restore();
  for (const front of [false, true]) {
    const foot = footOf(pose, front);
    const sole = (front ? pose.frontFoot : pose.backFoot) - foot.raised;
    const hips = HIPS + drop;
    const knee = foot.x / 2 + (2.5 * walking + 5 * crouch) * turn;
    limb(
      ctx,
      outfit.pants,
      6.5,
      [0, hips],
      [knee, (hips + sole) / 2 - 1.5 + crouch * 0.4],
      [foot.x, -4 + sole],
    );
    limb(ctx, INK, 5, [foot.x, -2.5 + sole], [foot.x + 4.5 * turn, -2.5 + sole]);
  }

  lean();
  limb(ctx, outfit.shirt, 15, [0, -33], [0, -45]);
  if (!behind) launcher();

  // His other arm holds the launcher too, until it swings down and up behind him
  // to wave, or goes to his hat.
  const mix = (from: number, to: number, part: number) => from + (to - from) * part;
  const grip = on(mix(23, 40, shoulder), mix(-4, 4, shoulder));
  const high = [(-17 + Math.sin(clock * 11) * 5 * wave) * turn, -77.5] as const;
  const swing = (from: number, by: number, to: number) =>
    from * (1 - wave) ** 2 + 2 * by * wave * (1 - wave) + to * wave ** 2;
  const brim = [hat.x + 5 * turn, hat.y - drop + 1] as const;
  // Round and round, when he is about to fall over.
  const round = clock * 15;
  const hand: [number, number] = [
    mix(
      mix(swing(grip[0], -14 * turn, high[0]), (Math.cos(round) * 12 - 17) * turn, flail),
      brim[0],
      reach,
    ),
    mix(mix(swing(grip[1], -14, high[1]), Math.sin(round) * 14 - 54, flail), brim[1], reach),
  ];
  const elbow: [number, number] = [
    mix((mix(8, 14, shoulder) - 22 * Math.max(wave, flail)) * turn, hand[0] / 2 - 7 * turn, reach),
    mix(-43 - 12 * wave, (hand[1] - 48) / 2, reach),
  ];
  limb(ctx, outfit.shirt, 5.5, [-3 * turn, -48], elbow, hand);

  drawFace(ctx, pose);
  if (outfit.scarf) {
    limb(ctx, outfit.scarf, 5, [-6, -54], [6, -54]);
    const [near, far] = [pose.scarf, pose.scarfTip];
    const half = [(-6 - Math.sin(near) * 9) * turn, -53 + Math.cos(near) * 9] as const;
    const end = [half[0] - Math.sin(far) * 9 * turn, half[1] + Math.cos(far) * 9] as const;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(-6 * turn, -53);
    ctx.quadraticCurveTo(...half, ...end);
    ctx.stroke();
  }

  // The nearer arm holds the side of the launcher that is closest to him.
  const steep = Math.min(1, Math.max(0, (lift - 0.6) / 0.4)) * (1 - shoulder);
  const trigger = on(mix(8, 28, shoulder), 4 - 8 * steep);
  const bent: [number, number] = [mix(8, 11, shoulder) * turn, mix(-35, -39, shoulder)];
  limb(ctx, outfit.shirt, 5.5, [2 * turn, -46], bent, trigger);
  if (pose.flash > 0.35) {
    ctx.globalAlpha = pose.flash;
    ctx.fillStyle = '#ffd98a';
    circle(ctx, ...on(BARREL + 5, 0), 11 * pose.flash);
    ctx.fillStyle = '#ffffff';
    circle(ctx, ...on(BARREL + 3, 0), 5.5 * pose.flash);
    ctx.globalAlpha = 1;
  }

  // The hat isn't always on his head, so it doesn't lean with him by itself.
  ctx.restore();
  ctx.save();
  ctx.translate(hat.x, hat.y);
  ctx.rotate(hat.angle);
  drawHat(ctx, outfit, turn);
  ctx.restore();
  lean();

  ctx.fillStyle = SKIN;
  circle(ctx, ...trigger, 3.4);
  circle(ctx, ...hand, 3.3);
  ctx.restore();
}

const HEAD = { y: -65, r: 10.5 };

/** His face is turned the way he goes, but towards us while he waves. */
function drawFace(ctx: CanvasRenderingContext2D, pose: Pose): void {
  const turned = pose.turn * (1 - pose.wave);
  ctx.fillStyle = SKIN;
  circle(ctx, 0, HEAD.y, HEAD.r);
  // What is under his hat.
  ctx.fillStyle = HAIR;
  ctx.beginPath();
  ctx.arc(0, HEAD.y, HEAD.r + 0.2, Math.PI * 1.2, Math.PI * 1.8);
  ctx.fill();
  for (const side of [-1, 1]) drawEye(ctx, pose, side, turned);
  drawMouth(ctx, pose, 2.6 * turned);
}

/** An eye with its eyebrow. `side` is -1 for the one on the left. */
function drawEye(ctx: CanvasRenderingContext2D, pose: Pose, side: number, turned: number): void {
  // The one further away from us looks narrower.
  const wide = 2.5 * (1 - 0.22 * Math.max(0, side * turned));
  const x = side * 3.9 + 2.6 * turned;
  const y = HEAD.y + 1.8;
  // He winks with the eye that is nearest to us.
  const near = Math.min(1, Math.max(0, 0.5 - side * turned));
  const open = Math.max(0, pose.eyes * (1 - pose.blink) * (1 - pose.wink * near));
  const high = 2.7 * open;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  if (high > 0.5) {
    ctx.beginPath();
    ctx.ellipse(x, y, wide, high, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = INK;
    circle(ctx, x + pose.look * 1.1, y - pose.gaze * 1.2, 1.5);
    ctx.restore();
  }
  // The upper lid. When it is shut, it hangs down a little.
  const lid = high > 0.5 ? -high : 0.9;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - wide, y);
  ctx.bezierCurveTo(x - wide * 0.7, y + lid * 1.3, x + wide * 0.7, y + lid * 1.3, x + wide, y);
  ctx.stroke();
  const lift = pose.brows * 1.7 + pose.quirk * side * 1.2 + Math.max(0, open - 1) * 1.5;
  const brow = y - 4.6 - lift;
  const slant = pose.frown * 1.1;
  ctx.strokeStyle = HAIR;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(x - side * 2.1, brow + slant);
  ctx.quadraticCurveTo(x, brow - 0.9, x + side * 2.3, brow - slant * 0.6 + 0.3);
  ctx.stroke();
  ctx.restore();
}

function drawMouth(ctx: CanvasRenderingContext2D, pose: Pose, x: number): void {
  const { open, wide, smile } = pose;
  const half = 3.8 * wide;
  const corners = HEAD.y + 5.7 - smile * 0.9;
  ctx.beginPath();
  ctx.moveTo(x - half, corners);
  // The upper lip, and back along the lower one.
  ctx.quadraticCurveTo(x, corners + smile * 3 - open * 2, x + half, corners);
  ctx.quadraticCurveTo(x, corners + smile * 3.5 + open * 6.5, x - half, corners);
  ctx.closePath();
  ctx.fillStyle = '#7d2a33';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** The launcher from its back end to its front. `open` is how much of the opening we look into. */
function drawLauncher(
  ctx: CanvasRenderingContext2D,
  outfit: Outfit,
  back: [number, number],
  front: [number, number],
  open: number,
): void {
  const [dx, dy] = [front[0] - back[0], front[1] - back[1]];
  const length = Math.hypot(dx, dy);
  ctx.save();
  ctx.translate(...back);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.lineCap = 'butt';
  const tube = (color: string, from: number, to: number, size: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.moveTo((from / BARREL) * length, 0);
    ctx.lineTo((to / BARREL) * length, 0);
    ctx.stroke();
  };
  const end = (color: string, at: number, radius: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(at, 0, radius * open, radius, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  end(outfit.rim, 0, BARREL_WIDTH / 2);
  tube(outfit.tube, 1, BARREL - 2, 10);
  for (const stripe of [6, 16, 26, 36]) tube(outfit.stripes, stripe, stripe + 5, 10);
  tube(outfit.rim, BARREL - 4, BARREL, BARREL_WIDTH);
  tube(outfit.rim, 0, 2.5, BARREL_WIDTH);
  end(outfit.rim, length, BARREL_WIDTH / 2);
  end(INK, length, 4.4);
  ctx.restore();
}

/** Around the middle of its brim. */
function drawHat(ctx: CanvasRenderingContext2D, outfit: Outfit, turn: number): void {
  if (outfit.hat === 'party') {
    ctx.fillStyle = outfit.tube;
    ctx.beginPath();
    ctx.moveTo(-7.5, 0);
    ctx.lineTo(-1.5 * turn, -17);
    ctx.lineTo(7.5, 0);
    ctx.fill();
    limb(ctx, outfit.stripes, 1.8, [-4.2 - 0.5 * turn, -6], [4.2 - 0.5 * turn, -6]);
    ctx.fillStyle = outfit.stripes;
    circle(ctx, -1.5 * turn, -17.5, 2.6);
    return;
  }
  ctx.fillStyle = outfit.stripes;
  ctx.fillRect(-8, -16, 16, 16);
  ctx.fillStyle = outfit.tube;
  for (const stripe of [-8, -1.6, 4.8]) ctx.fillRect(stripe, -16, 3.2, 16);
  ctx.fillStyle = outfit.rim;
  ctx.fillRect(-8, -5, 16, 4.5);
  limb(ctx, outfit.rim, 2.8, [-11.5, 0], [11.5, 0]);
}
