/**
 * What Dan looks like (see dan.ts for what he does).
 * He is drawn around the spot where he stands, so what is above it has a negative y.
 */

import type { Occasion, Point } from './fireworks.ts';
import type { BowPose } from './danBow.ts';
import {
  drawBow,
  drawHeldArrow,
  drawQuiver,
  gripOnArrow,
  pullOf,
  quiverEnds,
  stowing,
} from './danBow.ts';
import { BROOM, drawBroom } from './danBroom.ts';
import {
  drawBone,
  drawCape,
  drawClasp,
  drawFangs,
  drawPatch,
  drawRibs,
  drawStripes,
} from './danCostumes.ts';
import { CARROT, drawCarrot } from './danEggs.ts';
import { drawHat } from './danHats.ts';
import type { Step } from './danSteps.ts';
import { armOf, bobOf, HANGING, stepOf } from './danSteps.ts';
import type { Spin } from './beanie.ts';
import { circle, limb, mix, smooth } from './drawing.ts';
import type { Spot } from './drawing.ts';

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
  /** How that leans, and flies, when it is what he rides on: see `mountAt`. */
  standLean: number;
  standPower: number;
  standX: number;
  standY: number;
  /** How far the last shot has pushed him back, and how bright its flash still is. */
  recoil: number;
  flash: number;
  /** His arm up to wave, and out to his hat. */
  wave: number;
  reach: number;
  /**
   * How he waves: his forearm swings from in (-1) to out (1), his hand is a bit behind
   * that, and he does it next to his face (0) or above his head (1).
   */
  swings: number;
  wrist: number;
  high: number;
  /** His knees bent, and his legs pulled up. */
  crouch: number;
  tuck: number;
  /** Sitting on the edge of something, or on a broom, and his legs apart. */
  sit: number;
  astride: number;
  spread: number;
  /** How far he is off the ground, and turned head over heels, in radians. */
  hop: number;
  flip: number;
  /** He lies flat on his belly, or sits on the ground with his legs out ahead of him. */
  flat: number;
  floored: number;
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
  /** One finger out, to point with, and how much of that is straight up, in front of his lips. */
  finger: number;
  hushed: number;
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
  /** How far down he is in a pile of leaves, feet and all. */
  buried: number;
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
  /** His cheeks, full of air or of cake. */
  puff: number;
  /** How far two of his teeth stick out, like those of a bunny. */
  teeth: number;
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
  hat: EverydayHat | HalloweenHat | 'turkey' | 'beanie';
  /** The lines on his shirt, if it is checked. */
  checks?: string;
  /** For winter: its colour, and that of its ends. */
  scarf: { wool: string; shade: string } | null;
  strap: string;
  /** He rides on this, and has no launcher. */
  mount?: Mount;
  /** It hangs down behind him. Some have a collar that stands up. */
  cape?: { outside: string; lining: string; shade: string; collar?: true };
  /** What is on his clothes: stripes all around his shirt, or his bones. */
  bands?: string;
  bones?: string;
  /** What is in his face: the long teeth of a vampire, or something over one of his eyes. */
  fangs?: true;
  patch?: string;
}

type EverydayHat =
  'top' | 'santa' | 'knit' | 'cap' | 'hearts' | 'party' | 'ears' | 'flat' | 'nightcap';
type HalloweenHat = 'witch' | 'vampire' | 'pumpkin' | 'pirate';
/** What he can have on his back, and ride on. */
export type Mount = 'carrot' | 'broom';

/**
 * What Dan is here for: to fire, to put a hat on the logo and play in the snow, just to play in
 * it, to hide eggs, to play tricks on us, to rake up leaves, to play a ghost, to catch a turkey,
 * or on any other day of the year.
 */
export type Visit =
  | Occasion
  | 'birthday'
  | 'december'
  | 'winter'
  | 'easter'
  | 'april-fools'
  | 'fall'
  | 'halloween'
  | 'thanksgiving'
  | 'everyday';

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

/** Without a launcher, but its colors are there to be complete. */
const DRESSED_UP = {
  ...{ tube: '#ff8d2e', stripes: '#fff1df', rim: '#8f431b' },
  ...{ scarf: null, strap: '#c98d4e', mount: 'broom' as const },
};

/** What he can be on Halloween. The logo gets the hat of the first one. */
export const COSTUMES: readonly [Outfit, ...Outfit[]] = [
  {
    ...DRESSED_UP,
    ...{ hat: 'witch', shirt: '#7a55cf', pants: '#3f3560', shoes: '#ff9b45' },
    shade: { shirt: '#54379a', pants: '#292143', shoes: '#b05f1c' },
    cape: { outside: '#4a2f8f', lining: '#e07a2a', shade: '#2c1a5c' },
  },
  {
    ...DRESSED_UP,
    ...{ hat: 'vampire', shirt: '#f1edf4', pants: '#38344a', shoes: '#5a5470' },
    shade: { shirt: '#b3a9c0', pants: '#211e2f', shoes: '#33304a' },
    ...{ strap: '#8b5a3a', fangs: true },
    cape: { outside: '#2f2a40', lining: '#c4223a', shade: '#17141f', collar: true },
  },
  {
    ...DRESSED_UP,
    ...{ hat: 'pumpkin', shirt: '#363b4b', pants: '#363b4b', shoes: '#363b4b' },
    shade: { shirt: '#1f222d', pants: '#1f222d', shoes: '#1f222d' },
    bones: '#f3efe2',
  },
  {
    ...DRESSED_UP,
    ...{ hat: 'pirate', shirt: '#f4efe4', pants: '#4a3f63', shoes: '#8a5a33' },
    shade: { shirt: '#b5aa95', pants: '#2e2742', shoes: '#573719' },
    ...{ bands: '#d43f4c', patch: '#211c2c' },
  },
];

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
  easter: {
    shirt: '#b48cf2',
    pants: '#4a5478',
    shoes: '#fff3dc',
    shade: { shirt: '#8560c9', pants: '#343c5a', shoes: '#bfa983' },
    tube: '#ff8f35',
    stripes: '#ffbe7d',
    rim: '#c9591a',
    hat: 'ears',
    scarf: null,
    strap: '#c98d4e',
    mount: 'carrot',
  },
  'april-fools': {
    shirt: '#ffc93c',
    pants: '#6a4bc4',
    shoes: '#3aa76d',
    shade: { shirt: '#c98f16', pants: '#48308f', shoes: '#24704a' },
    bands: '#e8503f',
    tube: '#3b82f6',
    stripes: '#ffe28a',
    rim: '#c02f45',
    hat: 'beanie',
    scarf: null,
    strap: '#c98d4e',
  },
  halloween: COSTUMES[0],
  fall: {
    shirt: '#3f9c66',
    pants: '#4b4038',
    shoes: '#b9793f',
    shade: { shirt: '#2a6f46', pants: '#332a24', shoes: '#7d4d24' },
    checks: '#2a6f46',
    tube: '#d9772b',
    stripes: '#fbe6bd',
    rim: '#7c3d12',
    hat: 'flat',
    scarf: null,
    strap: '#b98148',
  },
  thanksgiving: {
    shirt: '#d98a2b',
    pants: '#3f4d3a',
    shoes: '#8f5a34',
    shade: { shirt: '#a3611a', pants: '#29342a', shoes: '#5f3820' },
    checks: '#a3611a',
    tube: '#b8472f',
    stripes: '#fbe6bd',
    rim: '#6f2416',
    hat: 'turkey',
    scarf: null,
    strap: '#b98148',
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
  birthday: {
    shirt: '#16a596',
    pants: '#3a3a6b',
    shoes: '#ffd24a',
    shade: { shirt: '#0d766c', pants: '#26264b', shoes: '#b98a14' },
    tube: '#f2609c',
    stripes: '#fff3c4',
    rim: '#9c2a63',
    hat: 'party',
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

const AT_NIGHT: Partial<Record<Visit, Outfit>> = {
  everyday: { ...OUTFITS.everyday, hat: 'nightcap' },
  fall: { ...OUTFITS.fall, hat: 'nightcap' },
};

/**
 * At night he has his nightcap on, unless it is a special day or too cold for that. On Halloween
 * it depends on which `costume` he is in.
 */
export const dressedFor = (visit: Visit, night: boolean, costume = 0): Outfit =>
  visit === 'halloween' ? COSTUMES[costume]! : (night && AT_NIGHT[visit]) || OUTFITS[visit];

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

/**
 * What he rides on hangs on his back with its tip down: where its leaves or its bristles are, how
 * much it leans, and how far it goes across his back when he is turned to us.
 */
const WORN = {
  carrot: { x: -24.5, y: -71.5, slant: 0.29, across: 10, long: CARROT },
  broom: { x: -24.5, y: -77, slant: 0.27, across: 11, long: BROOM },
};
/** Where the strap is on it, from its leaves. */
const STRAPPED = [9, 40] as const;

/**
 * Where that is, from where he stands: its leaves, which way its tip points (up at 0), and
 * how `long` it looks. In between his back and where it is without him when `apart` is.
 */
export function mountAt(pose: Pose, mount: Mount): Point & { lean: number; long: number } {
  const worn = WORN[mount];
  const { turn, apart, hips, fold } = pose;
  const angle = leaning(pose);
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  // Behind the shoulder that we see more of, but not in front of a word that he leans on.
  const side = Math.max(-1, Math.min(1, 4 * turn)) * (1 - 3.1 * fold);
  const across = (1 - Math.abs(turn)) * side;
  // It swings away from him.
  const slant = worn.slant - 0.45 * pose.swing;
  const [aside, down] = [Math.sin(slant) * turn + 0.42 * across, Math.cos(slant)];
  const x = worn.x * turn - worn.across * across + 7 * fold;
  const y = worn.y + pose.bounce - HIPS;
  const hangs = Math.atan2(aside, -down) + angle;
  const over = pose.standLean - hangs;
  const at = {
    x: mix(hips + x * cos - y * sin, pose.standX, apart),
    y: mix(HIPS + dropOf(pose) + x * sin + y * cos, pose.standY, apart),
    lean: hangs + Math.atan2(Math.sin(over), Math.cos(over)) * apart,
    long: mix(Math.hypot(aside, down), 1, apart),
  };
  // When he sits or bends his knees its tip touches the ground, and pushes it up.
  const tip = at.y - Math.cos(at.lean) * worn.long * at.long;
  const deep = 1.5 * Math.log1p(Math.exp((tip + 2.5) / 1.5));
  return { ...at, y: at.y - deep * Math.min(1, 5 * (1 - apart)) };
}

/** How much lower than standing straight his body is. */
export function dropOf(pose: Pose): number {
  const { crouch, stride, walking, clock, sink, sit, astride, hop, buried, floored } = pose;
  const bob = bobOf(stride, walking) + Math.sin(clock * 2.4) * 0.4;
  const seated = sit * SEAT + astride * SADDLE + floored * GROUND_SEAT;
  return crouch * 7 - bob + sink + seated - hop + buried;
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
const LEG = 22.9;
/** The last bit of it that he stretches, and closer than this his foot is at his hip. */
const SOFT = 0.8;
const NEAR = 11;
/** How far each of his legs is from the middle, when he is turned to us. */
const HIP = 3.3;
/** How much lower he is when he sits, and how far his feet hang down then. */
const SEAT = 23;
const DANGLE = 17;
/** The same on the ground, and how far ahead of him his heels are there. */
const GROUND_SEAT = 23.2;
const LEGS_OUT = 19.5;
/** On his broom, and how far behind him his feet are there: he pulls them up. */
const SADDLE = 24.4;
const TRAILS = { down: 16.5, front: -4, back: -8.5 };
/** What he turns around in a flip. */
const MIDDLE = -40;
/** Lying on his belly, that is so much lower, and he has turned that far. */
const LIES_LOWER = 32;
const LIES_TURNED = 1.5;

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
  const { tuck, turn, perch, climbed, sit, astride, clock, floored } = pose;
  const step = stanceOf(pose, front);
  // Sitting down, he swings his legs.
  const dangle = Math.sin(clock * 2.7 + (front ? 0 : 2)) * sit;
  const climbs = 0.5 + 0.5 * Math.sin(climbed + (front ? 0 : Math.PI));
  const [slip, lift] = front ? [pose.frontSlip, pose.frontLift] : [pose.backSlip, pose.backLift];
  if (astride > 0) {
    const free = footOf({ ...pose, astride: 0 }, front);
    const swings = Math.sin(clock * 5.2 + (front ? 0 : 1.3));
    const back = (front ? TRAILS.front : TRAILS.back) + 1.4 * swings;
    return {
      x: mix(free.x, back * turn + (front ? 1 : -1) * 4 * (1 - Math.abs(turn)), astride),
      raised: mix(free.raised, 0.9 * swings - TRAILS.down, astride),
      pitch: mix(free.pitch, -0.62, astride),
    };
  }
  const free = {
    x: mix(step.x + slip, 7 * turn, perch) + dangle * 1.6,
    raised:
      mix(step.raised + lift + tuck * (front ? 11 : 5), 3 + 11 * climbs, perch) +
      pose.hop -
      pose.buried -
      sit * (DANGLE + dangle * 1.5),
    // His toes point down when he pushes off, and hang when he pulls his legs up.
    pitch: mix(
      step.pitch - (tuck < 0 ? -1.7 * tuck : tuck * (front ? 0.25 : 0.6)),
      0,
      Math.max(perch, sit),
    ),
  };
  if (floored === 0) return free;
  // His toes are up then.
  const out = LEGS_OUT * turn + (front ? 1 : -1) * (1.2 + 5 * (1 - Math.abs(turn)));
  return {
    x: mix(free.x, out, floored),
    raised: free.raised,
    pitch: mix(free.pitch, 1.2, floored),
  };
}

/**
 * The elbow from the side: `side` is 1 when he faces right. It is always on the
 * same side of his arm, which is straight if it has to reach far.
 */
function elbowOf(from: Spot, to: Spot, side: number, arm = ARM): [number, number] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const flat = Math.hypot(dx, dy);
  const out = Math.sqrt(Math.max(0, (arm / 2) ** 2 - (flat / 2) ** 2));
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
function elbowTo(
  from: Spot,
  to: Spot,
  pole: readonly [number, number, number],
  arm = ARM,
): [number, number] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const flat = Math.hypot(dx, dy);
  const long = Math.max(flat, arm * STRETCHED);
  const near = Math.sqrt(long ** 2 - flat ** 2);
  const along = (dx * pole[0] + dy * pole[1] + near * pole[2]) / long ** 2;
  const [x, y, z] = [pole[0] - along * dx, pole[1] - along * dy, pole[2] - along * near];
  const out = Math.sqrt(Math.max(0, (arm / 2) ** 2 - (long / 2) ** 2)) / (Math.hypot(x, y, z) || 1);
  return [from[0] + dx / 2 + x * out, from[1] + dy / 2 + y * out];
}

/**
 * His knee, which is always ahead of his leg: his thigh and his shin stay as long as they are.
 * Turned to us it comes towards us, and a bit to its own side.
 */
function kneeOf(
  { turn, sit, perch }: Pose,
  [from, hips]: Spot,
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
const BUCKLE_AT = 0.6;
const BUCKLE = '#fff2c9';

/** How long his arms are, and how much further he gets with his shoulders. */
export const ARM = 31;
export const SHRUG = 4.5;
/** Closer than this to his shoulder, it doesn't matter where exactly his hand is. */
const CLOSE = 13;
/** How much of that he uses when his hands are close to him: the rest is his bent elbow. */
const STRETCHED = 0.86;

/**
 * Everything that sticks out in front of him is at x times `turn`. That makes
 * it come around in front of him when he turns, instead of flipping over.
 */
export function drawMan(
  ctx: CanvasRenderingContext2D,
  outfit: Outfit,
  pose: Pose,
  hat: Point & { angle: number; flop: number; bob: number; worn: boolean; spin?: Spin },
  {
    soles = [null, null],
    behind: beyondHim,
    between,
    carries,
    hangs: hanging,
    grips = [null, null],
    under = false,
    past = 0,
    clasped = 0,
    bare = [null, null],
    rider,
    mouth,
    barrel,
  }: {
    /** The paint under the foot in front, and under the other one. */
    soles?: readonly [string | null, string | null];
    /** Draws what he has over his shoulder, what is in his hands, and who sits on his hat. */
    behind?: () => void;
    carries?: () => void;
    /** Draws what he sits on: between his legs. */
    between?: () => void;
    /** Draws what hangs from his other hand, in front of that arm. */
    hangs?: () => void;
    /** What his far hand and the other one are around. */
    grips?: readonly [Grip | null, Grip | null];
    /** His far hand is behind what he carries. */
    under?: boolean;
    /** How much his far arm is behind him, whatever it does there: 1 is all of it. */
    past?: number;
    /** How much his hands are folded. */
    clasped?: number;
    /** What is empty of his far and his near hand, although he keeps it somewhere. */
    bare?: readonly [Bare, Bare];
    rider?: () => void;
    /** Draws what he has in his mouth, or on his nose. */
    mouth?: () => void;
    /** Draws what comes out of the launcher: from its end, which points that way. */
    barrel?: (angle: number) => void;
  } = {},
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
  const pack = outfit.mount ? mountAt(pose, outfit.mount) : null;
  const angle = mix(lift, upright, apart) + pose.swing * onBack;
  const [ahead, high] = [Math.cos(angle) * turn, Math.sin(angle)];
  const end = {
    x: mix(back.x * turn, pose.standX, apart),
    // On the ground its lower end is in his way.
    y: mix(back.y, pose.standY - drop, apart) + (pose.bounce - 9 * pose.floored) * onBack,
  };
  /** A spot on the launcher: this far from its back end, and this far below its middle. */
  const on = (along: number, below: number): [number, number] => [
    end.x + ahead * along + high * below * turn,
    end.y - high * along + Math.cos(angle) * below,
  ];
  const launcher = () => {
    const [from, to] = [on(0, 0), on(BARREL, 0)];
    const open = Math.sqrt(1 - turn ** 2) * Math.abs(Math.cos(angle));
    drawLauncher(ctx, outfit, from, to, open);
    if (!barrel) return;
    ctx.save();
    ctx.translate(...to);
    barrel(Math.atan2(to[1] - from[1], to[0] - from[0]));
    ctx.restore();
  };
  // Wherever his body is, his hands stay on what he holds.
  const holds = (x: number, y: number): [number, number] => {
    const [dx, dy] = [x - pose.hips, y - drop - HIPS];
    const back = -leaning(pose);
    return [
      dx * Math.cos(back) - dy * Math.sin(back),
      dx * Math.sin(back) + dy * Math.cos(back) + HIPS,
    ];
  };
  const onPack = (along: number) =>
    holds(
      pack!.x + Math.sin(pack!.lean) * along * pack!.long,
      pack!.y - Math.cos(pack!.lean) * along * pack!.long,
    );
  // The strap goes from one end of the launcher around him to the other. It hangs loose
  // when he holds the launcher or has put it down, and is tight around his chest when
  // that is on his back. There, it goes from his hip over his shoulder.
  const [low, top] = pack
    ? [onPack(STRAPPED[1]), onPack(STRAPPED[0])]
    : bow
      ? quiverEnds(turn)
      : [on(9, 3), on(mix(38, 45, sling), 3)];
  const loop = on(18, 15);
  const slack = [
    mix(mix(-13, 1, shoulder) * turn + pose.strapX * 1.6, loop[0], apart),
    mix(mix(-55, -22, shoulder) + pose.strapY * 1.6, loop[1], apart),
  ] as const;
  const toUs = Math.sqrt(1 - turn ** 2);
  const wrapped = bow || pack ? 1 : sling * (1 - apart);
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
  const toFront = 1 - Math.abs(turn);
  const facing = 10 * toFront;
  const swings = [armOf(pose.stride, walking), armOf(pose.stride + Math.PI, walking)] as const;
  // His shoulders go along with his arms: the one on the far side, and the one closer to us.
  const farSide: Spot = [(1.5 + 1.4 * swings[0].swing) * turn - facing * 0.8, -48];
  const nearSide: Spot = [(-0.5 + 1.4 * swings[1].swing) * turn + facing * 0.8, -47];
  const loose = (side: number): [number, number] => {
    const [arm, from] = side === 1 ? [swings[0], farSide] : [swings[1], nearSide];
    const hangs: Spot = [from[0] + arm.ahead * turn - side * 0.35 * facing, from[1] + arm.down];
    const much = Math.min(1, Math.abs(pose.fling));
    const way = pose.fling * (pose.fling < 0 ? 1 : 2.2 + 0.25 * side);
    const flung: Spot = [
      (2 * side + 24 * Math.sin(way)) * turn - side * (facing + 9 * much * toFront),
      -48 + 24 * Math.cos(way),
    ];
    // Sitting, it lies on his thigh.
    const lies: Spot = [1.5 * turn - 8.5 * side, HIPS + 1.5];
    return spot(spot(hangs, flung, much), lies, pose.sit);
  };
  // Pointing up, he can hold it further from its end.
  const held = on(mix(13 + 11 * Math.sin(lift) ** 2, 40, shoulder), mix(-4, 4, shoulder));
  const grip = spot(held, loose(1), free);
  const brim = holds(hat.x + 5 * turn, hat.y + 1);
  // Round and round, when he is about to fall over.
  const round = clock * 15;
  const busy: [number, number] = [
    mix(mix(grip[0], (Math.cos(round) * 12 - 17) * turn, flail), brim[0], reach),
    mix(mix(grip[1], Math.sin(round) * 14 - 54, flail), brim[1], reach),
  ];
  // His arm goes up to wave from the side, and then only his forearm swings.
  const raising = wave * wave * (3 - 2 * wave);
  const jointAt = (from: Spot, angle: number): Spot => [
    from[0] - (Math.sin(angle) * ARM) / 2,
    from[1] + (Math.cos(angle) * ARM) / 2,
  ];
  const lifted = mix(1.72, 2.25, pose.high) - 0.07 * pose.swings;
  const waveElbow = jointAt(farSide, mix(0.3, lifted, raising));
  // It never gets in front of his face.
  const forearm = mix(0.45, Math.PI - 0.4, raising) - pose.swings * 0.44;
  const waves = Math.min(1, 3 * raising);
  const hand = spot(
    spot(spot(busy, [6.5, -43 - drop * 0.2], fold), holds(pose.holdAX, pose.holdAY), pose.gripA),
    jointAt(waveElbow, forearm),
    waves,
  );
  // The nearer arm holds the side of the launcher that is closest to him.
  const steep = Math.min(1, Math.max(0, (lift - 0.6) / 0.4)) * (1 - shoulder);
  const wild: [number, number] = [(15 - Math.cos(round) * 12) * turn, -55 - Math.sin(round) * 14];
  const near = spot(on(mix(3, 28, shoulder), 4 - 8 * steep), spot(loose(-1), wild, flail), free);
  const own = spot(spot(near, [-6.5, -40], fold), holds(pose.holdBX, pose.holdBY), pose.gripB);
  // How much each of them just hangs there. They look a bit shorter then.
  const hangs = free * (1 - flail) * (1 - fold) * (1 - 0.6 * pose.sit);
  const farHangs = hangs * (1 - reach) * (1 - pose.gripA) * (1 - waves);
  const nearHangs = hangs * (1 - pose.gripB);
  const seen = (hanging: number) => mix(ARM, HANGING, hanging);
  // His fingers are around the launcher, around the brim of his hat, or just there.
  const clasps = pack || bow ? 0 : (1 - free) * (1 - flail) * (1 - fold);
  const tube = { angle: Math.atan2(-high, ahead), side: turn < 0 ? 1 : -1, thick: 6 };
  const farHeld = clasps * (1 - reach) * (1 - waves) * (1 - pose.gripA);
  const nearHeld = clasps * (1 - pose.gripB);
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
  if (pose.flip !== 0 || pose.flat > 0) {
    ctx.translate(0, MIDDLE + LIES_LOWER * pose.flat);
    ctx.rotate(pose.flip + LIES_TURNED * pose.flat * turn);
    ctx.translate(0, -MIDDLE);
  }

  beyondHim?.();
  const alone = apart > 0.002;
  /** The strap of what he rides on is around him until he takes that off. */
  const tight = pack ? Math.max(0, 1 - apart / 0.4) : 1;
  const strapOn = (inFront: boolean) => {
    if (tight === 0) return;
    ctx.save();
    ctx.globalAlpha *= tight;
    strap(inFront);
    ctx.restore();
  };
  if (pack) {
    lean();
    strapOn(false);
    ctx.restore();
    // He swings it past behind his legs, and it doesn't lean along with him then.
    if (apart < 1) {
      ctx.save();
      ctx.translate(0, pivot);
      ctx.rotate(-pose.tilt * apart);
      ctx.translate(pack.x, pack.y - pivot);
      const loose = Math.min(1, Math.max(0, (apart - 0.2) / 0.5));
      drawPack(ctx, outfit, { ...pack, power: pose.standPower * apart, clock, loose });
      ctx.restore();
    }
    // Once it stands there it is drawn by itself (see drawLeft).
  } else if (alone && apart < 1) {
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
  if (outfit.cape) {
    lean();
    drawCape(ctx, outfit.cape, pose);
    ctx.restore();
  }
  const hips = HIPS + drop;
  // From the side, the leg and the arm that are further away are in the shade.
  const shaded = Math.abs(turn);
  const inShade = (part: number, color: string, wide: number, ...spots: Spot[]) => {
    ctx.save();
    ctx.globalAlpha *= part * shaded;
    limb(ctx, color, wide, ...spots);
    ctx.restore();
  };
  for (const front of [false, true]) {
    if (front) between?.();
    const foot = footOf(pose, front);
    const sole = (front ? pose.frontFoot : pose.backFoot) - foot.raised;
    // Turned to us, his legs are next to each other.
    const hip: Spot = [pose.hips + (front ? 1 : -1) * HIP * toFront, hips];
    // The end of it that is on the ground stays there while the rest of it comes up.
    const [cos, sin] = [Math.cos(foot.pitch), Math.sin(foot.pitch)];
    const end = foot.pitch > 0 ? HEEL : TOES;
    const part = (at: number, up: number): [number, number] => [
      foot.x + (end + (at - end) * cos - up * sin) * turn,
      sole - 2.9 - (at - end) * sin - up * cos,
    ];
    const [heel, toes, ankle] = [part(HEEL, 0), part(TOES, 0), part(0, -ANKLE - 2.9)];
    const knee = kneeOf(pose, hip, ankle, foot.x, front ? 1 : -1);
    const thigh: Spot = [(hip[0] + knee[0]) / 2, (hips + knee[1]) / 2];
    if (front) limb(ctx, outfit.shade.pants, 7.8, thigh, knee, ankle);
    limb(ctx, outfit.pants, 6.5, hip, knee, ankle);
    limb(ctx, outfit.pants, 7.6, hip, thigh);
    if (!front) inShade(0.62, outfit.shade.pants, 6.6, hip, knee, ankle);
    if (front) limb(ctx, outfit.shade.shoes, 6.8, heel, toes);
    limb(ctx, outfit.shoes, 5.8, heel, toes);
    if (!front) inShade(0.5, outfit.shade.shoes, 5.9, heel, toes);
    if (outfit.bones) {
      drawBone(ctx, outfit.bones, hip, knee);
      drawBone(ctx, outfit.bones, knee, ankle);
      if (!front) inShade(0.45, outfit.shade.pants, 6.6, hip, knee, ankle);
    }
    const paint = soles[front ? 0 : 1];
    if (paint) limb(ctx, paint, 1.7, part(HEEL - 1, -2.3), part(TOES + 1, -2.3));
  }

  // His pants go all the way around his hips.
  const wide = 1 + HIP * toFront;
  limb(ctx, outfit.pants, 9.4, [pose.hips - wide, hips - 1], [pose.hips + wide, hips - 1]);

  // From the side, his elbows point behind him.
  const sideways = Math.min(1, Math.max(0, (Math.abs(turn) - 0.35) / 0.4));
  // Turned to us, his arm comes towards us when his hand is in front of him, and his elbow
  // hangs down on its `own` side (-1 is the left).
  const elbowOn = (from: Spot, to: Spot, own: number, arm: number) =>
    spot(
      elbowTo(from, to, [0.5 * own, 1, -0.3], arm),
      elbowOf(from, to, turn < 0 ? -1 : 1, arm),
      sideways,
    );
  const farArm = shoulderOf(farSide, hand);
  // With his hand at his hat, his elbow is behind him.
  const raised = reach * (1 - pose.gripA);
  let elbow = spot(
    spot(
      spot(
        elbowOn(farArm, hand, -1, seen(farHangs)),
        elbowTo(farArm, hand, [-turn, 0.4, 0]),
        raised,
      ),
      [-11.5, -39],
      fold * (1 - pose.gripA),
    ),
    waveElbow,
    waves,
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
  // Just hanging there, this arm is on the other side of him.
  const beyond = Math.max(sideways * farHangs, past);
  const farArmIs = (behindHim: boolean) => {
    const seenThere = behindHim ? 1 : 1 - beyond;
    if (seenThere === 0 || (behindHim && beyond === 0)) return;
    ctx.save();
    ctx.globalAlpha *= seenThere;
    drawArm(ctx, outfit, farArm, elbow, hand);
    inShade(0.5 * beyond, outfit.shade.shirt, 5.6, farArm, elbow, hand);
    farHand();
    ctx.restore();
  };
  const [farGrip, nearGrip] = grips;
  const closes = (part: number, { firm = 1 }: Grip) =>
    firm * smooth(Math.min(1, Math.max(0, (part - 0.68) / 0.28)));
  /** Where his thumb is: ahead of him, or on the inside when he is turned to us. */
  const thumbs = (inside: number) => mix(inside, turn < 0 ? -1 : 1, sideways);
  const farHand = () => {
    ctx.fillStyle = SKIN;
    circle(ctx, ...hand, 3.3);
    const edge = { angle: hat.angle + (turn < 0 ? Math.PI : 0), side: tube.side };
    drawFist(ctx, hand, tube, 0, closes(farHeld, tube));
    drawFist(ctx, hand, edge, leaning(pose), closes(reach * (1 - pose.gripA), edge));
    if (farGrip) drawFist(ctx, hand, farGrip, leaning(pose), closes(pose.gripA, farGrip));
    if (bare[0] === 'fist') {
      drawFist(ctx, hand, fistOf(elbow, hand, 1), 0, closes(pose.gripA, tube));
    }
    if (bow) {
      const onArrow = gripOnArrow(bow.strung ? tilt : bow.arrowTilt, turn, bow);
      drawFist(ctx, hand, onArrow, 0, bow.firm);
    }
    const { finger } = pose;
    const busy = Math.max(
      bare[0] === null ? pose.gripA : 0,
      closes(farHeld, tube),
      bow?.firm ?? 0,
      bare[0] === 'fist' ? closes(pose.gripA, tube) : 0,
      reach,
      waves,
      finger,
    );
    drawLooseHand(ctx, points(elbow, hand, pose.gripA, bare[0]), hand, thumbs(1), 1 - busy);
  };
  /** Which way an empty hand points: like his forearm, or down along his leg. */
  const points = (from: Spot, at: Spot, held: number, to: Bare) => {
    const along = Math.atan2(at[1] - from[1], at[0] - from[0]) - Math.PI / 2;
    return typeof to === 'number' ? mix(along, to - leaning(pose), held) : along;
  };

  lean();
  farArmIs(true);
  // His neck, in the shade of his chin.
  limb(ctx, SKIN_SHADE, 6.4, [0, -48], [0, -58]);
  limb(ctx, outfit.shirt, 15, [0, -33], [0, -45]);
  if (outfit.checks) drawChecks(ctx, outfit.checks, turn);
  if (outfit.bands) drawStripes(ctx, outfit.bands);
  if (outfit.bones) drawRibs(ctx, outfit.bones, turn);
  if (!behind && !pack) launcher();
  if (pack || !alone || bow) strapOn(true);
  // Seen from the front, his scarf hangs down behind his arms.
  if (outfit.scarf) drawScarfEnd(ctx, outfit.scarf, pose);
  farArmIs(false);
  if (bow?.behind) {
    if (!bow.inside) arrow();
    farHand();
  }

  drawFace(ctx, pose, outfit);
  mouth?.();
  if (outfit.cape) drawClasp(ctx, outfit.cape, turn);
  if (outfit.scarf) {
    limb(ctx, outfit.scarf.shade, 6, [-6, -52.9], [6, -52.9]);
    limb(ctx, outfit.scarf.wool, 5, [-6, -53.5], [6, -53.5]);
  }

  if (carries) {
    // That doesn't lean over with him.
    ctx.restore();
    carries();
    lean();
  }
  const nearArm = shoulderOf(nearSide, trigger);
  const bent = spot(
    elbowOn(nearArm, trigger, 1, seen(nearHangs)),
    [11.5, -38],
    fold * (1 - pose.gripB),
  );
  drawArm(ctx, outfit, nearArm, bent, trigger);
  if (hanging) {
    ctx.restore();
    hanging();
    lean();
  }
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
  // It turns to us along with his face.
  drawHat(ctx, outfit, hat.flop, hat.worn ? turn * (1 - wave) : undefined, hat.bob, hat.spin);
  rider?.();
  ctx.restore();
  if (!hat.worn) {
    ctx.save();
    ctx.translate(0, pivot);
    ctx.rotate(pose.tilt);
    ctx.translate(0, -pivot);
  }
  lean();

  const aims = Math.atan2(hand[0] - elbow[0], elbow[1] - hand[1]) * (1 - pose.hushed);
  const long = 7.5 * pose.finger;
  const tip: Spot = [hand[0] + Math.sin(aims) * long, hand[1] - Math.cos(aims) * long];
  if (pose.finger > 0.05) {
    // In front of his face, it needs an edge to be seen.
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, HEAD.y, HEAD.wide, HEAD.high, 0, 0, Math.PI * 2);
    ctx.clip();
    limb(ctx, SKIN_SHADE, 3.8, hand, tip);
    circle(ctx, ...hand, 4);
    ctx.restore();
  }
  if (!under && !bow?.behind && beyond < 1) {
    ctx.save();
    ctx.globalAlpha *= 1 - beyond;
    farHand();
    ctx.restore();
  }
  ctx.fillStyle = SKIN;
  circle(ctx, ...trigger, 3.4);
  drawFist(ctx, trigger, tube, 0, closes(nearHeld, tube));
  if (nearGrip) drawFist(ctx, trigger, nearGrip, leaning(pose), closes(pose.gripB, nearGrip));
  const onBow = stowed ? stowed.grip.firm! : 0;
  if (stowed) drawFist(ctx, trigger, stowed.grip, 0, onBow);
  const nearFist = bare[1] === 'fist' ? closes(pose.gripB, tube) : 0;
  drawFist(ctx, trigger, fistOf(bent, trigger, -1), 0, nearFist);
  const busyNear = Math.max(
    bare[1] === null ? pose.gripB : 0,
    closes(nearHeld, tube),
    nearFist,
    onBow,
  );
  drawLooseHand(ctx, points(bent, trigger, pose.gripB, bare[1]), trigger, thumbs(-1), 1 - busyNear);
  if (clasped > 0) drawClasped(ctx, spot(hand, trigger, 0.5), turn < 0 ? -1 : 1, clasped);
  if (raising > 0.3) {
    drawOpenHand(ctx, hand, Math.PI - forearm + (pose.swings - pose.wrist) * 0.5, raising);
  }
  if (pose.finger > 0.05) limb(ctx, SKIN, 2.3, hand, tip);
  ctx.restore();
  ctx.restore();
}

/** What one of his hands is around, like the handle of something. */
export interface Grip {
  /** Which way that goes. */
  angle: number;
  /** To which side of it the back of his hand is: to the left of that way (1), or to the right. */
  side: number;
  /** How thick it is, and how much of it is there already. */
  thick?: number;
  firm?: number;
}

/** An empty hand that he keeps somewhere: his fingers go on along his arm, or at this angle. */
export type Bare = 'along' | 'fist' | number | null;

/** A fist at the end of his arm, with his thumb on that side of it (1 is the right). */
function fistOf(elbow: Spot, hand: Spot, thumb: number): Grip {
  const along = Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]);
  return { angle: along + (thumb * Math.PI) / 2, side: thumb, thick: 0.6 };
}

/** His fingers are around it, next to each other, with his thumb ahead of them. */
export function drawFist(
  ctx: CanvasRenderingContext2D,
  at: Spot,
  { angle, side, thick = 3 }: Grip,
  lean: number,
  closed: number,
): void {
  if (closed === 0) return;
  ctx.save();
  ctx.translate(...(at as [number, number]));
  ctx.rotate(angle - lean);
  ctx.scale(1, side);
  // The back of his hand, his fingers over what he holds, and his thumb.
  const over = mix(-1, thick / 2 + 1.1, closed);
  const fingers = [-2.9, -1, 0.9, 2.8].map((along): Spot[] => [
    [along, -1.7],
    [along + 0.25, over],
  ]);
  const thumb: Spot[] = [
    [2.4, -2.2],
    [mix(3.4, 4.5, closed), mix(-2, -0.7, closed)],
  ];
  limb(ctx, SKIN_SHADE, 5.4, [-1.6, -1.6], [1.6, -1.6]);
  for (const spots of fingers) limb(ctx, SKIN_SHADE, 3.1, ...spots);
  limb(ctx, SKIN_SHADE, 3.1, ...thumb);
  limb(ctx, SKIN, 4.4, [-1.6, -1.6], [1.6, -1.6]);
  for (const spots of fingers) {
    limb(ctx, SKIN_SHADE, 2.5, ...spots);
    limb(ctx, SKIN, 1.8, ...spots);
  }
  limb(ctx, SKIN, 2.1, ...thumb);
  ctx.restore();
}

/**
 * A hand with nothing in it: his fingers next to each other and bent a bit, with his thumb to one
 * side (-1 is the left). At an `angle` of 0 they point down.
 */
function drawLooseHand(
  ctx: CanvasRenderingContext2D,
  angle: number,
  at: Spot,
  thumb: number,
  much: number,
): void {
  if (much < 0.05) return;
  ctx.save();
  ctx.translate(...(at as [number, number]));
  ctx.rotate(angle);
  const curls = 1.5 * thumb;
  const fingers = [-2.3, -0.8, 0.75, 2.2].map((aside, index): Spot[] => {
    const long = [4.9, 5.9, 6, 5][index]! * much;
    return [
      [aside, 0.6],
      [aside * 0.94 + curls * 0.25 * much, long * 0.62],
      [aside * 0.82 + curls * much, long],
    ];
  });
  for (const spots of fingers) limb(ctx, SKIN_SHADE, 2.5, ...spots);
  for (const spots of fingers) limb(ctx, SKIN, 1.75, ...spots);
  const points: Spot[] = [
    [2 * thumb, -0.6],
    [mix(2, 4, much) * thumb, mix(-0.6, 2.9, much)],
  ];
  limb(ctx, SKIN_SHADE, 2.7, ...points);
  limb(ctx, SKIN, 2.1, ...points);
  ctx.fillStyle = SKIN;
  circle(ctx, 0, -0.2, 3);
  ctx.restore();
}

/** Both of his hands folded, from the side: the fingers of one between those of the other. */
function drawClasped(ctx: CanvasRenderingContext2D, at: Spot, ahead: number, closed: number): void {
  ctx.save();
  ctx.translate(...(at as [number, number]));
  ctx.scale(ahead * closed, closed);
  ctx.rotate(-0.35);
  const rows = [-3.1, -1.05, 1, 3];
  // The fingertips of his other hand, from behind.
  for (const y of rows) limb(ctx, SKIN_SHADE, 2.5, [2.6, y - 0.7], [5, y - 1]);
  for (const y of rows) limb(ctx, SKIN, 1.7, [2.6, y - 0.7], [5, y - 1]);
  limb(ctx, SKIN_SHADE, 7.4, [-1.4, -0.4], [-1.2, 0.7]);
  limb(ctx, SKIN, 6.6, [-1.4, -0.4], [-1.2, 0.7]);
  for (const y of rows) {
    const across: Spot[] = [
      [-0.6, y + 0.3],
      [3.6, y + 0.1],
    ];
    limb(ctx, SKIN_SHADE, 2.6, ...across);
    limb(ctx, SKIN, 1.8, ...across);
  }
  // One thumb over the other.
  limb(ctx, SKIN_SHADE, 2.8, [-1.6, -3.6], [2.7, -5]);
  limb(ctx, SKIN, 2.1, [-1.6, -3.6], [2.7, -5]);
  ctx.restore();
}

/** All of his fingers out, with his thumb towards him. At an `angle` of 0 they point up. */
function drawOpenHand(ctx: CanvasRenderingContext2D, at: Spot, angle: number, open: number): void {
  ctx.save();
  ctx.translate(...(at as [number, number]));
  ctx.rotate(-angle);
  const long = 1 - (1 - open) / 0.7;
  const tip = (spread: number, far: number): Spot => [
    Math.sin(spread) * far * long,
    -Math.cos(spread) * far * long,
  ];
  for (const spread of [-0.56, -0.19, 0.19, 0.56]) {
    limb(ctx, SKIN, 2.1, tip(spread, 2), tip(spread, 7.2 - 2.2 * spread ** 2));
  }
  limb(ctx, SKIN, 2.2, tip(1.3, 1.5), tip(1.3, 5.2));
  ctx.restore();
}

/** The lines across the front of his shirt. They turn along with him. */
function drawChecks(ctx: CanvasRenderingContext2D, color: string, turn: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-7.5, -52.5, 15, 27, 7.5);
  ctx.clip();
  ctx.globalAlpha *= 0.6;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (const y of [-47.5, -41, -34.5, -28]) {
    ctx.moveTo(-8, y);
    ctx.lineTo(8, y);
  }
  // As if they went around him.
  for (let i = 0; i < 8; i++) {
    const around = (i / 8) * Math.PI * 2 + 0.4 + 1.2 * turn;
    if (Math.cos(around) < 0.1) continue;
    const x = Math.sin(around) * 7.6;
    ctx.moveTo(x, -53);
    ctx.lineTo(x, -25);
  }
  ctx.stroke();
  ctx.restore();
}

/** The lines around a sleeve. */
function drawCuffs(
  ctx: CanvasRenderingContext2D,
  color: string,
  from: Spot,
  to: Spot,
  wide: number,
): void {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy) || 1;
  const [acrossX, acrossY] = [(-dy / long) * 2.6, (dx / long) * 2.6];
  ctx.save();
  ctx.globalAlpha *= wide > 2 ? 1 : 0.6;
  ctx.strokeStyle = color;
  ctx.lineCap = 'butt';
  ctx.lineWidth = wide;
  for (const part of [0.3, 0.72]) {
    const [x, y] = [from[0] + dx * part, from[1] + dy * part];
    ctx.beginPath();
    ctx.moveTo(x - acrossX, y - acrossY);
    ctx.lineTo(x + acrossX, y + acrossY);
    ctx.stroke();
  }
  ctx.restore();
}

/** A sleeve. The shade along it starts below his shoulder, where it comes out of his shirt. */
function drawArm(
  ctx: CanvasRenderingContext2D,
  { shirt, shade, checks, bands, bones }: Outfit,
  shoulder: [number, number],
  elbow: [number, number],
  hand: [number, number],
): void {
  const from = (axis: 0 | 1) => mix(shoulder[axis], elbow[axis], 0.45);
  limb(ctx, shade.shirt, 7, [from(0), from(1)], elbow, hand);
  limb(ctx, shirt, 5.5, shoulder, elbow, hand);
  if (bones) {
    drawBone(ctx, bones, shoulder, elbow);
    drawBone(ctx, bones, elbow, hand);
  }
  const lines = checks ?? bands;
  if (!lines) return;
  const wide = bands ? 2.1 : 1.5;
  drawCuffs(ctx, lines, shoulder, elbow, wide);
  drawCuffs(ctx, lines, elbow, hand, wide);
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
function drawFace(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  { patch, fangs }: Pick<Outfit, 'patch' | 'fangs'>,
): void {
  const turned = pose.turn * (1 - pose.wave);
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.ellipse(0, HEAD.y, HEAD.wide, HEAD.high, 0, 0, Math.PI * 2);
  ctx.fill();
  drawHair(ctx, turned);
  if (pose.puff > 0.03) drawCheeks(ctx, pose.puff, turned);
  for (const side of [-1, 1]) drawEye(ctx, pose, side, turned);
  if (patch) drawPatch(ctx, patch, turned, HEAD.y);
  drawMouth(ctx, pose, 2.6 * turned, fangs);
}

/** They stick out at the sides of his head, the most where we can see all of one. */
function drawCheeks(ctx: CanvasRenderingContext2D, puff: number, turned: number): void {
  for (const side of [-1, 1]) {
    // The one that he turns away from us is on the edge of his face.
    const near = (1 + side * turned) / 2;
    const x = side * mix(6.6, 8, near) + 1.5 * turned;
    const far = mix(3.4, 5, puff);
    const y = HEAD.y + 7;
    ctx.fillStyle = SKIN;
    circle(ctx, x, y, far);
    ctx.globalAlpha = Math.min(1, puff) * 0.55;
    ctx.fillStyle = '#ff9d8a';
    circle(ctx, x - side * 0.4, y + 0.2, far * 0.62);
    ctx.globalAlpha = 1;
  }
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

function drawMouth(ctx: CanvasRenderingContext2D, pose: Pose, x: number, fangs = false): void {
  const { open, wide, smile } = pose;
  const half = 3.9 * wide;
  // Shocked, it is a bit lower: his eyes are wide open then.
  const corners = HEAD.y + 8.2 - smile * 0.5 + Math.max(0, -smile) * open;
  // Laughing, his upper lip is straight.
  const laughs = Math.max(0, smile) * open;
  const upper = smile * 3 - laughs * 2.2 - open * 2;
  ctx.beginPath();
  ctx.moveTo(x - half, corners);
  // The upper lip, and back along the lower one.
  ctx.quadraticCurveTo(x, corners + upper, x + half, corners);
  ctx.quadraticCurveTo(x, corners + smile * 3.5 - laughs * 1.7 + open * 5.5, x - half, corners);
  ctx.closePath();
  ctx.fillStyle = '#7d2a33';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.lineJoin = 'round';
  ctx.stroke();
  if (fangs) drawFangs(ctx, x, corners + upper / 2 + 0.2, half);
  if (pose.teeth < 0.05) return;
  // They come out from under his upper lip, in the middle of it.
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#8d97a6';
  ctx.lineWidth = 0.55;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(x + side * 1.15 - 1.1, corners + upper / 2 + 0.3, 2.2, 3.5 * pose.teeth, 0.7);
    ctx.fill();
    ctx.stroke();
  }
}

/**
 * The launcher when he has left it somewhere: around the middle of its lower
 * end, just as he puts it down. `turn` is the side its strap hangs on, and
 * `power` is above 0 when it flies. A carrot has its leaves there, a broom its bristles, and its
 * tip is ahead.
 */
export function drawLeft(
  ctx: CanvasRenderingContext2D,
  outfit: Outfit,
  { turn, power, lean, clock }: { turn: number; power: number; lean: number; clock: number },
): void {
  if (outfit.mount) return drawPack(ctx, outfit, { lean, power, clock, long: 1, loose: 1 });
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

/**
 * What he rides on with its strap, from its leaves: its tip is where it `lean`s to. The strap
 * hangs down behind it when he doesn't wear it: that is how `loose` it is.
 */
function drawPack(
  ctx: CanvasRenderingContext2D,
  outfit: Outfit,
  look: { lean: number; long: number; power: number; clock: number; loose: number },
): void {
  const { lean, long, power, clock, loose } = look;
  if (loose > 0) {
    const [ahead, up] = [Math.sin(lean), Math.cos(lean)];
    const [flat, steep] = [Math.abs(ahead), Math.abs(up)];
    const at = (along: number): Spot => [ahead * along * long, -up * along * long];
    const middle = at(24);
    // Behind it when it flies, and it flutters then.
    const flutter = 5 * power * Math.sin(clock * 21);
    const loop: Spot = [
      middle[0] + 21 * steep - ahead * 9 * power,
      middle[1] + 6 * steep + (15 + 13 * power + flutter) * flat + up * 9 * power,
    ];
    const [low, top] = [at(STRAPPED[1]), at(STRAPPED[0])];
    ctx.save();
    ctx.globalAlpha *= loose;
    ctx.strokeStyle = outfit.strap;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...(low as [number, number]));
    ctx.quadraticCurveTo(...(loop as [number, number]), ...(top as [number, number]));
    ctx.stroke();
    ctx.fillStyle = BUCKLE;
    circle(ctx, (low[0] + 2 * loop[0] + top[0]) / 4, (low[1] + 2 * loop[1] + top[1]) / 4, 1.9);
    ctx.restore();
  }
  ctx.save();
  ctx.rotate(lean);
  ctx.scale(1, long);
  const flies = { lean, power, clock };
  ctx.translate(0, outfit.mount === 'broom' ? -BROOM : -CARROT);
  ctx.rotate(Math.PI / 2);
  if (outfit.mount === 'broom') drawBroom(ctx, flies);
  else drawCarrot(ctx, outfit, flies);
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
