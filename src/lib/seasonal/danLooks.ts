/**
 * What Dan looks like (see dan.ts for what he does).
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
  /** 1 when it hangs on his back by its strap, which leaves his hands free. */
  sling: number;
  /** 1 when he has put it down, and where that is from where he stands. */
  apart: number;
  standX: number;
  standY: number;
  /** How far the last shot has pushed him back, and how bright its flash still is. */
  recoil: number;
  flash: number;
  /** His arm up to wave, or out to his hat. */
  wave: number;
  reach: number;
  /** His knees bent, and his legs pulled up. */
  crouch: number;
  tuck: number;
  /** Sitting on the edge of something, and his legs apart. */
  sit: number;
  spread: number;
  /** How far he is off the ground, and turned head over heels, in radians. */
  hop: number;
  flip: number;
  /** How hard the launcher on his back pushes him up. */
  jet: number;
  /** Leaning forward (or back, below 0), in radians, and his arm waving about to keep his balance. */
  lean: number;
  flail: number;
  /** His arms folded, and one leg crossed over the other. */
  fold: number;
  /** All of him leaning over, in radians: to the right from his feet, or swinging from his hands. */
  tilt: number;
  /** Lying down: from 0 on his feet to 1 flat on his back, with his head on the right (or -1, left). */
  lie: number;
  /** How much each hand holds on to something, and where that is from where he stands. */
  gripA: number;
  gripB: number;
  holdAX: number;
  holdAY: number;
  holdBX: number;
  holdBY: number;
  /** His feet against what he climbs, and how far up he has got. */
  perch: number;
  climbed: number;
  /** The angles of the two halves of his scarf: 0 hangs down, and more is out behind him. */
  scarf: number;
  scarfTip: number;
  /** How far the strap of the launcher swings to the side, and down. */
  strapX: number;
  strapY: number;
  /** How far the launcher on his back swings out, in radians, and bounces down. */
  swing: number;
  bounce: number;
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
  hat: 'top' | 'santa';
  /** For winter. */
  scarf: string | null;
  strap: string;
}

/** What Dan is here for: to fire, or just to play in the snow. */
export type Visit = Occasion | 'december';

const WINTER: Outfit = {
  shirt: '#7a4bd0',
  pants: '#2b3550',
  tube: '#e9a93a',
  stripes: '#fff1cf',
  rim: '#8a5d10',
  hat: 'santa',
  scarf: '#2fae85',
  strap: '#d8a566',
};

export const OUTFITS: Record<Visit, Outfit> = {
  'new-year': WINTER,
  december: WINTER,
  'fourth-of-july': {
    shirt: '#3f74e6',
    pants: '#22336b',
    tube: '#d9323f',
    stripes: '#ffffff',
    rim: '#27408b',
    hat: 'top',
    scarf: null,
    strap: '#c98d4e',
  },
};

export const SKIN = '#e5b083';
const SKIN_SHADE = '#b47d55';
const HAIR = '#5b3a22';
const INK = '#23272e';
/** Where he holds the back end of the launcher in his hands: clear of him at any angle. */
const HELD: Point = { x: 21, y: -42 };
const BARREL = 52;
export const BARREL_WIDTH = 12.5;
/** How far from its back end the launcher rests on his shoulder. */
const RESTS_AT = 22;
/** Where its back end is, and its angle, when it hangs on his back. */
const SLUNG = { x: -12.5, y: -21, lift: 1.86 };
/** How far above his feet his hands are when he hangs from them. */
export const HANG = 84;
/** Where the brim of his hat is when he stands up straight. */
export const HAT_Y = -73;

const mix = (from: number, to: number, part: number) => from + (to - from) * part;

/**
 * Where the launcher is if he faces right: `shoulder` is 1 when it is on his
 * shoulder, `sling` is 1 when it is on his back, and `kick` is 1 right after a shot.
 */
export function launcherAt(
  pointed: number,
  kick: number,
  shoulder: number,
  sling = 0,
): { back: Point; front: Point; lift: number } {
  const lift = mix(pointed, SLUNG.lift, sling);
  const [ahead, up] = [Math.cos(lift), Math.sin(lift)];
  // It comes forward as it points up, or his head would be in front of it.
  const rest = { x: 11 * up - 1 - ahead * RESTS_AT, y: -56 + up * RESTS_AT };
  const back = {
    x: mix(mix(HELD.x, rest.x, shoulder), SLUNG.x, sling) - ahead * kick * 4,
    y: mix(mix(HELD.y, rest.y, shoulder), SLUNG.y, sling) + up * kick * 4,
  };
  return { back, front: { x: back.x + ahead * BARREL, y: back.y - up * BARREL }, lift };
}

/** How much lower than standing straight his body is. */
export function dropOf({ crouch, stride, walking, clock, sink, sit, hop }: Pose): number {
  const bob = (1 - Math.cos(stride * 2)) * 0.9 * walking + Math.sin(clock * 2.4) * 0.4;
  return crouch * 7 - bob + sink + sit * SEAT - hop;
}

/** How high his hips are: he leans from there. */
export const HIPS = -28;
/** How much lower he is when he sits, and how far his feet hang down then. */
const SEAT = 23;
const DANGLE = 17;
/** What he turns around in a flip. */
const MIDDLE = -40;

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
  const { stride, walking, tuck, turn, fold, perch, climbed, sit, spread, clock } = pose;
  const phase = front ? stride : stride + Math.PI;
  // In a jump he pulls his legs up, one more than the other.
  const forward = Math.sin(phase) * 11 * walking + tuck * (front ? 5 : -6);
  const apart = (front ? 1 : -1) * (4.5 + 8 * spread) * Math.max(0, 1 - walking) * (1 - 1.9 * fold);
  // Sitting down, he swings his legs.
  const dangle = Math.sin(clock * 2.7 + (front ? 0 : 2)) * sit;
  const step = 0.5 + 0.5 * Math.sin(climbed + (front ? 0 : Math.PI));
  return {
    x: mix(forward * turn + apart, 7 * turn, perch) + dangle * 1.6,
    raised:
      mix(
        Math.max(0, Math.cos(phase)) * 5 * walking + tuck * (front ? 11 : 5),
        3 + 11 * step,
        perch,
      ) +
      pose.hop -
      sit * (DANGLE + dangle * 1.5),
  };
}

export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** The elbow of an arm this long, bent to one side (1 or -1), or straight if it has to reach far. */
function elbowOf(from: readonly number[], to: readonly number[], side: number): [number, number] {
  const [dx, dy] = [to[0]! - from[0]!, to[1]! - from[1]!];
  const long = Math.hypot(dx, dy) || 1;
  const out = Math.sqrt(Math.max(0, (ARM / 2) ** 2 - (long / 2) ** 2)) * side;
  return [from[0]! + dx / 2 - (dy / long) * out, from[1]! + dy / 2 + (dx / long) * out];
}

/**
 * The elbow when he is turned to us. His hands are in front of him then, so his
 * arm also comes towards us, and his elbow hangs down on its `own` side (-1 is the
 * left). `stretched` is how much of its length the arm uses.
 */
function elbowAhead(
  from: readonly number[],
  to: readonly number[],
  own: number,
  stretched: number,
): [number, number] {
  const [dx, dy] = [to[0]! - from[0]!, to[1]! - from[1]!];
  const flat = Math.hypot(dx, dy);
  const long = Math.max(flat, ARM * stretched);
  const near = Math.sqrt(long ** 2 - flat ** 2);
  // Down, a bit to the side and a bit back, but square to his arm.
  const hangs = [0.5 * own, 1, -0.3] as const;
  const along = (dx * hangs[0] + dy * hangs[1] + near * hangs[2]) / long ** 2;
  const [x, y, z] = [hangs[0] - along * dx, hangs[1] - along * dy, hangs[2] - along * near];
  const out = Math.sqrt(Math.max(0, (ARM / 2) ** 2 - (long / 2) ** 2)) / (Math.hypot(x, y, z) || 1);
  return [from[0]! + dx / 2 + x * out, from[1]! + dy / 2 + y * out];
}

/** How many straight bits the strap is drawn with. */
const STRAP_PARTS = 26;
const BUCKLE_AT = 0.5;
const BUCKLE = '#fff2c9';

/** How high the middle of him is when he lies down. */
export const LIES = 8;
/** How flat things on the ground look, seen from where we are. */
export const FLAT = 0.42;

/** How long his arms are. */
const ARM = 31;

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
  hat: Point & { angle: number; flop: number; worn: boolean },
): void {
  const { turn, walking, shoulder, sling, wave, reach, crouch, flail, fold, clock } = pose;
  const drop = dropOf(pose);
  // He lowers the launcher while it passes in front of him.
  const pointed = pose.lift * (0.2 + 0.8 * turn ** 2);
  const { back, lift } = launcherAt(pointed, pose.recoil, shoulder, sling);
  const { apart } = pose;
  const upright = Math.PI / 2;
  // It stands on its back end when he has put it down.
  const onBack = sling * (1 - apart);
  const angle = mix(lift, upright, apart) + pose.swing * onBack;
  const [ahead, high] = [Math.cos(angle) * turn, Math.sin(angle)];
  const end = {
    x: mix(back.x * turn, pose.standX, apart),
    y: mix(back.y, pose.standY - drop, apart) + pose.bounce * onBack,
  };
  /** A spot on the launcher: this far from its back end, and this far below its middle. */
  const on = (along: number, below: number): [number, number] => [
    end.x + ahead * along + high * below * turn,
    end.y - high * along + Math.cos(angle) * below,
  ];
  const launcher = () =>
    drawLauncher(
      ctx,
      outfit,
      on(0, 0),
      on(BARREL, 0),
      Math.sqrt(1 - turn ** 2) * Math.abs(Math.cos(angle)),
    );
  // The strap goes from one end of the launcher around him to the other. It hangs loose
  // when he holds the launcher or has put it down, and is tight around his chest when
  // that is on his back. There, it goes from his hip over his shoulder.
  const [low, top] = [on(9, 3), on(mix(38, 45, sling), 3)];
  const loop = on(18, 15);
  const slack = [
    mix(mix(-13, 1, shoulder) * turn + pose.strapX * 1.6, loop[0], apart),
    mix(mix(-55, -22, shoulder) + pose.strapY * 1.6, loop[1], apart),
  ] as const;
  const toUs = Math.sqrt(1 - turn ** 2);
  const wrapped = sling * (1 - apart);
  const strapAt = (part: number): { x: number; y: number; near: number } => {
    const curve = (axis: 0 | 1) =>
      low[axis] * (1 - part) ** 2 + 2 * slack[axis] * part * (1 - part) + top[axis] * part ** 2;
    // Once around him, from his back to his back.
    const inner = Math.min(1, Math.max(0, (part - 0.12) / 0.76));
    const around = Math.PI * (1 - 2 * inner);
    const [ahead, aside] = [Math.cos(around), Math.sin(around)];
    const girth = 8.2 + 0.5 * Math.abs(pose.strapX * 0.2);
    const ring = {
      x: (turn * ahead + toUs * aside) * girth,
      // It slides up and down on him, the most in front.
      y: -31 - 22 * inner + (pose.strapY + pose.strapX * aside) * 0.32 * (0.5 + 0.5 * ahead),
    };
    const [end, edge] = part < 0.5 ? [low, part / 0.12] : [top, (1 - part) / 0.12];
    const on = Math.min(1, edge);
    return {
      x: mix(curve(0), mix(end[0], ring.x, on), wrapped),
      y: mix(curve(1), mix(end[1], ring.y, on), wrapped),
      near: mix(1, on < 1 ? -1 : toUs * ahead - turn * aside, wrapped),
    };
  };
  /** The part of it in front of him, or behind him. */
  const strap = (inFront: boolean) => {
    ctx.strokeStyle = outfit.strap;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let last = strapAt(0);
    for (let i = 1; i <= STRAP_PARTS; i++) {
      const next = strapAt(i / STRAP_PARTS);
      if (last.near + next.near >= 0 === inFront) {
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(next.x, next.y);
      }
      last = next;
    }
    ctx.stroke();
    const buckle = strapAt(BUCKLE_AT);
    if (buckle.near >= 0 !== inFront) return;
    ctx.fillStyle = BUCKLE;
    circle(ctx, buckle.x, buckle.y, 1.9);
  };
  // On his far shoulder it is behind his head. It changes over while it is clear of him.
  const behind = shoulder > 0.06 || apart > 0.5;

  /** From his hips up, he leans. */
  const lean = () => {
    ctx.save();
    ctx.translate(0, HIPS + drop);
    ctx.rotate(pose.lean * turn);
    ctx.translate(0, -HIPS);
  };

  // He leans over from his feet, but swings from his hands.
  ctx.save();
  const pivot = -HANG * pose.gripA * (1 - pose.perch);
  ctx.translate(0, pivot);
  ctx.rotate(pose.tilt);
  ctx.translate(0, -pivot);
  if (pose.lie !== 0) {
    // Around his feet, which are on top of the snow.
    ctx.translate(0, pose.sink - LIES * Math.abs(pose.lie));
    ctx.rotate((pose.lie * Math.PI) / 2);
    ctx.translate(0, -pose.sink);
  }
  if (pose.flip !== 0) {
    ctx.translate(0, MIDDLE);
    ctx.rotate(pose.flip);
    ctx.translate(0, -MIDDLE);
  }

  const alone = apart > 0.002;
  // Once it stands there it is drawn by itself (see drawLeft).
  if (alone && apart < 1) {
    // By itself, it doesn't lean or swing along with him.
    ctx.save();
    ctx.translate(0, pivot);
    ctx.rotate(-pose.tilt * apart);
    ctx.translate(0, drop - pivot);
    if (behind) launcher();
    strap(true);
    ctx.restore();
  } else if (!alone) {
    lean();
    strap(false);
    // It is a jetpack, too.
    if (pose.jet > 0.02) drawJet(ctx, on(0, 0), -ahead * 0.35, pose.jet, clock);
    if (behind) launcher();
    ctx.restore();
  }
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
      [
        mix(knee, foot.x, pose.sit),
        mix((hips + sole) / 2 - 1.5 + crouch * 0.4, hips + 3, pose.sit),
      ],
      [foot.x, -4 + sole],
    );
    limb(ctx, INK, 5, [foot.x, -2.5 + sole], [foot.x + 4.5 * turn, -2.5 + sole]);
  }

  lean();
  limb(ctx, outfit.shirt, 15, [0, -33], [0, -45]);
  if (!behind) launcher();
  if (!alone) strap(true);
  // His other arm holds the launcher too, until it swings down and up behind him
  // to wave, or goes to his hat.
  const spot = (from: readonly number[], to: readonly number[], part: number): [number, number] => [
    mix(from[0]!, to[0]!, part),
    mix(from[1]!, to[1]!, part),
  ];
  // With the launcher on his back, his arms swing as he walks.
  const free = Math.min(1, Math.max(0, (Math.max(sling, apart) - 0.25) / 0.6));
  const sway = Math.sin(pose.stride) * 13 * walking;
  const facing = 10 * (1 - Math.abs(turn));
  const loose = (side: number): [number, number] => [
    (3 - side * sway) * turn - side * facing,
    -29 - 7 * Math.min(1, walking) * Math.abs(Math.sin(pose.stride)),
  ];
  const held = on(mix(23, 40, shoulder), mix(-4, 4, shoulder));
  const grip = spot(held, loose(1), free);
  const up = [(-17 + Math.sin(clock * 11) * 5 * wave) * turn, -77.5] as const;
  const swing = (from: number, by: number, to: number) =>
    from * (1 - wave) ** 2 + 2 * by * wave * (1 - wave) + to * wave ** 2;
  const brim = [hat.x + 5 * turn, hat.y - drop + 1] as const;
  // Round and round, when he is about to fall over.
  const round = clock * 15;
  const busy: [number, number] = [
    mix(
      mix(swing(grip[0], -14 * turn, up[0]), (Math.cos(round) * 12 - 17) * turn, flail),
      brim[0],
      reach,
    ),
    mix(mix(swing(grip[1], -14, up[1]), Math.sin(round) * 14 - 54, flail), brim[1], reach),
  ];
  // Wherever his body is, his hands stay on what he holds.
  const holds = (x: number, y: number): [number, number] => {
    const [dx, dy] = [x, y - drop - HIPS];
    const back = -pose.lean * turn;
    return [
      dx * Math.cos(back) - dy * Math.sin(back),
      dx * Math.sin(back) + dy * Math.cos(back) + HIPS,
    ];
  };
  const hand = spot(
    spot(busy, [6.5, -43 - drop * 0.2], fold),
    holds(pose.holdAX, pose.holdAY),
    pose.gripA,
  );
  const bend: [number, number] = [
    mix((mix(8, 14, shoulder) - 22 * Math.max(wave, flail)) * turn, hand[0] / 2 - 7 * turn, reach),
    mix(-43 - 12 * wave, (hand[1] - 48) / 2, reach),
  ];
  // From the side, his elbows point behind him.
  const sideways = Math.min(1, Math.max(0, (Math.abs(turn) - 0.35) / 0.4));
  const stretched = mix(0.86, 1, Math.min(1, Math.abs(pose.lie) * 2));
  const elbowOn = (from: readonly number[], to: readonly number[], own: number) =>
    spot(elbowAhead(from, to, own, stretched), elbowOf(from, to, turn < 0 ? -1 : 1), sideways);
  const farArm = [-3 * turn - facing * 0.6, -48] as const;
  const elbow = spot(
    spot(bend, elbowOn(farArm, hand, -1), Math.max(free * (1 - wave), pose.gripA)),
    [-11, -39],
    fold * (1 - pose.gripA),
  );
  limb(ctx, outfit.shirt, 5.5, [...farArm], elbow, hand);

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
  const wild: [number, number] = [(15 - Math.cos(round) * 12) * turn, -55 - Math.sin(round) * 14];
  const near = spot(on(mix(8, 28, shoulder), 4 - 8 * steep), spot(loose(-1), wild, flail), free);
  const trigger = spot(spot(near, [-6.5, -40], fold), holds(pose.holdBX, pose.holdBY), pose.gripB);
  const nearArm = [2 * turn + facing * 0.6, -47] as const;
  const bent = spot(
    spot(
      [mix(8, 11, shoulder) * turn, mix(-35, -39, shoulder)],
      elbowOn(nearArm, trigger, 1),
      Math.max(free, pose.gripB),
    ),
    [11, -38],
    fold * (1 - pose.gripB),
  );
  limb(ctx, outfit.shirt, 5.5, [...nearArm], bent, trigger);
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
  if (!hat.worn) ctx.restore();
  ctx.save();
  ctx.translate(hat.x, hat.y);
  ctx.rotate(hat.angle);
  drawHat(ctx, outfit, hat.flop);
  ctx.restore();
  if (!hat.worn) {
    ctx.save();
    ctx.translate(0, pivot);
    ctx.rotate(pose.tilt);
    ctx.translate(0, -pivot);
  }
  lean();

  ctx.fillStyle = SKIN;
  circle(ctx, ...trigger, 3.4);
  circle(ctx, ...hand, 3.3);
  ctx.restore();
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
  const wide = 2.7 * (1 - 0.22 * Math.max(0, side * turned));
  const x = side * 3.9 + 2.6 * turned;
  const y = HEAD.y + 1.8;
  // He winks with the eye that is nearest to us.
  const near = Math.min(1, Math.max(0, 0.5 - side * turned));
  const open = Math.max(0, pose.eyes * (1 - pose.blink) * (1 - pose.wink * near));
  const high = 2.9 * open;

  ctx.save();
  ctx.lineCap = 'round';
  if (high > 0.5) {
    // A soft edge in the shade of his skin: a dark one would run into his pupils.
    ctx.beginPath();
    ctx.ellipse(x, y, wide + 0.45, high + 0.45, 0, 0, Math.PI * 2);
    ctx.fillStyle = SKIN_SHADE;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y, wide, high, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.save();
    ctx.clip();
    // There is always some white around the pupil, wherever he looks.
    const pupil = Math.min(1.45, Math.max(0.85, high * 0.62));
    const far = Math.max(1, Math.hypot(pose.look, pose.gaze));
    ctx.fillStyle = INK;
    circle(
      ctx,
      x + (pose.look / far) * Math.max(0, wide - pupil - 0.55),
      y - (pose.gaze / far) * Math.max(0, high - pupil - 0.5),
      pupil,
    );
    ctx.restore();
  }
  // Shut, all that is left is a line that hangs down a little.
  const shut = Math.min(1, Math.max(0, (1.1 - high) / 0.6));
  if (shut > 0) {
    ctx.globalAlpha = shut;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x - wide * 0.9, y);
    ctx.quadraticCurveTo(x, y + 1.9, x + wide * 0.9, y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const lift = pose.brows * 1.7 + pose.quirk * side * 1.2 + Math.max(0, open - 1) * 1.5;
  const brow = y - 4.9 - lift;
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

/**
 * The launcher when he has left it somewhere: around the middle of its lower
 * end, just as he puts it down. `turn` is the side its strap hangs on, and
 * `power` is above 0 when it flies.
 */
export function drawLeft(
  ctx: CanvasRenderingContext2D,
  outfit: Outfit,
  { turn, power, lean, clock }: { turn: number; power: number; lean: number; clock: number },
): void {
  ctx.save();
  ctx.rotate(lean);
  if (power > 0.02) drawJet(ctx, [0, 0], -lean, power, clock);
  drawLauncher(ctx, outfit, [0, 0], [0, -BARREL], 0);
  const [low, loop, top] = [
    [3 * turn, -9],
    [15 * turn, -18],
    [3 * turn, -38],
  ] as const;
  ctx.strokeStyle = outfit.strap;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(...low);
  ctx.quadraticCurveTo(...loop, ...top);
  ctx.stroke();
  ctx.fillStyle = BUCKLE;
  circle(ctx, (low[0] + 2 * loop[0] + top[0]) / 4, (low[1] + 2 * loop[1] + top[1]) / 4, 1.9);
  ctx.restore();
}

/** The flames out of the lower end of the launcher. `aside` is how much they go to the side. */
function drawJet(
  ctx: CanvasRenderingContext2D,
  [x, y]: [number, number],
  aside: number,
  power: number,
  clock: number,
): void {
  const flicker = 1 + 0.13 * Math.sin(clock * 53) + 0.09 * Math.sin(clock * 37);
  for (const [color, wide, long] of [
    ['#ef6a2c', 5.6, 25],
    ['#ffc043', 3.9, 17],
    ['#fff6d6', 2, 9],
  ] as const) {
    const reach = long * power * flicker;
    const half = wide * Math.min(1, power * 1.6);
    const tip = [x + aside * reach, y + reach] as const;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - half, y);
    ctx.bezierCurveTo(
      x - half * 1.15,
      y + reach * 0.45,
      x + aside * reach,
      y + reach * 0.7,
      ...tip,
    );
    ctx.bezierCurveTo(
      x + aside * reach,
      y + reach * 0.7,
      x + half * 1.15,
      y + reach * 0.45,
      x + half,
      y,
    );
    ctx.fill();
  }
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

const SANTA_RED = '#d5303c';
const SANTA_SHADE = '#a92230';
const FUR = '#ffffff';
const FUR_SHADE = '#c9d3df';
const HAT_PARTS = 16;

/**
 * Around the middle of its brim. The tip of a Santa hat hangs over to one side:
 * all the way to the left at -1, straight up at 0, and all the way to the right at 1.
 */
export function drawHat(
  ctx: CanvasRenderingContext2D,
  outfit: Pick<Outfit, 'hat' | 'tube' | 'stripes' | 'rim'>,
  flop: number,
): void {
  if (outfit.hat === 'santa') return drawSantaHat(ctx, flop);
  ctx.fillStyle = outfit.stripes;
  ctx.fillRect(-8, -16, 16, 16);
  ctx.fillStyle = outfit.tube;
  for (const stripe of [-8, -1.6, 4.8]) ctx.fillRect(stripe, -16, 3.2, 16);
  ctx.fillStyle = outfit.rim;
  ctx.fillRect(-8, -5, 16, 4.5);
  limb(ctx, outfit.rim, 2.8, [-11.5, 0], [11.5, 0]);
}

function drawSantaHat(ctx: CanvasRenderingContext2D, flop: number): void {
  const angle = flop * 1.95;
  const tip = { x: Math.sin(angle) * 14.5, y: -11 - Math.cos(angle) * 12 };
  const bend = { x: flop * 1.5, y: -26 };
  const along = (axis: 'x' | 'y', part: number) =>
    2 * bend[axis] * part * (1 - part) + tip[axis] * part ** 2;
  ctx.save();
  // Nothing of it comes out below the brim.
  ctx.beginPath();
  ctx.rect(-30, -50, 60, 50);
  ctx.clip();
  for (let i = 0; i < HAT_PARTS; i++) {
    const [from, to] = [i / HAT_PARTS, (i + 1) / HAT_PARTS];
    const wide = 2 * (1.5 + 6.6 * (1 - from) ** 0.9);
    limb(
      ctx,
      SANTA_RED,
      wide,
      [along('x', from), along('y', from)],
      [along('x', to), along('y', to)],
    );
  }
  // The fold under the part that hangs over.
  const side = Math.sign(flop);
  ctx.globalAlpha *= Math.min(1, Math.abs(flop) * 1.4);
  ctx.strokeStyle = SANTA_SHADE;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(side * 1.5, -5);
  ctx.quadraticCurveTo(side * 2.2, -9.5, flop * 6.5, -11.5);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = FUR_SHADE;
  circle(ctx, tip.x, tip.y + 0.5, 3.7);
  ctx.fillStyle = FUR;
  circle(ctx, tip.x, tip.y, 3.2);
  limb(ctx, FUR_SHADE, 6, [-8.3, 0.3], [8.3, 0.3]);
  limb(ctx, FUR, 4.8, [-8.3, -0.2], [8.3, -0.2]);
}
