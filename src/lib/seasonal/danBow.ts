/**
 * Dan's bow for Valentine's Day, and the quiver with his arrows (see dan.ts for
 * when he uses them, and hearts.ts for the arrows themselves).
 *
 * Every spot is measured like the rest of him (see danLooks.ts): from where he
 * stands, and as if he was turned to the right.
 */

import type { Grip } from './danLooks.ts';
import { smooth } from './drawing.ts';
import { ARROW, drawArrow, drawFeathers, fillHeart } from './hearts.ts';

/** What he does with it. All of it changes gradually, but for what is either so or not. */
export interface BowPose {
  /** 1 when it hangs on his back, which leaves both of his hands free. */
  stow: number;
  /** Where it points, in radians above level ahead of him. */
  tilt: number;
  /** How far the string is pulled back, up to 1, and how much it still swings after a shot. */
  pull: number;
  twang: number;
  /** His far hand holds the string. */
  strung: boolean;
  /** The arrow in that hand: how much of it there is (0 for none), and where it points. */
  arrow: number;
  arrowTilt: number;
  /** That arrow is still in the quiver, or his hand behind his head. */
  inside: boolean;
  behind: boolean;
  /** How far his fingers are closed around the end of the arrow, and hooked over the string. */
  firm: number;
  hooks: number;
  /** His elbow is up, to get to the arrows on his back. */
  over: number;
  /** His elbow is straight behind the arrow, or where that was until he has let go of it. */
  back: number;
  /** How far the next arrow has come up in the quiver. */
  next: number;
}

export const restingBow = (): BowPose => ({
  ...{ stow: 1, tilt: CARRIED, pull: 0, twang: 0, strung: false, arrow: 0, arrowTilt: 0 },
  ...{ inside: false, behind: false, firm: 0, hooks: 0, over: 0, back: 0, next: 1 },
});

type Spot = readonly [x: number, y: number];
/** How far ahead of him it is, how far to our right when he is turned to us, and how high. */
type Place = readonly [ahead: number, aside: number, y: number];

const placed = ([ahead, aside, y]: Place, turn: number): Spot => [
  ahead * turn + aside * Math.sqrt(1 - turn ** 2),
  y,
];
const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const between = (from: Spot, to: Spot, part: number): Spot => [
  mix(from[0], to[0], part),
  mix(from[1], to[1], part),
];
/** From 0 before `from` to 1 after `to`. */
const rise = (time: number, from: number, to: number) =>
  smooth(Math.min(1, Math.max(0, (time - from) / (to - from))));
/** 0 while he is turned to the left, 1 when it is more to us, or to the right. */
const facesUs = (turn: number) => rise(turn, -0.54, -0.28);

// ---------------------------------------------------------------- Where things are

/** How the bow hangs from his hand, and how he holds it before he pulls the string. */
export const CARRIED = -0.5;
const READY = 0.12;
/** From its middle to the string, how much further that comes back, and from the middle to an end. */
const BRACE = 4.6;
const PULL = 21.4;
const HALF = 16.6;
/** Where he holds it before that, and where the string is at his chin when he has pulled it. */
const LOW_READY: Spot = [22, -41];
const CHIN: Spot = [6.6, -53.6];
/** The quiver on his back: its lower end, its opening, and how far the arrows stick out of it. */
const LOW: Place = [-9.2, 5, -27];
const TOP: Place = [-14.8, -13, -51.5];
const STICKS_OUT = 11;
/** The middle of the bow when it hangs there, too: from the side, and turned to us. */
const HUNG = { behind: -13.5, aside: 2.6, y: -42 };

/**
 * Both ends of the quiver. Turned to us, its opening is over the shoulder on our left.
 * On his way from there to the left it goes behind his neck, and doesn't stay there.
 */
export function quiverEnds(turn: number): [Spot, Spot] {
  const part = facesUs(turn);
  return [LOW, TOP].map((place) => between(placed(place, -1), placed(place, turn), part)) as [
    Spot,
    Spot,
  ];
}

/** Where the middle of the bow is once he has pulled the string to his chin, to shoot at `angle`. */
const drawnAt = (angle: number): Spot => [
  CHIN[0] + Math.cos(angle) * (BRACE + PULL),
  CHIN[1] - Math.sin(angle) * (BRACE + PULL),
];
/** The steepest he can shoot without the bow getting in his face, and how far he leans back for it. */
export const STEEPEST = 0.78;
export const leanFor = (angle: number) => -Math.min(0.46, Math.max(0, angle - 0.26));
/** The middle of the arrow when he lets go of it. */
export const arrowAt = (angle: number): Spot => [
  CHIN[0] + (Math.cos(angle) * ARROW) / 2,
  CHIN[1] - (Math.sin(angle) * ARROW) / 2,
];

// ---------------------------------------------------------------- A shot

/** When he has got hold of an arrow, has it out, on the string, and pulled back. */
export const GRABS_S = 0.36;
const PULLS_S = 0.43;
export const OUT_S = 0.7;
const IN_FRONT_S = 0.98;
export const NOCKS_S = 1.16;
export const DRAWN_S = 1.78;

type Key = readonly [time: number, x: number, y: number, angle: number];
/** Up over his shoulder, or back past his ear when he has just let go of the string. */
const FROM_BELOW: readonly Key[] = [
  [0, 11, -47, -1],
  [0.17, 5, -66, -1.3],
];
const FROM_STRING: readonly Key[] = [
  [0, 1, -54.5, -1],
  [0.17, -11, -57, -1.3],
];
/** To the arrows, straight up with one, past the back of his head, and down to the string. */
const TAKES: readonly Key[] = [
  [GRABS_S, -16.6, -60.4, -1.36],
  [PULLS_S, -16.6, -60.4, -1.36],
  [OUT_S, -15.4, -79.6, -1.5],
  [0.84, 1, -77, -1],
  [IN_FRONT_S, 17, -60, -0.35],
  [NOCKS_S, LOW_READY[0] - Math.cos(READY) * BRACE, LOW_READY[1] + Math.sin(READY) * BRACE, READY],
];

/** Through all of the keys on time, without stopping at any but where two are the same. */
function along(keys: readonly Key[], time: number): [x: number, y: number, angle: number] {
  const last = keys.length - 1;
  if (time <= keys[0]![0]) return [keys[0]![1], keys[0]![2], keys[0]![3]];
  if (time >= keys[last]![0]) return [keys[last]![1], keys[last]![2], keys[last]![3]];
  const next = keys.findIndex(([at]) => at > time);
  const [from, to] = [keys[next - 1]!, keys[next]!];
  const long = to[0] - from[0];
  const part = (time - from[0]) / long;
  const speedAt = (index: number, axis: 1 | 2 | 3) => {
    const [before, after] = [keys[index - 1], keys[index + 1]];
    if (!before || !after) return 0;
    const same = (a: Key, b: Key) => a[1] === b[1] && a[2] === b[2];
    if (same(before, keys[index]!) || same(keys[index]!, after)) return 0;
    return (after[axis] - before[axis]) / (after[0] - before[0]);
  };
  const at = (axis: 1 | 2 | 3) => {
    const [start, end] = [speedAt(next - 1, axis) * long, speedAt(next, axis) * long];
    const [a, b] = [part ** 2 * (3 - 2 * part), part * (1 - part) ** 2];
    return mix(from[axis], to[axis], a) + start * b - end * part ** 2 * (1 - part);
  };
  return [at(1), at(2), at(3)];
}

/** How he holds everything at this moment of a shot. */
export interface Shot {
  /** Where his far hand and the bow are. */
  hand: Spot;
  bow: Spot;
  /** Where the arrow and the bow point. */
  arrowTilt: number;
  tilt: number;
  strung: boolean;
  /** He has got an arrow, which is still in the quiver, and his hand is behind his head. */
  holds: boolean;
  inside: boolean;
  behind: boolean;
  firm: number;
  hooks: number;
  over: number;
  back: number;
}

/**
 * `time` is how long ago he started, `angle` where he aims (above level for him,
 * however he leans), and `again` if he has only just let go of the last arrow.
 */
export function shotAt(time: number, angle: number, again: boolean): Shot {
  const [x, y, arrowTilt] = along([...(again ? FROM_STRING : FROM_BELOW), ...TAKES], time);
  const up = rise(time, NOCKS_S + 0.08, DRAWN_S - 0.12);
  const string = between([x, y], CHIN, up);
  const lowered = again ? 1 - rise(time, 0.05, 0.5) : 0;
  const bow = between(LOW_READY, drawnAt(angle), Math.max(up, lowered));
  const strung = time >= NOCKS_S;
  const tilt = strung
    ? Math.atan2(string[1] - bow[1], bow[0] - string[0])
    : mix(READY, angle, lowered);
  return {
    ...{ hand: string, bow, arrowTilt: strung ? tilt : arrowTilt, tilt, strung },
    holds: time >= GRABS_S,
    inside: time < OUT_S,
    behind: time < IN_FRONT_S,
    firm: rise(time, GRABS_S - 0.12, PULLS_S),
    hooks: rise(time, IN_FRONT_S - 0.04, NOCKS_S),
    over: 1 - rise(time, IN_FRONT_S - 0.18, IN_FRONT_S + 0.04),
    back: strung ? rise(time, NOCKS_S - 0.1, DRAWN_S - 0.2) : again ? 1 - rise(time, 0.02, 0.2) : 0,
  };
}

/** The same right after the last one: his hand has flown back past his ear. */
export function letGoAt(time: number, angle: number): Shot {
  const [x, y] = along(FROM_STRING, Math.min(time, FROM_STRING[1]![0]));
  return {
    ...{ hand: [x, y], bow: drawnAt(angle), arrowTilt: 0, tilt: angle, strung: false },
    ...{ holds: false, inside: false, behind: true, firm: 0, hooks: 1, over: 0, back: 1 },
  };
}

/** How far the string is pulled back when it is this far from the middle of the bow. */
export const pullOf = (far: number) => Math.min(1.1, Math.max(0, (far - BRACE) / PULL));

// ---------------------------------------------------------------- Drawing it

const STAVE = '#e2a244';
const STAVE_SHADE = '#8f571c';
const GRIP = '#c4305a';
const STRING = '#d9607f';
const LEATHER = '#a35a33';
const LEATHER_SHADE = '#7b3f20';
const LEATHER_LIGHT = '#c98350';
const EMBLEM = '#ffd3de';

/** Where the bow is, and which way it points and stands up. */
export interface Frame {
  at: Spot;
  ahead: Spot;
  up: Spot;
}

/** In his hand. Turned to us, it opens to the side where that hand is, or it would only be a line. */
function heldFrame(at: Spot, tilt: number, turn: number): Frame {
  const wide = Math.min(1, Math.abs(turn) + 0.62 * Math.sqrt(1 - turn ** 2));
  const way = wide * mix(-1, 1, facesUs(turn));
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  return { at, ahead: [cos * way, -sin], up: [-sin * way, -cos] };
}

/** Flat on his back, across the quiver. We only see that from the front: its end is over his shoulder. */
function hungFrame(turn: number): Frame {
  const side = turn * Math.abs(turn);
  const flat = 1 - Math.abs(side);
  return {
    at: [HUNG.behind * side + HUNG.aside * flat, HUNG.y],
    ahead: [-0.42 * side - 0.78 * flat, -0.62 * flat],
    up: [-0.2 * side + 0.64 * flat, mix(-0.77, -0.98, Math.abs(side))],
  };
}

/** How much of the way to his back the bow has to be for his hand to let go of it. */
const LETS_GO = 0.62;
/** On its way there, it is out behind him before it is behind him. */
const PASSES = 0.6;

/**
 * Where the bow is while he puts it on his back, or takes it from there, and
 * where that hand is: `hand` when it has nothing to do with it.
 */
export function stowing(
  hand: Spot,
  { stow, tilt }: Pick<BowPose, 'stow' | 'tilt'>,
  turn: number,
): { bow: Frame; hand: Spot; grip: Grip; hung: boolean } {
  const [held, hung] = [heldFrame(hand, tilt, turn), hungFrame(turn)];
  const part = smooth(Math.min(1, stow / LETS_GO));
  const out: Spot = [hung.at[0] - 13 * turn + 6 * Math.sqrt(1 - turn ** 2), -34];
  const way = (axis: 0 | 1) =>
    held.at[axis] * (1 - part) ** 2 + 2 * out[axis] * part * (1 - part) + hung.at[axis] * part ** 2;
  const at: Spot = [way(0), way(1)];
  const back = smooth(Math.min(1, Math.max(0, (stow - LETS_GO) / (1 - LETS_GO))));
  const ahead = between(held.ahead, hung.ahead, part);
  const up = between(held.up, hung.up, part);
  // The back of his hand is towards him, and his fingers go around the front of it.
  const faces = up[0] * ahead[1] - up[1] * ahead[0];
  return {
    bow: { at, ahead, up },
    hand: between(at, hand, back),
    grip: {
      angle: Math.atan2(up[1], up[0]),
      side: Math.max(-1, Math.min(1, 3 * faces)),
      ...{ thick: 4, firm: 1 - back },
    },
    hung: part > PASSES,
  };
}

/** His fingers around the end of the arrow, from above, or hooked over the string next to it. */
export function gripOnArrow(tilt: number, turn: number, { firm, hooks }: BowPose): Grip {
  const way = turn < 0 ? -1 : 1;
  const angle = Math.atan2(-Math.sin(tilt), Math.cos(tilt) * way) - (way * hooks * Math.PI) / 2;
  return { angle, side: way, thick: 1.4, firm };
}

/** `nock` is where he holds the string, if he does. */
export function drawBow(
  ctx: CanvasRenderingContext2D,
  { at, ahead, up }: Frame,
  { pull, twang }: Pick<BowPose, 'pull' | 'twang'>,
  clock: number,
  nock: Spot | null,
): void {
  const on = (far: number, high: number): [number, number] => [
    at[0] + ahead[0] * far + up[0] * high,
    at[1] + ahead[1] * far + up[1] * high,
  ];
  const end = (side: number) => on(-BRACE - 4.4 * pull, side * (HALF - 2.6 * pull));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = STRING;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(...end(-1));
  if (nock) ctx.lineTo(...(nock as [number, number]));
  else {
    const swings = -BRACE - 4.4 * pull + twang * 5 * Math.sin(clock * 95);
    ctx.quadraticCurveTo(...on(swings, 0), ...end(1));
  }
  ctx.lineTo(...end(1));
  ctx.stroke();
  for (const [color, wide] of [
    [STAVE_SHADE, 3.6],
    [STAVE, 2.2],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    for (const side of [-1, 1]) {
      const [far, high] = [-BRACE - 4.4 * pull, HALF - 2.6 * pull];
      ctx.beginPath();
      ctx.moveTo(...on(0, side * 2));
      ctx.bezierCurveTo(
        ...on(4.4, side * 6),
        ...on(3.4 - 1.4 * pull, side * (high - 3.6)),
        ...on(far, side * high),
      );
      // Its ends curl forward again.
      ctx.quadraticCurveTo(
        ...on(far - 0.9, side * (high + 2)),
        ...on(far + 1.9, side * (high + 2.6)),
      );
      ctx.stroke();
    }
  }
  ctx.strokeStyle = GRIP;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(...on(0.2, -3));
  ctx.lineTo(...on(0.2, 3));
  ctx.stroke();
}

/** In the quiver they are shorter, or their hearts would come out at its lower end. */
export const SHORTER = 0.68;

/** An arrow that he holds by its end. */
export function drawHeldArrow(
  ctx: CanvasRenderingContext2D,
  at: Spot,
  tilt: number,
  turn: number,
  size: number,
): void {
  ctx.save();
  ctx.translate(...(at as [number, number]));
  ctx.rotate(Math.atan2(-Math.sin(tilt), Math.cos(tilt) * (turn < 0 ? -1 : 1)));
  ctx.scale(size, size);
  drawArrow(ctx);
  ctx.restore();
}

/** The arrows in it, and then the quiver around them. `taken` draws the one he is pulling out. */
export function drawQuiver(
  ctx: CanvasRenderingContext2D,
  turn: number,
  next: number,
  taken: () => void,
): void {
  const [low, top] = quiverEnds(turn);
  const [across, down] = [top[0] - low[0], low[1] - top[1]];
  const long = Math.hypot(across, down);
  ctx.save();
  ctx.translate(...(low as [number, number]));
  ctx.rotate(Math.atan2(across, down));
  for (const [aside, more, spread] of [
    [-2.7, -1.6, -0.13],
    [2.7, -2.4, 0.13],
    [0, 0, 0],
  ] as const) {
    const out = (STICKS_OUT + more) * (spread === 0 ? next : 1);
    if (out < 0.5) continue;
    ctx.save();
    ctx.translate(aside, -long);
    ctx.rotate(spread);
    ctx.translate(0, -out);
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = LEATHER_LIGHT;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(out + 2, 0);
    ctx.stroke();
    drawFeathers(ctx);
    ctx.restore();
  }
  // Nothing of the one that he pulls out can be seen through the quiver.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-60, -long - 60, 120, 60);
  ctx.clip();
  ctx.rotate(-Math.atan2(across, down));
  ctx.translate(-low[0], -low[1]);
  taken();
  ctx.restore();
  ctx.fillStyle = LEATHER;
  ctx.beginPath();
  ctx.moveTo(-4.7, -long);
  ctx.lineTo(4.7, -long);
  ctx.lineTo(3.7, -1);
  ctx.quadraticCurveTo(3.2, 2.6, 0, 2.6);
  ctx.quadraticCurveTo(-3.2, 2.6, -3.7, -1);
  ctx.fill();
  ctx.fillStyle = LEATHER_SHADE;
  ctx.fillRect(-5.2, -long - 0.6, 10.4, 3.4);
  ctx.fillRect(-4, -4.6, 8, 1.7);
  ctx.fillStyle = EMBLEM;
  fillHeart(ctx, 0, -long * 0.52, 6);
  ctx.restore();
}
