/**
 * What Dan looks like (see dan.ts for what he does).
 * He is drawn around the spot where he stands, so what is above it has a negative y.
 */

import type { Occasion, Point } from './fireworks.ts';
import type { BowPose } from './danBow.ts';
import { drawBow, drawHeldArrow, drawQuiver, pullOf, quiverEnds, stowing } from './danBow.ts';
import type { Step } from './danSteps.ts';
import { armOf, bobOf, stepOf } from './danSteps.ts';
import { fillHeart } from './hearts.ts';

/** How he looks right now. All of it changes gradually, so that he never snaps from one to another. */
export interface Pose {
  /** Which way he is turned: 1 is right, -1 left, and 0 straight towards us. */
  turn: number;
  /** Where he is in his stride, and how much of one it is: 0 when he stands still. */
  stride: number;
  walking: number;
  /** How far each of his feet still is from where it belongs, and how far off the ground for that. */
  frontSlip: number;
  frontLift: number;
  backSlip: number;
  backLift: number;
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
  /** His hips to the right of his feet, and his upper body leaning that way, in radians. */
  hips: number;
  bend: number;
  /** His arms swung back (-1) or thrown up (1), for a jump. */
  fling: number;
  /** His arms folded, and one leg crossed over the other. */
  fold: number;
  /** All of him leaning over, in radians: to the right from his feet, or swinging from his hands. */
  tilt: number;
  /** How much each hand holds on to something, and where that is from where he stands. */
  gripA: number;
  gripB: number;
  holdAX: number;
  holdAY: number;
  holdBX: number;
  holdBY: number;
  /** One finger out, to point with. */
  finger: number;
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
  /** His bow, on the day that he has one. His launcher isn't on him then. */
  bow: BowPose | null;
}

export interface Outfit {
  shirt: string;
  pants: string;
  shoes: string;
  /** Along the edges of his arms and legs, or they couldn't be told from what is behind them. */
  shade: { shirt: string; pants: string; shoes: string };
  tube: string;
  stripes: string;
  rim: string;
  hat: 'top' | 'santa' | 'knit' | 'cap' | 'hearts';
  /** For winter: its colour, and that of its ends. */
  scarf: { wool: string; shade: string } | null;
  strap: string;
}

/**
 * What Dan is here for: to fire, to put a hat on the logo and play in the snow,
 * just to play in it, or on any other day of the year.
 */
export type Visit = Occasion | 'december' | 'winter' | 'everyday';

const WINTER: Outfit = {
  shirt: '#7a4bd0',
  pants: '#2b3550',
  shoes: '#7a5236',
  shade: { shirt: '#5a33a4', pants: '#1c2439', shoes: '#50341f' },
  tube: '#e9a93a',
  stripes: '#fff1cf',
  rim: '#8a5d10',
  hat: 'santa',
  scarf: { wool: '#2fae85', shade: '#1f8463' },
  strap: '#d8a566',
};

export const OUTFITS: Record<Visit, Outfit> = {
  'new-year': WINTER,
  december: WINTER,
  winter: { ...WINTER, hat: 'knit' },
  everyday: {
    shirt: '#3b7df0',
    pants: '#3a4662',
    shoes: '#e8edf4',
    shade: { shirt: '#2a5dbb', pants: '#273049', shoes: '#9aa7b8' },
    tube: '#ef7f3b',
    stripes: '#fff1df',
    rim: '#8f431b',
    hat: 'cap',
    scarf: null,
    strap: '#c98d4e',
  },
  'fourth-of-july': {
    shirt: '#3f74e6',
    pants: '#22336b',
    shoes: '#b02c37',
    shade: { shirt: '#2b55b4', pants: '#152250', shoes: '#7c1d26' },
    tube: '#d9323f',
    stripes: '#ffffff',
    rim: '#27408b',
    hat: 'top',
    scarf: null,
    strap: '#c98d4e',
  },
  valentines: {
    shirt: '#e0416a',
    pants: '#45375c',
    shoes: '#f6eef2',
    shade: { shirt: '#a82a4c', pants: '#2e2440', shoes: '#b5a3b1' },
    tube: '#f0668a',
    stripes: '#fff1f4',
    rim: '#8c2243',
    hat: 'hearts',
    scarf: null,
    strap: '#b26b3d',
  },
};

export const SKIN = '#e5b083';
export const SKIN_SHADE = '#b47d55';
export const HAIR = '#5b3a22';
export const INK = '#23272e';
/**
 * Where he holds the back end of the launcher in his hands: as close as his arms
 * need, but clear of him at any angle. Pointing up, it is further out.
 */
const HELD = { x: 14, out: 5.2, y: -42 };
export const BARREL = 52;
export const BARREL_WIDTH = 12.5;
/** How far from its back end the launcher rests on his shoulder. */
const RESTS_AT = 22;
/** Where its back end is, and its angle, when it hangs on his back. */
const SLUNG = { x: -12.5, y: -21, lift: 1.86 };
/** How far above his feet his hands are when he hangs from them. */
export const HANG = 78;
/** Where the brim of his hat is when he stands up straight. */
export const HAT_Y = -74.5;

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
  const held = HELD.x + HELD.out * up ** 2;
  const back = {
    x: mix(mix(held, rest.x, shoulder), SLUNG.x, sling) - ahead * kick * shoulder * 4,
    y: mix(mix(HELD.y, rest.y, shoulder), SLUNG.y, sling) + up * kick * shoulder * 4,
  };
  return { back, front: { x: back.x + ahead * BARREL, y: back.y - up * BARREL }, lift };
}

/** How much lower than standing straight his body is. */
export function dropOf({ crouch, stride, walking, clock, sink, sit, hop }: Pose): number {
  const bob = bobOf(stride, walking) + Math.sin(clock * 2.4) * 0.4;
  return crouch * 7 - bob + sink + sit * SEAT - hop;
}

/** How far a bow in that hand may point up without its lower end touching the ground. */
function clearOfGround([x, y]: Spot, { lean, turn }: Pose, drop: number): number {
  const [reach, off] = [19.5, 0.185];
  const angle = lean * turn;
  const high = -(HIPS + drop + x * Math.sin(angle) + (y - HIPS) * Math.cos(angle));
  return off - Math.acos(Math.min(1, Math.max(-0.2, (high - 1.5) / reach))) + lean;
}

/** How high his hips are: he leans from there. His ankles are this high, and his legs this long. */
export const HIPS = -28;
const ANKLE = -5.5;
const LEG = 23.6;
/** The last bit of it that he stretches, and closer than this his foot is at his hip. */
const SOFT = 1.8;
const NEAR = 11;
/** How much lower he is when he sits, and how far his feet hang down then. */
const SEAT = 23;
const DANGLE = 17;
/** What he turns around in a flip. */
const MIDDLE = -40;

/** The angle of his upper body, as it is seen. */
export const leaning = ({ lean, turn, bend }: Pose): number => lean * turn + bend;

/** Where his hat belongs, from where he stands. */
export function headTop(pose: Pose): Point & { angle: number } {
  const angle = leaning(pose);
  const above = HIPS - HAT_Y;
  return {
    x: pose.hips + Math.sin(angle) * above,
    y: HIPS + dropOf(pose) - Math.cos(angle) * above,
    angle,
  };
}

/** Where a foot is by itself, to the side of him, and whether he stands on it. */
export function stanceOf(pose: Pose, front: boolean): Step & { x: number } {
  const { stride, walking, tuck, turn, fold, spread } = pose;
  const step = stepOf(front ? stride : stride + Math.PI, walking);
  // In a jump he pulls his legs up, one more than the other.
  const forward = step.forward + tuck * (front ? 5 : -6);
  const apart = (front ? 1 : -1) * (4.5 + 8 * spread) * Math.max(0, 1 - walking) * (1 - 1.9 * fold);
  return { ...step, x: forward * turn + apart };
}

/** Where a foot is, how far it is off the ground, and its angle: above 0 its toes are up. */
export function footOf(pose: Pose, front: boolean): { x: number; raised: number; pitch: number } {
  const { tuck, turn, perch, climbed, sit, clock } = pose;
  const step = stanceOf(pose, front);
  // Sitting down, he swings his legs.
  const dangle = Math.sin(clock * 2.7 + (front ? 0 : 2)) * sit;
  const climbs = 0.5 + 0.5 * Math.sin(climbed + (front ? 0 : Math.PI));
  const [slip, lift] = front ? [pose.frontSlip, pose.frontLift] : [pose.backSlip, pose.backLift];
  return {
    x: mix(step.x + slip, 7 * turn, perch) + dangle * 1.6,
    raised:
      mix(step.raised + lift + tuck * (front ? 11 : 5), 3 + 11 * climbs, perch) +
      pose.hop -
      sit * (DANGLE + dangle * 1.5),
    // His toes point down when he pushes off, and hang when he pulls his legs up.
    pitch: mix(
      step.pitch - (tuck < 0 ? -1.7 * tuck : tuck * (front ? 0.25 : 0.6)),
      0,
      Math.max(perch, sit),
    ),
  };
}

export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

type Spot = readonly [x: number, y: number];

/**
 * The elbow from the side: `side` is 1 when he faces right. It is always on the
 * same side of his arm, which is straight if it has to reach far.
 */
function elbowOf(from: Spot, to: Spot, side: number): [number, number] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const flat = Math.hypot(dx, dy);
  const out = Math.sqrt(Math.max(0, (ARM / 2) ** 2 - (flat / 2) ** 2));
  // A hand at his shoulder is on no side of it. His elbow is down behind him then, or it
  // would whip around when the hand passes by.
  const long = Math.max(flat, CLOSE);
  const loose = 1 - flat / long;
  return [
    from[0] + dx / 2 - (dy / long + 0.8 * loose) * out * side,
    from[1] + dy / 2 + ((dx / long) * side + 0.6 * loose) * out,
  ];
}

/**
 * The elbow of an arm that isn't flat in front of us: his hand is also towards us,
 * unless it is far away. It points to where `pole` does, but square to his arm.
 */
function elbowTo(from: Spot, to: Spot, pole: readonly [number, number, number]): [number, number] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const flat = Math.hypot(dx, dy);
  const long = Math.max(flat, ARM * STRETCHED);
  const near = Math.sqrt(long ** 2 - flat ** 2);
  const along = (dx * pole[0] + dy * pole[1] + near * pole[2]) / long ** 2;
  const [x, y, z] = [pole[0] - along * dx, pole[1] - along * dy, pole[2] - along * near];
  const out = Math.sqrt(Math.max(0, (ARM / 2) ** 2 - (long / 2) ** 2)) / (Math.hypot(x, y, z) || 1);
  return [from[0] + dx / 2 + x * out, from[1] + dy / 2 + y * out];
}

/**
 * His knee, which is always ahead of his leg: his thigh and his shin stay as long as they are.
 * Turned to us it comes towards us, and a bit to its own side.
 */
function kneeOf(
  { turn, sit, perch, hips: from }: Pose,
  hips: number,
  ankle: Spot,
  below: number,
  side: number,
): [number, number] {
  const [dx, dy] = [ankle[0] - from, ankle[1] - hips];
  const long = Math.hypot(dx, dy);
  // It is never quite straight, or it would jerk when it starts to bend.
  const spare = long - LEG + SOFT;
  const straight = spare > 0 ? LEG - SOFT * Math.exp(-spare / SOFT) : long;
  // Close to a wall that he climbs, his knees are out to the side.
  const out = (Math.sqrt(LEG ** 2 - straight ** 2) / 2) * (1 - 0.7 * perch);
  // With his foot at his hip it would be on any side of them. It is in front of him then.
  const far = Math.max(long, NEAR);
  const loose = 1 - long / far;
  const aside = 0.3 * side * out * (1 - Math.abs(turn));
  return [
    mix(from + dx / 2 + (dy / far + loose) * out * turn + aside, below, sit),
    mix(hips + dy / 2 - ((dx / far) * turn + 0.2 * loose) * out, hips + 3, sit),
  ];
}

/** He puts his shoulder into it when he has to reach further than his arm is long. */
function shoulderOf(at: Spot, hand: Spot): [number, number] {
  const [dx, dy] = [hand[0] - at[0], hand[1] - at[1]];
  const long = Math.hypot(dx, dy) || 1;
  const more = Math.min(SHRUG, Math.max(0, long - ARM * 0.96)) / long;
  return [at[0] + dx * more, at[1] + dy * more];
}

/** Where the ends of his foot are, from his ankle. */
const HEEL = -1;
const TOES = 4.6;

/** How many straight bits the strap is drawn with. */
const STRAP_PARTS = 26;
const BUCKLE_AT = 0.5;
const BUCKLE = '#fff2c9';

/** How long his arms are, and how much further he gets with his shoulders. */
export const ARM = 31;
export const SHRUG = 4.5;
/** Closer than this to his shoulder, it doesn't matter where exactly his hand is. */
const CLOSE = 13;
/** How much of that he uses when his hands are close to him: the rest is his bent elbow. */
const STRETCHED = 0.86;

/** A limb or anything else that is a thick line. */
function limb(ctx: CanvasRenderingContext2D, color: string, size: number, ...points: Spot[]): void {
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
  const { turn, walking, shoulder, sling, wave, reach, flail, fold, clock, bow } = pose;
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
  const [low, top] = bow ? quiverEnds(turn) : [on(9, 3), on(mix(38, 45, sling), 3)];
  const loop = on(18, 15);
  const slack = [
    mix(mix(-13, 1, shoulder) * turn + pose.strapX * 1.6, loop[0], apart),
    mix(mix(-55, -22, shoulder) + pose.strapY * 1.6, loop[1], apart),
  ] as const;
  const toUs = Math.sqrt(1 - turn ** 2);
  const wrapped = bow ? 1 : sling * (1 - apart);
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

  // His other arm holds the launcher too, until it swings down and up behind him
  // to wave, or goes to his hat.
  const spot = (from: readonly number[], to: readonly number[], part: number): [number, number] => [
    mix(from[0]!, to[0]!, part),
    mix(from[1]!, to[1]!, part),
  ];
  // With the launcher on his back, his arms swing as he walks.
  const free = Math.min(1, Math.max(0, (Math.max(sling, apart) - 0.25) / 0.6));
  const walks = Math.min(1, walking);
  const toFront = 1 - Math.abs(turn);
  const facing = 10 * toFront;
  const loose = (side: number): [number, number] => {
    const arm = armOf(side === 1 ? pose.stride : pose.stride + Math.PI, walking);
    const hangs: Spot = [
      (2.5 + side * 3.5 * (1 - 0.8 * walks) + arm.ahead) * turn - side * facing,
      -48 + mix(24.5, arm.down, walks),
    ];
    const much = Math.min(1, Math.abs(pose.fling));
    const way = pose.fling * (pose.fling < 0 ? 1 : 2.2 + 0.25 * side);
    const flung: Spot = [
      (2 * side + 24 * Math.sin(way)) * turn - side * (facing + 9 * much * toFront),
      -48 + 24 * Math.cos(way),
    ];
    return spot(hangs, flung, much);
  };
  // Pointing up, he can hold it further from its end.
  const held = on(mix(13 + 11 * Math.sin(lift) ** 2, 40, shoulder), mix(-4, 4, shoulder));
  const grip = spot(held, loose(1), free);
  const up = [(-17 + Math.sin(clock * 11) * 5 * wave) * turn, -77.5] as const;
  const swing = (from: number, by: number, to: number) =>
    from * (1 - wave) ** 2 + 2 * by * wave * (1 - wave) + to * wave ** 2;
  // Wherever his body is, his hands stay on what he holds.
  const holds = (x: number, y: number): [number, number] => {
    const [dx, dy] = [x - pose.hips, y - drop - HIPS];
    const back = -leaning(pose);
    return [
      dx * Math.cos(back) - dy * Math.sin(back),
      dx * Math.sin(back) + dy * Math.cos(back) + HIPS,
    ];
  };
  const brim = holds(hat.x + 5 * turn, hat.y + 1);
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
  const hand = spot(
    spot(busy, [6.5, -43 - drop * 0.2], fold),
    holds(pose.holdAX, pose.holdAY),
    pose.gripA,
  );
  // The nearer arm holds the side of the launcher that is closest to him.
  const steep = Math.min(1, Math.max(0, (lift - 0.6) / 0.4)) * (1 - shoulder);
  const wild: [number, number] = [(15 - Math.cos(round) * 12) * turn, -55 - Math.sin(round) * 14];
  const near = spot(on(mix(3, 28, shoulder), 4 - 8 * steep), spot(loose(-1), wild, flail), free);
  const own = spot(spot(near, [-6.5, -40], fold), holds(pose.holdBX, pose.holdBY), pose.gripB);
  // The bow points where the string is pulled from. Hanging down, it stays clear of the ground.
  const tilt = !bow
    ? 0
    : bow.strung
      ? Math.atan2(hand[1] - own[1], (own[0] - hand[0]) * (turn < 0 ? -1 : 1))
      : Math.min(bow.tilt, clearOfGround(own, pose, drop));
  const pull = bow?.strung
    ? pullOf(Math.hypot(own[0] - hand[0], own[1] - hand[1]))
    : (bow?.pull ?? 0);
  const stowed = bow && stowing(own, { stow: bow.stow, tilt }, turn);
  const trigger = stowed ? ([...stowed.hand] as [number, number]) : own;
  const drawIt = () =>
    drawBow(ctx, stowed!.bow, { pull, twang: bow!.twang }, clock, bow!.strung ? hand : null);
  const arrow = () => {
    if (bow!.arrow > 0.02) {
      drawHeldArrow(ctx, hand, bow!.strung ? tilt : bow!.arrowTilt, turn, bow!.arrow);
    }
  };

  /** From his hips up, he leans. */
  const lean = () => {
    ctx.save();
    ctx.translate(pose.hips, HIPS + drop);
    ctx.rotate(leaning(pose));
    ctx.translate(0, -HIPS);
  };

  // He leans over from his feet, but swings from his hands.
  ctx.save();
  const pivot = -HANG * pose.gripA * (1 - pose.perch);
  ctx.translate(0, pivot);
  ctx.rotate(pose.tilt);
  ctx.translate(0, -pivot);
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
  if (bow) {
    lean();
    strap(false);
    drawQuiver(ctx, turn, bow.next, () => bow.inside && arrow());
    if (stowed!.hung) drawIt();
    ctx.restore();
  }
  for (const front of [false, true]) {
    const foot = footOf(pose, front);
    const sole = (front ? pose.frontFoot : pose.backFoot) - foot.raised;
    const hips = HIPS + drop;
    // The end of it that is on the ground stays there while the rest of it comes up.
    const [cos, sin] = [Math.cos(foot.pitch), Math.sin(foot.pitch)];
    const end = foot.pitch > 0 ? HEEL : TOES;
    const part = (at: number, up: number): [number, number] => [
      foot.x + (end + (at - end) * cos - up * sin) * turn,
      sole - 2.9 - (at - end) * sin - up * cos,
    ];
    const [heel, toes, ankle] = [part(HEEL, 0), part(TOES, 0), part(0, -ANKLE - 2.9)];
    const knee = kneeOf(pose, hips, ankle, foot.x, front ? 1 : -1);
    const thigh: Spot = [(pose.hips + knee[0]) / 2, (hips + knee[1]) / 2];
    if (front) limb(ctx, outfit.shade.pants, 7.8, thigh, knee, ankle);
    limb(ctx, outfit.pants, 6.5, [pose.hips, hips], knee, ankle);
    if (front) limb(ctx, outfit.shade.shoes, 6.8, heel, toes);
    limb(ctx, outfit.shoes, 5.8, heel, toes);
  }

  lean();
  // His neck, in the shade of his chin.
  limb(ctx, SKIN_SHADE, 6.4, [0, -48], [0, -58]);
  limb(ctx, outfit.shirt, 15, [0, -33], [0, -45]);
  if (!behind) launcher();
  if (!alone || bow) strap(true);
  // Seen from the front, his scarf hangs down behind his arms.
  if (outfit.scarf) drawScarfEnd(ctx, outfit.scarf, pose);
  // From the side, his elbows point behind him.
  const sideways = Math.min(1, Math.max(0, (Math.abs(turn) - 0.35) / 0.4));
  // Turned to us, his arm comes towards us when his hand is in front of him, and his elbow
  // hangs down on its `own` side (-1 is the left).
  const elbowOn = (from: Spot, to: Spot, own: number) =>
    spot(elbowTo(from, to, [0.5 * own, 1, -0.3]), elbowOf(from, to, turn < 0 ? -1 : 1), sideways);
  const farArm = shoulderOf([-3 * turn - facing * 0.8, -48], hand);
  // With his hand up, his elbow is behind him.
  const raised = Math.max(wave, reach) * (1 - pose.gripA);
  let elbow = spot(
    spot(elbowOn(farArm, hand, -1), elbowTo(farArm, hand, [-turn, 0.4, 0]), raised),
    [-11.5, -39],
    fold * (1 - pose.gripA),
  );
  if (bow) {
    // Up beside his head to get to his arrows, and straight behind the one he is about to shoot.
    elbow = spot(elbow, elbowTo(farArm, hand, [0.7 * turn, -1, 0.2]), bow.over * pose.gripA);
    const ahead = turn < 0 ? -1 : 1;
    const straight: Spot = [
      hand[0] - Math.cos(tilt) * (ARM / 2) * ahead,
      hand[1] + Math.sin(tilt) * (ARM / 2) + 1.2,
    ];
    const long = Math.hypot(straight[0] - farArm[0], straight[1] - farArm[1]);
    const part = Math.min(1, ARM / 2 / long);
    elbow = spot(elbow, spot(farArm, straight, part), bow.back * pose.gripA);
  }
  drawArm(ctx, outfit, farArm, elbow, hand);
  if (bow?.behind) {
    if (!bow.inside) arrow();
    ctx.fillStyle = SKIN;
    circle(ctx, ...hand, 3.3);
  }

  drawFace(ctx, pose);
  if (outfit.scarf) {
    limb(ctx, outfit.scarf.shade, 6, [-6, -52.9], [6, -52.9]);
    limb(ctx, outfit.scarf.wool, 5, [-6, -53.5], [6, -53.5]);
  }

  const nearArm = shoulderOf([2 * turn + facing * 0.8, -47], trigger);
  const bent = spot(elbowOn(nearArm, trigger, 1), [11.5, -38], fold * (1 - pose.gripB));
  drawArm(ctx, outfit, nearArm, bent, trigger);
  if (bow && !bow.behind) arrow();
  if (stowed && !stowed.hung) drawIt();
  // From the side it is in front of them, and never in between.
  if (outfit.scarf && sideways > 0) {
    ctx.save();
    ctx.globalAlpha *= sideways;
    drawScarfEnd(ctx, outfit.scarf, pose);
    ctx.restore();
  }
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
  drawHat(ctx, outfit, hat.flop, hat.worn ? turn : undefined);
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
  if (!bow?.behind) circle(ctx, ...hand, 3.3);
  if (pose.finger > 0.05) {
    const [ahead, down] = [hand[0] - elbow[0], hand[1] - elbow[1]];
    const long = (7.5 * pose.finger) / (Math.hypot(ahead, down) || 1);
    limb(ctx, SKIN, 2.3, hand, [hand[0] + ahead * long, hand[1] + down * long]);
  }
  ctx.restore();
  ctx.restore();
}

/** A sleeve. The shade along it starts below his shoulder, where it comes out of his shirt. */
function drawArm(
  ctx: CanvasRenderingContext2D,
  { shirt, shade }: Outfit,
  shoulder: [number, number],
  elbow: [number, number],
  hand: [number, number],
): void {
  const from = (axis: 0 | 1) => mix(shoulder[axis], elbow[axis], 0.45);
  limb(ctx, shade.shirt, 7, [from(0), from(1)], elbow, hand);
  limb(ctx, shirt, 5.5, shoulder, elbow, hand);
}

/** It never goes all the way up or into his chest, however hard it is blown there. */
const bounded = (angle: number) => 0.75 + 1.15 * Math.tanh((angle - 0.75) / 1.15);

/** The end of his scarf that hangs loose, from the knot on his back. */
function drawScarfEnd(
  ctx: CanvasRenderingContext2D,
  { wool, shade }: NonNullable<Outfit['scarf']>,
  { turn, scarf, scarfTip }: Pose,
): void {
  // When he is turned to us, the wind blows it away from us and a bit to the side.
  const aside = (1.9 * turn) / (1 + 0.9 * Math.abs(turn));
  const far = 0.6 + 0.4 * Math.abs(turn);
  const knot = [-5.6 * turn * (0.4 + 0.6 * Math.abs(turn)), -53] as const;
  const [near, tip] = [bounded(scarf) * far, bounded(scarfTip) * far];
  const half = [knot[0] - Math.sin(near) * 9 * aside, knot[1] + Math.cos(near) * 9] as const;
  const [x, y] = [Math.sin(tip) * aside, Math.cos(tip)];
  const end = [half[0] - x * 9, half[1] + y * 9] as const;
  ctx.lineCap = 'round';
  for (const [color, size] of [
    [shade, 6.2],
    [wool, 4.8],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.moveTo(...knot);
    ctx.quadraticCurveTo(...half, ...end);
    ctx.stroke();
  }
  // Its fringe.
  ctx.strokeStyle = wool;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const at of [-1.8, -0.6, 0.6, 1.8]) {
    ctx.moveTo(end[0] - x * 1.5 + y * at, end[1] + y * 1.5 + x * at);
    ctx.lineTo(end[0] - x * 4 + y * at * 1.15, end[1] + y * 4 + x * at * 1.15);
  }
  ctx.stroke();
}

/** His head, a bit taller than it is wide: his hat goes over the top of it. */
const HEAD = { y: -67, wide: 11.4, high: 12.6 };
const HIGHEST_BROW = 1.7;

/** His face is turned the way he goes, but towards us while he waves. */
function drawFace(ctx: CanvasRenderingContext2D, pose: Pose): void {
  const turned = pose.turn * (1 - pose.wave);
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.ellipse(0, HEAD.y, HEAD.wide, HEAD.high, 0, 0, Math.PI * 2);
  ctx.fill();
  drawHair(ctx, turned);
  for (const side of [-1, 1]) drawEye(ctx, pose, side, turned);
  drawMouth(ctx, pose, 2.6 * turned);
}

/** It comes out from under his hat at the sides, and covers the back of his head. */
function drawHair(ctx: CanvasRenderingContext2D, turned: number): void {
  const [wide, high] = [HEAD.wide + 0.3, HEAD.high + 0.3];
  // How much of the back of his head this side is: 0 is where his face is.
  const back = (side: number) => 0.5 - (side * turned) / 2;
  const ends = (side: number) => mix(-0.55, 0.45, back(side));
  const [left, right] = [ends(-1), ends(1)];
  // Where it starts on his forehead.
  const line = HEAD.y - 5.6;
  const temple = (side: number) => side * (wide - mix(1, 5.4, back(side)));
  const low = (angle: number) => HEAD.y + Math.sin(angle) * high;
  ctx.fillStyle = HAIR;
  ctx.beginPath();
  ctx.ellipse(0, HEAD.y, wide, high, 0, Math.PI - left, Math.PI * 2 + right);
  ctx.quadraticCurveTo(temple(1), low(right), temple(1), line);
  // Combed to the side.
  ctx.quadraticCurveTo(-3.5 * turned, line - 4.5, temple(-1), line);
  ctx.quadraticCurveTo(temple(-1), low(left), Math.cos(Math.PI - left) * wide, low(left));
  ctx.fill();
}

/** An eye with its eyebrow. `side` is -1 for the one on the left. */
function drawEye(ctx: CanvasRenderingContext2D, pose: Pose, side: number, turned: number): void {
  const [x, y] = [side * 3.9 + 2.6 * turned, HEAD.y + 3];
  // He winks with one eye: the one that is nearest to us.
  const left = Math.min(1, Math.max(0, turned * 4 + 1.8));
  const winks = pose.wink * (side < 0 ? left : 1 - left);
  const open = Math.max(0, pose.eyes * (1 - pose.blink) * (1 - winks));
  // Shut, his lids meet in a line that hangs down a little, or curves up when he laughs.
  const meet = 1.2 - 2.6 * Math.min(1, 1.4 * Math.max(0, pose.smile) * pose.open);
  const lid = (shut: number) => mix(shut, 2.75, Math.min(1, open));
  const [high, low] = [lid(-meet) + 3.4 * Math.max(0, open - 1), lid(meet)];
  // Along the edge of a lid, from one corner of his eye (-1 is the left) to the other.
  const round = mix(1.1, 2.7, Math.min(1, open * 2));
  const along = (from: number, up: number) => {
    const top = y - (up * 4) / 3;
    ctx.bezierCurveTo(x + from * round, top, x - from * round, top, x - from * 2.7, y);
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 2.7, y);
  along(-1, high);
  along(1, -low);
  // A soft edge in the shade of his skin: a dark one would run into his pupils.
  ctx.strokeStyle = SKIN_SHADE;
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.save();
  ctx.clip();
  // There is always some white around the pupil, wherever he looks.
  const far = Math.max(1, Math.hypot(pose.look, pose.gaze));
  const [aside, up] = [pose.look / far, pose.gaze / far];
  ctx.fillStyle = INK;
  circle(
    ctx,
    x + aside * 0.75,
    y + (low - high) * 0.35 - up * Math.max(0, (up > 0 ? high : low) - 1.9),
    1.45,
  );
  ctx.restore();
  // His lashes, once it is almost shut.
  const shut = Math.min(1, Math.max(0, (0.4 - open) / 0.25));
  if (shut > 0) {
    ctx.globalAlpha = shut;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x - 2.7, y);
    along(-1, high);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  const lift = pose.brows * 1.7 + pose.quirk * side * 1.2 + Math.max(0, open - 1) * 1.5;
  // Never under his hat.
  const brow = HEAD.y - 1.75 - Math.min(lift, HIGHEST_BROW * Math.tanh(lift / HIGHEST_BROW));
  // Fierce, they are low in the middle. Worried, they are low at the sides.
  const [inner, outer] = [Math.max(0, pose.frown) * 1.2, Math.max(0, -pose.frown) * 1.1];
  ctx.strokeStyle = HAIR;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(x - side * 2.1, brow + inner);
  ctx.quadraticCurveTo(x, brow - 0.9 + outer * 0.3, x + side * 2.3, brow + 0.3 + outer);
  ctx.stroke();
  ctx.restore();
}

function drawMouth(ctx: CanvasRenderingContext2D, pose: Pose, x: number): void {
  const { open, wide, smile } = pose;
  const half = 3.9 * wide;
  // Shocked, it is a bit lower: his eyes are wide open then.
  const corners = HEAD.y + 8.2 - smile * 0.5 + Math.max(0, -smile) * open;
  // Laughing, his upper lip is straight.
  const laughs = Math.max(0, smile) * open;
  ctx.beginPath();
  ctx.moveTo(x - half, corners);
  // The upper lip, and back along the lower one.
  ctx.quadraticCurveTo(x, corners + smile * 3 - laughs * 2.2 - open * 2, x + half, corners);
  ctx.quadraticCurveTo(x, corners + smile * 3.5 - laughs * 1.7 + open * 5.5, x - half, corners);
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
  // They blow down when it leans a little, and straight out of it when it lies flat.
  const aside = -Math.sin(lean) * Math.max(0, Math.cos(lean));
  if (power > 0.02) drawJet(ctx, [0, 0], aside, power, clock);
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
const HAT_PARTS = 30;

/**
 * Around the middle of its brim. The tip of a Santa hat hangs over to one side:
 * all the way to the left at -1, straight up at 0, and all the way to the right at 1.
 * The peak of a cap is where he is turned to, or on the other side of where a tip would be.
 */
export function drawHat(
  ctx: CanvasRenderingContext2D,
  outfit: Pick<Outfit, 'hat' | 'tube' | 'stripes' | 'rim' | 'shirt' | 'shade' | 'scarf'>,
  flop: number,
  turn = Math.max(-1, Math.min(1, -1.6 * flop)),
): void {
  if (outfit.hat === 'santa') return drawSantaHat(ctx, flop);
  if (outfit.hat === 'cap') return drawCap(ctx, outfit, turn);
  if (outfit.hat === 'hearts') return drawHearts(ctx, outfit, flop);
  if (outfit.hat === 'knit') return drawKnitHat(ctx, outfit.scarf!, flop);
  ctx.fillStyle = outfit.stripes;
  ctx.fillRect(-9, -16, 18, 16);
  ctx.fillStyle = outfit.tube;
  for (const stripe of [-9, -1.8, 5.4]) ctx.fillRect(stripe, -16, 3.6, 16);
  ctx.fillStyle = outfit.rim;
  ctx.fillRect(-9, -5, 18, 4.5);
  limb(ctx, outfit.rim, 2.8, [-11.8, 0], [11.8, 0]);
}

/** The top of a hat that fits closely: `high` above its brim, and half as wide as `half`. */
function dome(ctx: CanvasRenderingContext2D, half: number, high: number): void {
  ctx.beginPath();
  ctx.moveTo(-half, 0);
  ctx.bezierCurveTo(-half, -high * 1.05, -half * 0.55, -high, 0, -high);
  ctx.bezierCurveTo(half * 0.55, -high, half, -high * 1.05, half, 0);
  ctx.closePath();
}

function drawCap(
  ctx: CanvasRenderingContext2D,
  { shirt, shade, stripes }: Pick<Outfit, 'shirt' | 'shade' | 'stripes'>,
  turn: number,
): void {
  dome(ctx, 10.6, 11.2);
  ctx.fillStyle = shirt;
  ctx.fill();
  // Rounded where it ends.
  ctx.strokeStyle = shirt;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // Its panels meet at the button on top, and come around with him.
  ctx.strokeStyle = shade.shirt;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const at of [-0.55, 0.55]) {
    const x = Math.max(-9, Math.min(9, 7 * turn + 11 * at));
    ctx.moveTo(0, -11.3);
    ctx.quadraticCurveTo(x, -9.5, x, -1.5);
  }
  ctx.stroke();
  ctx.fillStyle = shade.shirt;
  circle(ctx, 0, -11.6, 1.5);
  // The badge in front.
  ctx.fillStyle = stripes;
  circle(ctx, 5.6 * turn, -5.9, 2.4 * (1 - 0.35 * Math.abs(turn)));
  ctx.fillStyle = shade.shirt;
  // The peak goes across his forehead when he is turned to us, and sticks out from the side.
  const [out, way] = [Math.abs(turn), turn < 0 ? -1 : 1];
  const [from, to] = [mix(-8.8, 0.8, out) * way, mix(8.8, 17.6, out) * way];
  const middle = (from + to) / 2;
  const tip = mix(0, 1.3, out);
  ctx.beginPath();
  ctx.moveTo(from, 0);
  ctx.quadraticCurveTo(middle, mix(-3.8, -3, out), to, tip);
  ctx.quadraticCurveTo(middle, mix(4.4, 3.4, out), from, 0);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** A band with two hearts on springs, which bounce along with him. */
function drawHearts(
  ctx: CanvasRenderingContext2D,
  { shirt, rim }: Pick<Outfit, 'shirt' | 'rim'>,
  flop: number,
): void {
  // It goes over the top of his head, from ear to ear.
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9.6, 0.6);
  ctx.bezierCurveTo(-8.6, -6.4, 8.6, -6.4, 9.6, 0.6);
  ctx.stroke();
  // At rest they hang back a little, and the slightest move makes them bounce.
  const back = 0.2 * flop + 0.45 * flop * (flop ** 2 - 1);
  for (const side of [-1, 1]) {
    const bend = 0.36 * side + back * (side < 0 ? 1 : 0.8);
    const [fromX, fromY] = [side * 4.6, -4.4];
    const [x, y] = [fromX + Math.sin(bend) * 12, fromY - Math.cos(bend) * 11];
    ctx.strokeStyle = '#8f8a99';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    for (let i = 1; i <= 9; i++) {
      const [part, out] = [i / 10, i % 2 ? 1.5 : -1.5];
      ctx.lineTo(
        fromX + (x - fromX) * part + Math.cos(bend) * out,
        fromY + (y - fromY) * part + Math.sin(bend) * out,
      );
    }
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = rim;
    fillHeart(ctx, x, y - 1.6, 10.6, bend * 0.7);
    ctx.fillStyle = shirt;
    fillHeart(ctx, x, y - 1.6, 8.8, bend * 0.7);
  }
}

function drawKnitHat(
  ctx: CanvasRenderingContext2D,
  { wool, shade }: NonNullable<Outfit['scarf']>,
  flop: number,
): void {
  // It bobs along when he moves.
  const tip = { x: flop * 1.8, y: -14.5 - (1 - Math.min(1, Math.abs(flop))) * 1.5 };
  ctx.fillStyle = FUR_SHADE;
  circle(ctx, tip.x, tip.y + 0.5, 4);
  ctx.fillStyle = FUR;
  circle(ctx, tip.x, tip.y, 3.5);
  dome(ctx, 10.2, 12.5);
  ctx.fillStyle = wool;
  ctx.fill();
  ctx.strokeStyle = shade;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const x of [-5.5, 0, 5.5]) {
    ctx.moveTo(x, -2);
    ctx.quadraticCurveTo(x * 0.95, -8, x * 0.5, -11.4);
  }
  ctx.stroke();
  limb(ctx, shade, 6, [-8, -0.2], [8, -0.2]);
  ctx.strokeStyle = wool;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = -8; x <= 8; x += 3.2) {
    ctx.moveTo(x, -2.2);
    ctx.lineTo(x, 1.8);
  }
  ctx.stroke();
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
