/**
 * Dan, the sidekick. He is all over the page: when it opens he leans on the word
 * "updates", and after that he makes up his own mind, differently for everyone.
 * He wanders, runs until he trips, jumps between the words, the search box and
 * the cards, climbs up their sides, dances and looks around. Everything gives way
 * under his feet (see ground.ts). When there is something to tell (see tips.ts),
 * he goes there and points at it.
 *
 * On New Year's Day and the Fourth of July he fires real rockets (see
 * fireworks.ts). Now and then a shot knocks his hat off, and he has to go and get
 * it. In the snow he builds snowmen, and looks after them.
 *
 * He stays with the visible part of the page. When what he stands on goes away,
 * he falls, and when he is left behind, he comes back in from the outside.
 *
 * Positions are in px from the upper left corner of the page. What is drawn
 * around him is in his own units (see danLooks.ts), which are `size` px each.
 */

import type { Point } from './fireworks.ts';
import { angleOfFire } from './aim.ts';
import type { Outfit, Pose } from './danLooks.ts';
import type { Row } from './ground.ts';
import { nearestPiece } from './ground.ts';
import type { Ball, Snowballs } from './snowballs.ts';
import { BITS, drawShape, hatFlop, shapeOf } from './snowman.ts';
import type { Bit, Shape } from './snowman.ts';
import { GAMES, hatLift, isPlay, jackAt } from './danPlays.ts';
import type { Play } from './danPlays.ts';
import {
  ARM,
  circle,
  drawHat,
  HIPS,
  drawLeft,
  drawMan,
  dropOf,
  footOf,
  HANG,
  HAT_Y,
  headTop,
  launcherAt,
  OUTFITS,
} from './danLooks.ts';

export type Doing =
  /** Not on the page. */
  | 'away'
  /** Leaning on a word with his arms folded. */
  | 'lounge'
  | 'wave'
  | 'walk'
  | 'stumble'
  | 'jump'
  /** Up the side of something, by his hands from its top, up onto it, or down through the air. */
  | 'climb'
  | 'hang'
  | 'hoist'
  | 'fall'
  | 'aim'
  | 'look'
  | 'dance'
  /** Going to his hat, and putting it back on. */
  | 'fetch'
  | 'pick'
  /** Putting the launcher down, and picking it up again. */
  | 'putdown'
  | 'takeup'
  /** Whistling for it, when it is too far away. */
  | 'call'
  /** Rolling a snowball, lifting it, picking up what fell off a snowman, and giving him something. */
  | 'roll'
  | 'lift'
  | 'stoop'
  | 'dress'
  /** Picking up a handful of snow, and throwing it. */
  | 'scoop'
  | 'throw'
  /** Holding a hat up, for the logo. */
  | 'crown'
  /** Up and over to something with his launcher for a jetpack, and sliding along after a run. */
  | 'fly'
  | 'slide'
  /** At what he has to tell something about. */
  | 'point'
  | Play;

/** The side of something he can climb: -1 is its left side. */
export interface Wall {
  x: number;
  side: number;
  bottom: number;
}

/** The snow on a floor. */
export interface Yard {
  x: number;
  y: number;
  width: number;
  /** How deep it is, on average. */
  depth: number;
  balls: Snowballs;
}

/** Something he can walk on. */
export interface Floor {
  left: number;
  right: number;
  y: number;
  /** How big he is there. */
  size: number;
  row: Row;
  walls: readonly Wall[];
  /** How much he likes to be there: 1 is as usual. */
  charm: number;
  /** Where he can lean against a word: its end, and which way he leans. */
  lean?: { x: number; side: number };
  yard?: Yard | undefined;
  /** There is no edge to sit on. */
  flat?: true;
}

/** Something to tell. */
export interface Errand {
  /** What it is about, to point at. */
  at: Point;
  /** What to stand on for that. Without it, he says it from wherever he is. */
  spot: { floor: Floor; left: number; right: number } | null;
  /** How long he takes to say it. */
  seconds: number;
  /** It can't wait until he is done with something else. */
  prompt: boolean;
  /** Someone is about to press it: he goes on for as long as that. */
  held: boolean;
  /** He has said it. */
  done: () => void;
}

/** What is around him. */
export interface World {
  floors: readonly Floor[];
  /** The part of the page that is visible. */
  view: { top: number; bottom: number };
  /** Somewhere to aim, or null while he may not fire. */
  findTarget: (() => Point) | null;
  /** There is nothing to fire today: he keeps the launcher on his back. */
  quiet?: boolean;
  /** It is snowing. */
  cold?: boolean;
  errand?: Errand | null;
  /** Where a hat is missing on the logo, and what to do once he has put one there. */
  crown?: (Point & { size: number; angle: number; put: () => void }) | null;
  /** How fast the page is being scrolled, in px per second. */
  scrolling?: number;
  /** The mouse, if it has just been moved. */
  pointer?: Point | null;
}

interface Puff extends Point {
  /** Glowing, on its way down. */
  spark?: true;
  vx: number;
  vy: number;
  size: number;
  age: number;
}

interface Hat extends Point {
  angle: number;
  /** Which way the tip of a Santa hat hangs: -1 to 1, with 0 straight up. */
  flop: number;
  /** On his head, on its way down, on the floor, or in his hand on its way back. */
  state: 'on' | 'falling' | 'lying' | 'carried';
}

/** The launcher when he has put it down, and stands anywhere without him. */
interface Stand extends Point {
  size: number;
  /** The side its strap hangs on: 1 is the right. */
  turn: number;
  /** What it stands on, which piece of it, and how high that was. */
  floor: Floor | null;
  key: unknown;
  base: number;
  /** On its own way back to him, on the side of him where he stands. */
  flight: { from: Point; to: Point; side: number; since: number; time: number } | null;
  power: number;
  lean: number;
}

/** What he is working on in the snow. */
type Job =
  | { kind: 'build'; way: number; spot: number; far: number; base: Ball | null; ball: Ball | null }
  /** Putting something back that has come off a snowman. */
  | { kind: 'mend'; head: Ball; bit: Bit; found: boolean }
  | { kind: 'hat'; head: Ball }
  | { kind: 'throw'; way: number; from: number; ball: Ball | null; at: Ball | null }
  | { kind: 'crown'; from: number }
  | { kind: 'tell'; from: number; errand: Errand };

export interface Dan {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly doing: Doing;
  /** Which way he faces: 1 is right. */
  readonly facing: number;
  readonly pose: Readonly<Pose>;
  readonly hat: Readonly<Hat>;
  /** What he is telling right now. */
  readonly telling: Errand | null;
  /** Something of his is flying around, further away from him than `REACH`. */
  readonly scattered: boolean;
  /** Where his launcher is, when it stands by itself. */
  readonly left: Readonly<Point & { size: number }> | null;
  drawLeft(ctx: CanvasRenderingContext2D, outfit: Outfit): void;
  step(seconds: number, world: World): void;
  draw(ctx: CanvasRenderingContext2D, outfit: Outfit): void;
}

/** How fast he walks at most, and from when he may trip. */
const PACE = 72;
const TOO_FAST = 118;
/** How often he trips, per second at that speed, and when he lands on something wobbly. */
const TRIPS = 0.5;
const WOBBLES = 0.12;
/** How fast he gets up to his pace, and slows down again, per second. */
const SPEED_UP = 300;
const SLOW_DOWN = 170;
/** He turns around at up to this speed, and gets to it and stops this quickly, in radians. */
const TURNS = 8.8;
const TURNS_UP = 95;
const LOUNGE_S = 3.2;
const WAVE_S = 2.4;
/** He never goes longer than this without firing, unless he is busy. */
const RESTLESS_S = 6;
const RELOAD_S = 0.5;
/** How he carries the launcher, in radians above level. */
const CARRY = 0.55;
/** He doesn't aim at anything closer to him sideways than this. */
const NEAREST = 90;
/** He bends his knees before a jump, and again when he lands. */
const CROUCH_S = 0.17;
/** How far above the higher floor he gets. */
const JUMP_ABOVE = 24;
const JUMP_GRAVITY = 500;
/** How high he can jump up to, how high if he only has to grab it, and how far across. */
const JUMP_UP = 125;
const LEAP_UP = 300;
const JUMP_ACROSS = 260;
/** And how far down. */
const JUMP_DOWN = 400;
/** Everything this close above or below him is still the same part of the page. */
const AROUND = 120;
/** How fast he climbs, and how far from a wall he is. */
const CLIMB = 128;
const GRIP = 10;
const HOIST_S = 0.72;
const FALL_GRAVITY = 1150;
const FASTEST_FALL = 900;
/** What he stands on may move this far without him falling off. */
const SHIFT = 60;
/** How tall he is with his hat on. */
export const TALL = 90;
/** How far he and what he holds get from his feet: to each side, up and down. */
export const REACH = { side: 80, up: 122, down: 30 };
/** How long a rocket flies: this, and longer the further it goes. */
const FLIGHT_S = 0.75;
const FLIGHT_PER_PX = 1 / 1100;
/** How often a shot knocks his hat off, and how it falls. */
const HAT_LOST = 0.15;
const HAT_GRAVITY = 420;
const HAT_THROW = 130;
/** How far the middle of its brim is off the floor when it lies there. */
const HAT_RESTS = 2.8;
/** Bending down for something, and putting it where it belongs. */
const BEND_S = 0.45;
const PUT_ON_S = 0.6;
const LIFT_S = 1.25;
/** He may be out of view for this long before he takes a shortcut. */
const LOST_S = 1.1;
const PUT_DOWN_S = 0.75;
const TAKE_UP_S = 0.8;
/** How far away he puts the launcher down. */
const BESIDE = 21;
/** It fires up this long before it takes off. */
const WARMS_UP_S = 0.45;
const WHISTLE_S = 0.5;
const DRESS_S = 1;
/** Picking up a handful of snow, and throwing it: when he lets go, as a share of it. */
const SCOOP_S = 0.6;
const THROW_S = 0.85;
const LET_GO = 0.66;
const THROW_SPEED = 430;
const BALL_GRAVITY = 900;
/** How far next to what he points at he stands, and how high his shoulders are. */
export const POINTS_FROM = 64;
const SHOULDERS = 48;
/** Taking out a hat for the logo, how high he holds it, and how far he can toss it. */
const CROWN_S = 0.75;
const HOLDS_UP = 78;
const HOLDS_OUT = 16;
const TOSS = 290;
/** Firing up his jetpack, and how fast he flies. */
const IGNITE_S = 0.55;
const FLYING = 185;
/** How far from what he flies over he stays. */
const CLEAR = 65;
/** Sliding: how fast he has to run for it, and how much room he needs. */
const SLIDES_FROM = 126;
const SLIDE_ROOM = 230;
/** After this long without anyone moving the mouse or scrolling he may doze off. */
const DOZES_S = 12;
/** Snow this deep is enough for a snowman. */
const ENOUGH_SNOW = 4;
/** How fast he rolls a snowball. */
const ROLLING = 44;
/** The page has to have stopped this long before he comes after it. */
const SETTLES_S = 0.3;

/** How quickly a hand goes from one thing to the next, and what is too far to be the same thing. */
const HAND_OVER = 26;
const HAND_JUMP = 5;

const ease = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);

/** Something that gets where it has to be with a smooth start and stop. */
function createSpring(rest: number, stiffness: number) {
  let speed = 0;
  return {
    at: rest,
    /** Be there at once, or where it was at first, and stay there. */
    set(at = rest): number {
      speed = 0;
      this.at = at;
      return at;
    },
    step(target: number, seconds: number): number {
      const off = this.at - target;
      const change = (speed + stiffness * off) * seconds;
      const left = Math.exp(-stiffness * seconds);
      speed = (speed - stiffness * change) * left;
      this.at = target + (off + change) * left;
      return this.at;
    },
  };
}

type Face = Pick<
  Pose,
  'look' | 'gaze' | 'eyes' | 'wink' | 'brows' | 'frown' | 'quirk' | 'open' | 'wide' | 'smile'
>;

const BLINK_S = 0.16;
const CATCHES_FLAKES: Partial<Face> = { look: 0, gaze: 1, open: 0.75, wide: 0.6, brows: 0.5 };
/** What may cross his face when nothing much is going on. */
const WHIMS: Partial<Face>[] = [
  // One eyebrow up.
  { quirk: 1, brows: 0.4, eyes: 0.9 },
  { quirk: -1, brows: 0.4, eyes: 0.9 },
  // Both of them, twice as surprised.
  { brows: 1, eyes: 1.3, open: 0.3, wide: 0.6 },
  // He squints at something.
  { eyes: 0.35, brows: -0.6, frown: 0.5, look: 1 },
  { eyes: 0.35, brows: -0.6, frown: 0.5, look: -1 },
  // A wink at us, and a big grin.
  { wink: 1, look: 0, brows: 0.5, smile: 1.2 },
  { eyes: 0.5, open: 0.6, wide: 1.15, brows: 0.6, smile: 1.1 },
  // A look around, and up at the sky.
  { look: -1, gaze: 0.2 },
  { look: 1, gaze: 0.2 },
  { gaze: 1, brows: 0.7, eyes: 1.1 },
];

export function createDan(
  fire: (from: Point, to: Point, seconds: number) => void,
  random: () => number = Math.random,
): Dan {
  let x = 0;
  let y = 0;
  let size = 1;
  /** What he stands on, if anything, and which piece of it. */
  let here: Floor | null = null;
  let under: unknown;
  let world: World = { floors: [], view: { top: 0, bottom: 0 }, findTarget: null };
  let known: readonly Floor[] = [];
  /** For how long what he stands on has been out of view. */
  let lost = 0;
  let facing = 1;
  let doing: Doing = 'away';
  /** Seconds he has been doing it, and how long he means to. */
  let since = 0;
  let lasts = 0;
  let sinceShot = 0;
  /** Where he is off to, and how fast. */
  let goal = 0;
  let pace = PACE;
  /** How he gets to another floor, once he is at `goal`. */
  let route: {
    kind: 'jump' | 'leap' | 'climb' | 'fly';
    to: Floor;
    key: unknown;
    x: number;
    wall?: Wall;
  } | null = null;
  let jump = { from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, peak: 0, up: 0, time: 0, gravity: 0 };
  let flight = { from: { x: 0, y: 0 }, top: 0, time: 1, vx: 0, vy: 0 };
  /** What his hands are on when he hangs. */
  let hold = { x: 0, side: 0 };
  /** Where he means to come down, if he does. */
  let plan: { floor: Floor; key: unknown; grab: boolean } | null = null;
  let grabs = false;
  /** Along the floor, and down when he falls, per second. */
  let speed = 0;
  let drop = 0;
  /** 0 when he is turned to the right, half a turn when to the left. And how fast he turns. */
  let yaw = 0;
  let spin = 0;
  /** Seconds since he came down, and how hard. */
  let landed = 1;
  let hard = 1;
  let shots = 0;
  let target: Point = { x: 0, y: 0 };
  /** How he held the launcher at the last shot. */
  let shotLift = CARRY;
  /** How much of a shout is left. */
  let shout = 0;
  /** Where the launcher stands, if he has put it down, and what he wants it back for. */
  let stand: Stand | null = null;
  /** Whether he is on his way to it, and for how long he has done without it. */
  let fetching = false;
  let without = 0;
  let wanted: Idea | null = null;
  /** Whether he has the launcher on his back while he wanders around. */
  let slung = false;
  let job: Job | null = null;
  let item:
    | (Point & { kind: 'hat'; angle: number; size: number; flop?: number })
    // Something of a snowman, and how long it is.
    | (Shape & { long: number })
    | null = null;
  /** Where that was when he started to put it on. */
  let itemFrom: Point & Partial<Omit<Shape, 'kind'>> = { x: 0, y: 0 };
  /** The logo's hat on its way there, and whether he is pleased with himself. */
  let tossed: { from: Point; size: number; time: number; lasts: number } | null = null;
  let proud = false;
  /** Whether he sits, slides at the end of this run, or turns over in this jump. */
  let seated = false;
  let glides = false;
  let flips = false;
  /** What he has in his hands while he plays. It shrinks when he puts it away. */
  const toy = { play: 'sit' as Play, time: 0, grown: 0 };
  /** Where he has been, for how long he has been around this height, and since anyone moved the mouse. */
  let visited: unknown[] = [];
  let stayed = 0;
  let around = 0;
  let still = 0;
  /** Whether he has been on the page yet, and through which side he left. */
  let arrived = false;
  let leftBelow = false;
  /** Seconds since the page last moved, and since he was last in full view. */
  let settled = 1;
  let hidden = 0;
  /** How long the mouse has been on him. */
  let poked = 0;
  /** A look that crosses his face for a moment, and when the next one comes. */
  let whim: Partial<Face> = {};
  let whimLeft = 0;
  let nextWhim = 2;
  let nextBlink = 1;
  /** How fast his scarf swings, and the wind that blows it now and then. */
  const swing = { near: 0, far: 0 };
  const strap = { x: 0, y: 0, vx: 0, vy: 0, swing: 0, bounce: 0 };
  /** The tip of his hat, and the side it hangs on. */
  const tip = { x: 0, y: 0, speed: 0 };
  let side = -1;
  let gust = { wind: 0, left: 0, next: 2 };
  let puffs: Puff[] = [];
  /** The smoke of the launcher when it flies by itself. */
  let trail: Puff[] = [];
  const pose: Pose = {
    turn: 1,
    stride: 0,
    walking: 0,
    lift: CARRY,
    shoulder: 0,
    sling: 0,
    apart: 0,
    standX: 0,
    standY: 0,
    recoil: 0,
    flash: 0,
    wave: 0,
    reach: 0,
    look: 0,
    gaze: 0,
    eyes: 1,
    wink: 0,
    blink: 0,
    brows: 0,
    frown: 0,
    quirk: 0,
    crouch: 0,
    tuck: 0,
    sit: 0,
    spread: 0,
    hop: 0,
    flip: 0,
    jet: 0,
    lean: 0,
    flail: 0,
    fold: 0,
    tilt: 0,
    gripA: 0,
    gripB: 0,
    holdAX: 0,
    holdAY: 0,
    holdBX: 0,
    holdBY: 0,
    finger: 0,
    perch: 0,
    climbed: 0,
    scarf: 0.5,
    scarfTip: 0.4,
    strapX: 0,
    strapY: 0,
    swing: 0,
    bounce: 0,
    sink: 0,
    frontFoot: 0,
    backFoot: 0,
    open: 0,
    wide: 1,
    smile: 1,
    clock: 0,
  };
  const springs = {
    walking: createSpring(0, 32),
    lift: createSpring(CARRY, 14),
    shoulder: createSpring(0, 16),
    sling: createSpring(0, 13),
    apart: createSpring(0, 13),
    fold: createSpring(0, 12),
    tilt: createSpring(0, 12),
    gripA: createSpring(0, 24),
    gripB: createSpring(0, 24),
    finger: createSpring(0, 20),
    perch: createSpring(0, 18),
    tuck: createSpring(0, 22),
    sit: createSpring(0, 11),
    spread: createSpring(0, 24),
    hop: createSpring(0, 45),
    jet: createSpring(0, 13),
    recoil: createSpring(0, 45),
    wave: createSpring(0, 11),
    reach: createSpring(0, 14),
    look: createSpring(0, 16),
    gaze: createSpring(0, 14),
    eyes: createSpring(1, 24),
    wink: createSpring(0, 24),
    brows: createSpring(0, 18),
    frown: createSpring(0, 18),
    quirk: createSpring(0, 18),
    crouch: createSpring(0, 26),
    lean: createSpring(0, 16),
    flail: createSpring(0, 15),
    sink: createSpring(0, 32),
    frontFoot: createSpring(0, 60),
    backFoot: createSpring(0, 60),
    open: createSpring(0, 26),
    wide: createSpring(1, 18),
    smile: createSpring(1, 14),
  };
  /** Where each hand has to be, how far that moved, and how far it still is from there. */
  const reaching = [0, 1].map(() => ({
    to: null as Point | null,
    moved: { x: 0, y: 0 },
    x: createSpring(0, HAND_OVER),
    y: createSpring(0, HAND_OVER),
  }));
  const hat: Hat = { x: 0, y: 0, angle: 0, flop: -1, state: 'on' };
  /** How far it is above his head, how fast it moves, and how long it has been falling. */
  let hatMoves = { up: 0, vx: 0, vy: 0, lean: 0, time: 0 };
  let hatFrom: Point = { x: 0, y: 0 };

  const between = (low: number, high: number) => low + random() * (high - low);
  const oneOf = <T>(list: readonly T[], weight: (one: T) => number = () => 1): T | undefined => {
    let left = random() * list.reduce((sum, one) => sum + weight(one), 0);
    return list.find((one) => (left -= weight(one)) <= 0) ?? list.at(-1);
  };
  const within = (at: number, { left, right }: Pick<Floor, 'left' | 'right'>) =>
    Math.min(right, Math.max(left, at));
  const smooth = (part: number) => part * part * (3 - 2 * part);
  const keyAt = (floor: Floor, at: number) => nearestPiece(floor.row.pieces, at)?.key;
  /** The same for a floor whenever the page is looked at. */
  const placeOf = (floor: Floor) => floor.row.pieces[0]?.key;
  /** Whether all of him would be in view there. */
  const inView = (floor: Floor) =>
    floor.y - TALL * floor.size >= world.view.top && floor.y <= world.view.bottom - 2;
  /** What he likes doing is different for everyone. */
  const likes = {
    fire: between(5.5, 8),
    walk: between(1, 2.5),
    run: between(0.8, 2),
    cross: between(7, 12),
    hop: between(0.3, 1.2),
    dance: between(0.3, 1.3),
    look: between(0.4, 1.3),
    wave: between(0.2, 0.7),
    putdown: between(1.2, 3),
    takeup: 2,
    build: 9,
    mend: 3.5,
    hat: 2.5,
    throw: between(1.5, 3),
    flip: between(0.6, 1.6),
    slide: between(0.6, 1.8),
    sit: between(0.8, 2),
    juggle: between(0.5, 1.8),
    drink: between(0.5, 1.5),
    photo: between(0.5, 1.4),
    yoyo: between(0.5, 1.5),
    jacks: between(0.4, 1.2),
    warm: between(0.4, 1),
    read: between(0.6, 1.6),
    magnify: between(0.5, 1.5),
    greet: between(0.4, 1.2),
  };
  type Idea = keyof typeof likes;
  let lastIdea: Idea = 'wave';
  /** He doesn't play the same thing again right away. */
  let played: Play[] = [];
  /** How many more hops on the spot. */
  let hops = 0;

  function begin(next: Doing, seconds = 0): void {
    doing = next;
    since = 0;
    lasts = seconds;
    if (!isPlay(next) || !GAMES[next].seated) seated = false;
  }

  function standOn(floor: Floor): void {
    here = floor;
    under = keyAt(floor, x);
    const place = placeOf(floor);
    if (visited.at(-1) === place) return;
    visited = [...visited.slice(-1), place];
    // The next line of the footer isn't really somewhere else.
    if (Math.abs(floor.y - around) < AROUND) return;
    around = floor.y;
    stayed = 0;
  }

  /** What to do next? Anything but the same again. */
  function decide(floor: Floor): void {
    route = null;
    glides = false;
    fetching = false;
    if (hat.state === 'falling') return begin('look', 0.2);
    if (hat.state === 'lying') return begin('fetch');
    if (job) return resume(floor);
    if (world.crown && !tossed && toLogo(world.crown, floor)) return;
    if (world.errand) return tell(world.errand, floor);
    const { findTarget, floors } = world;
    const { yard } = floor;
    const heads = yard?.balls.heads.filter((head) => !head.kept && head.seconds > 1) ?? [];
    const ideas = (Object.keys(likes) as Idea[]).filter((idea) => {
      if (idea === 'fire') return findTarget !== null && lastIdea !== 'fire';
      if (idea === 'takeup') return stand !== null && lastIdea !== 'putdown';
      if (idea === 'putdown') return !stand && lastIdea !== 'takeup' && mayPutDown(floor);
      if (idea === 'build') return yard && yard.depth > ENOUGH_SNOW && heads.length < 2;
      if (idea === 'throw') return yard && yard.depth > 1.5 && lastIdea !== 'throw';
      if (idea === 'mend') return !yard?.balls.loose && heads.some((head) => !head.missing);
      if (idea === 'hat') return heads.some((head) => !head.hat);
      if (idea === 'flip') return handsFree() && lastIdea !== 'flip';
      if (idea === 'slide') return roomToSlide(floor) > 0 && lastIdea !== 'slide';
      if (idea === 'sit' && floor.flat) return false;
      if (idea === 'warm' && !world.cold) return false;
      if (isPlay(idea)) return !played.includes(idea);
      return idea !== lastIdea && (idea !== 'cross' || floors.length > 1);
    });
    // On letters he likes to jump up and down.
    const liking = (one: Idea) => {
      // The longer he has been somewhere, the more he wants to see something else.
      if (one === 'takeup') return likes.takeup * (0.4 + without / 16);
      if (one === 'cross') return likes.cross * (0.9 + stayed / 9 + (stayed / 12) ** 2);
      const twice = (one === 'hop' && floor.charm > 1) || (one === 'throw' && world.quiet);
      return likes[one] * (twice ? 2 : 1);
    };
    let idea = oneOf(ideas, liking)!;
    if (findTarget && sinceShot > (stand ? 2.5 : 1) * RESTLESS_S) idea = 'fire';
    if (wanted === 'takeup' && !stand) wanted = null;
    if (wanted) [idea, wanted] = [wanted, null];
    lastIdea = idea;
    pace = PACE * between(0.65, 1);
    if (stand && idea === 'fire') [wanted, idea] = [idea, 'takeup'];
    if (stand && idea === 'cross') {
      // He mostly leaves it where it is, if he can get there without it. But only for a while.
      if (random() < 0.75 / (1 + stayed / 25) && cross(floor, () => true)) return;
      [wanted, idea] = [idea, 'takeup'];
    }
    if (idea === 'takeup') fetchStand(floor);
    else if (idea === 'putdown') {
      slung = false;
      begin('putdown', PUT_DOWN_S);
    } else if (idea === 'fire') {
      shots = 2 + Math.floor(random() * 4);
      takeAim(findTarget!);
    } else if (idea === 'walk' || idea === 'run') {
      const [near, far] = idea === 'walk' ? [60, 330] : [180, 600];
      const [least, most] = [near * floor.size, far * floor.size];
      let to = within(x + between(least, most) * (random() < 0.5 ? -1 : 1), floor);
      // The other way, if this one leads straight into the end.
      if (Math.abs(to - x) < least) to = within(2 * x - to + Math.sign(x - to) * least, floor);
      goal = to;
      if (idea === 'run') pace = PACE * between(1.75, 2.3);
      slung = random() < 0.4;
      begin('walk', between(2, 7));
    } else if (idea === 'cross') {
      if (!cross(floor, () => true)) begin('look', between(0.5, 1));
    } else if (idea === 'hop') {
      hops = floor.charm > 1 ? Math.floor(between(1, 5)) : Math.floor(between(0, 2));
      hop(floor);
    } else if (idea === 'dance') begin('dance', between(1.6, 3.2));
    else if (idea === 'look') {
      if (random() < 0.6) facing = -facing;
      begin('look', between(0.8, 2.2));
    } else if (idea === 'wave') begin('wave', between(1.4, WAVE_S));
    else if (idea === 'flip') {
      slung = true;
      flips = true;
      hops = 0;
      route = { kind: 'jump', to: floor, key: keyAt(floor, x), x };
      jumpTo({ x, y: floor.y }, 46);
    } else if (idea === 'slide') {
      goal = roomToSlide(floor) === floor.right - x ? floor.right : floor.left;
      pace = PACE * 2.4;
      glides = true;
      slung = true;
      begin('walk', 7);
    } else if (isPlay(idea)) startPlay(idea);
    else startJob(idea, floor);
  }

  /** How far he can slide from here, or 0 if there isn't enough room for it. */
  function roomToSlide(floor: Floor): number {
    const room = Math.max(floor.right - x, x - floor.left);
    return room > SLIDE_ROOM * floor.size ? room : 0;
  }

  // ---------------------------------------------------------------- Passing the time

  function startPlay(play: Play): void {
    slung = true;
    if (play === 'sit') seated = true;
    played = [...played.slice(-3), play];
    begin(play, between(...GAMES[play].seconds));
  }

  /** He turns to us first, and gets his hands free. */
  function goOnPlaying(floor: Floor): void {
    if (since < 0.1 && !(handsFree() && Math.abs(pose.turn) < 0.3)) since = 0;
    if (doing === 'nap' && still === 0 && since > 1) {
      // Someone is there!
      whim = { eyes: 1.35, brows: 1, frown: -1, open: 0.8, wide: 0.65, smile: -0.5 };
      whimLeft = 0.8;
      return begin('look', 1.2);
    }
    if (since < lasts) return;
    if (!seated) return doing === 'jacks' ? begin('look', 0.8) : decide(floor);
    // As long as he sits there anyway...
    const next = (['nap', 'drink', 'photo', 'read'] as const).filter(
      (one) => !played.includes(one) && (one !== 'nap' || (world.quiet && still > DOZES_S)),
    );
    const busy = world.errand || (world.findTarget && sinceShot > RESTLESS_S);
    if (next.length === 0 || busy || random() < 0.35) return begin('look', 0.6);
    startPlay(next.includes('nap') ? 'nap' : oneOf(next)!);
  }

  // ---------------------------------------------------------------- The launcher on its own

  const putAt = (at: number, floor: Floor): Stand => ({
    ...{ x: at, y: floor.row.heightAt(at), size, turn: facing, floor },
    ...{ key: keyAt(floor, at), base: floor.y, flight: null, power: 0, lean: 0 },
  });
  /** Whether it stands on this floor, and whether it is in view. */
  const isOn = (floor: Floor) =>
    stand !== null &&
    !stand.flight &&
    stand.floor !== null &&
    placeOf(stand.floor) === placeOf(floor);
  const isSeen = ({ y: at }: Point) => at > world.view.top && at - 60 < world.view.bottom;
  /** It turns its strap to him before he takes it. */
  const turnedToMe = () => since > 0.28 && Math.abs((stand?.turn ?? facing) - facing) < 0.04;

  /** Whether there is room in front of him to put it down. */
  function mayPutDown(floor: Floor): boolean {
    const at = x + facing * BESIDE * floor.size;
    const { yard } = floor;
    const inTheWay = yard?.balls.all.some((ball) => Math.abs(yard.x + ball.x - at) < ball.r + 14);
    return !inTheWay && within(at, floor) === at && floor.right - floor.left > 170 * floor.size;
  }

  /** Go and get it, or have it come to him. */
  function fetchStand(floor: Floor): void {
    if (!stand) return begin('look', 0.3);
    if (isOn(floor)) {
      const side = stand.x < x ? 1 : -1;
      const spot = stand.x + side * BESIDE * size;
      goal = within(spot, floor) === spot ? spot : stand.x - side * BESIDE * size;
      fetching = true;
      return begin('walk', 12);
    }
    wanted ??= 'takeup';
    if (stand.flight) return begin('look', 0.5);
    const back = stand.floor && inView(stand.floor) ? routeTo(floor, stand.floor) : null;
    if (back && !world.findTarget && random() < 0.6) {
      route = back.way;
      goal = back.start;
      pace = PACE * between(1, 1.6);
      return begin('walk', 12);
    }
    begin('call', 9);
  }

  /** Off it goes, to land next to him. */
  function sendBack(one: Stand): void {
    const { view } = world;
    // From just out of view, if it is further away than that.
    const from = { x: one.x, y: Math.max(view.top - 90, Math.min(view.bottom + 90, one.y)) };
    const far = Math.hypot(x - from.x, y - from.y);
    const time = Math.min(2.6, Math.max(1.1, 0.7 + far / 330));
    one.floor = null;
    one.flight = { from, to: { x, y }, side: 0, since: 0, time };
  }

  /** The page has changed. Is there still something under it? */
  function lookAfter(one: Stand): void {
    if (one.flight) return;
    const has = ({ row }: Floor) => row.pieces.some(({ key }) => key === one.key);
    const reaches = (floor: Floor) => Math.abs(within(one.x, floor) - one.x) < 14 * one.size;
    const on =
      world.floors.find((floor) => has(floor) && Math.abs(floor.y - one.base) <= SHIFT) ??
      world.floors.find((floor) => Math.abs(floor.y - one.base) < 4);
    one.floor = on && reaches(on) ? on : null;
    if (one.floor) one.base = one.floor.y;
    // Out of view it can wait.
    else if (isSeen(one)) sendBack(one);
  }

  /** What it does by itself. */
  function stepStand(one: Stand, seconds: number): void {
    const { flight: trip, floor } = one;
    if (doing === 'takeup') one.turn += (facing - one.turn) * ease(15, seconds);
    one.power += (Number(trip !== null) - one.power) * ease(trip ? 6 : 14, seconds);
    if (one.power < 0.01) one.power = 0;
    if (!trip) {
      one.lean *= 1 - ease(14, seconds);
      if (!floor) return;
      one.y = floor.row.heightAt(one.x);
      floor.row.press(one.x, 0.35);
      return;
    }
    if (here && !(trip.side !== 0 && within(x + trip.side * BESIDE * size, here) === trip.to.x)) {
      const ahead = x + facing * BESIDE * size;
      trip.side = within(ahead, here) === ahead ? facing : -facing;
    }
    trip.since += seconds;
    const part = Math.min(1, Math.max(0, trip.since - WARMS_UP_S) / trip.time);
    // It waits in the air for him to stand somewhere, and comes along if he doesn't stay there.
    const goalX = here ? within(x + trip.side * BESIDE * size, here) : x + 40 * size;
    const goalY = here ? here.row.heightAt(goalX) : y;
    trip.to.x += (goalX - trip.to.x) * (part < 0.2 ? 1 : ease(9, seconds));
    trip.to.y += (goalY - trip.to.y) * (part < 0.2 ? 1 : ease(9, seconds));
    if (!here || Math.hypot(goalX - trip.to.x, goalY - trip.to.y) > 1.5) {
      trip.since = Math.min(trip.since, WARMS_UP_S + trip.time * 0.86);
    }
    const done = smooth(Math.min(1, Math.max(0, trip.since - WARMS_UP_S) / trip.time));
    const { from, to } = trip;
    const over = Math.min(from.y, to.y) - 60 * size;
    const next = {
      x: from.x + (to.x - from.x) * smooth(done),
      y:
        from.y * (1 - done) ** 3 +
        3 * over * done * (1 - done) ** 2 +
        3 * over * done ** 2 * (1 - done) +
        to.y * done ** 3,
    };
    const speeds = seconds > 0 ? [(next.x - one.x) / seconds, (next.y - one.y) / seconds] : [0, 0];
    const tipped = Math.max(-0.45, Math.min(0.45, speeds[0]! / size / 700));
    one.lean += (tipped - one.lean) * ease(8, seconds);
    one.size += (size - one.size) * ease(5, seconds);
    blow(trail, next, seconds, one.power, speeds[1]! * 0.2);
    ({ x: one.x, y: one.y } = next);
    if (done < 1 || !here) return;
    Object.assign(one, { ...putAt(goalX, here), turn: one.turn, lean: one.lean, power: one.power });
    here.row.press(goalX, 4);
  }

  // ---------------------------------------------------------------- Getting around

  /** How to get from one floor to another, or null if it is too far. */
  function routeTo(
    from: Floor,
    to: Floor,
  ): { start: number; way: NonNullable<typeof route> } | null {
    const up = from.y - to.y;
    if (up < -JUMP_DOWN * from.size) return null;
    const [left, right] = [Math.max(from.left, to.left), Math.min(from.right, to.right)];
    const wayTo = (kind: 'jump' | 'leap' | 'climb' | 'fly', at: number, wall?: Wall) => ({
      ...{ kind, to, key: keyAt(to, at), x: at },
      ...(wall && { wall }),
    });
    const near = { left: Math.max(left, x - 260), right: Math.min(right, x + 260) };
    if (up <= JUMP_UP * from.size) {
      if (left <= right) {
        const start =
          near.left < near.right ? between(near.left, near.right) : within(x, { left, right });
        const land = within(start + between(10, 60) * (start < x ? -1 : 1), to);
        return { start, way: wayTo('jump', land) };
      }
      const start = to.left > from.right ? from.right : from.left;
      const land = to.left > from.right ? to.left : to.right;
      if (Math.abs(land - start) > JUMP_ACROSS * from.size) return null;
      return { start, way: wayTo('jump', within(land + Math.sign(land - start) * 10, to)) };
    }
    const walls = to.walls.filter(
      (wall) =>
        from.y - wall.bottom <= JUMP_UP * from.size &&
        Math.abs(within(wall.x, from) - wall.x) < 30 * from.size,
    );
    const nearest = walls.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, 3);
    const mayLeap = left <= right && up <= LEAP_UP * from.size;
    if (nearest.length > 0 && !(mayLeap && random() < 0.35)) {
      const wall = oneOf(nearest)!;
      return {
        start: within(wall.x + wall.side * GRIP * from.size, from),
        way: wayTo('climb', wall.x - wall.side * 12 * to.size, wall),
      };
    }
    if (!mayLeap) return null;
    const start =
      near.left < near.right ? between(near.left, near.right) : within(x, { left, right });
    return { start, way: wayTo('leap', start) };
  }

  /** With his launcher for a jetpack he gets anywhere. */
  function flightTo(from: Floor, to: Floor): { start: number; way: NonNullable<typeof route> } {
    const aside = Math.min(40 * to.size, (to.right - to.left) / 4);
    const middle = { left: to.left + aside, right: to.right - aside };
    const near = { left: Math.max(middle.left, x - 420), right: Math.min(middle.right, x + 420) };
    const at = near.left < near.right ? between(near.left, near.right) : within(x, middle);
    const start = within(x + between(-25, 25) * size, from);
    return { start, way: { kind: 'fly', to, key: keyAt(to, at), x: at } };
  }

  /** Sparks and smoke first, and then up, over, and down onto it. */
  function fly(seconds: number): void {
    if (!route) return tumble();
    const { to } = route;
    const pushed = since < IGNITE_S ? 0.5 * (since / IGNITE_S) : 1;
    const back = { x: x - 12 * pose.turn * size, y: y + (dropOf(pose) - 20) * size };
    blow(puffs, back, seconds, pushed, flight.vy * 0.2);
    if (since < IGNITE_S) {
      const top = Math.max(world.view.top + (TALL + 8) * size, Math.min(y, to.y) - CLEAR * size);
      const far = Math.hypot(route.x - x, y - top, to.y - top);
      const time = Math.min(3.8, Math.max(1.5, 0.8 + far / (FLYING * size)));
      flight = { from: { x, y }, top, time, vx: 0, vy: 0 };
      return;
    }
    here = null;
    const { from, top, time } = flight;
    const part = Math.min(1, (since - IGNITE_S) / time);
    const done = smooth(part);
    const [landX, landY] = [within(route.x, to), to.y];
    // A curve that starts straight up, ends straight down, and gets about that high.
    const over = (top - 0.125 * (from.y + landY)) / 0.75;
    const along = (a: number, b: number, c: number, d: number) =>
      a * (1 - done) ** 3 +
      3 * b * done * (1 - done) ** 2 +
      3 * c * done ** 2 * (1 - done) +
      d * done ** 3;
    const next = {
      x: along(from.x, from.x, landX, landX),
      y: Math.max(Math.min(top, y), along(from.y, over, over, landY)),
    };
    if (seconds > 0) {
      flight.vx = (next.x - x) / seconds;
      flight.vy = (next.y - y) / seconds;
    }
    ({ x, y } = next);
    if (part < 1) return;
    drop = 70 * size;
    land(to);
  }

  /** Smoke and sparks out of a jetpack. */
  function blow(list: Puff[], from: Point, seconds: number, power: number, vy: number): void {
    for (let left = 48 * power * seconds; left > random(); left--) {
      const spark = random() < 0.45;
      list.push({
        ...{ x: from.x, y: from.y + 4 * size },
        vx: between(-22, 22) * size,
        vy: (spark ? between(110, 210) : between(60, 110)) * size + vy,
        size: (spark ? between(0.9, 1.6) : between(2, 3.6)) * size,
        age: spark ? 0.5 : 0.1,
        ...(spark && { spark }),
      });
    }
  }

  /** Set off to another floor in view that is `good`. */
  function cross(from: Floor, good: (floor: Floor) => boolean, hurry = false): boolean {
    const options = world.floors
      .filter((floor) => floor !== from && inView(floor) && good(floor))
      .map((floor) => {
        const onFoot = routeTo(from, floor);
        // Too far for that, or just for fun.
        const flies = !onFoot || (Math.abs(floor.y - from.y) > 60 && random() < 0.14);
        return { floor, route: flies && !stand ? flightTo(from, floor) : onFoot };
      })
      .filter((option) => option.route !== null);
    // Rather one that is near, the words and the search box, and fresh snow above all.
    const fresh = ({ yard }: Floor) => yard && yard.depth > ENOUGH_SNOW && !yard.balls.heads.length;
    const isNew = (floor: Floor) => !visited.includes(placeOf(floor));
    const isElsewhere = (floor: Floor) => Math.abs(floor.y - around) >= AROUND;
    // He climbs if he can get somewhere new that way.
    const canWalk = options.some(
      ({ floor, route: one }) => one!.way.kind !== 'fly' && isNew(floor) && isElsewhere(floor),
    );
    const chosen = oneOf(options, ({ floor, route: one }) => {
      const flies = one!.way.kind === 'fly';
      const snowy = fresh(floor) ? 4 : floor.yard && world.quiet ? 2 : 1;
      // How far it is doesn't matter to him when he flies.
      const near = flies ? 1 : 1 / (1 + Math.abs(floor.y - from.y) / 300);
      // Up and down between the same two lines gets old.
      const old = isElsewhere(floor) ? 1 : 1 / (1 + stayed / 12);
      const been = isNew(floor) ? 1 : 0.2;
      return floor.charm * snowy * near * been * old * (flies && canWalk ? 0.12 : 1);
    });
    if (!chosen) return false;
    route = chosen.route!.way;
    goal = chosen.route!.start;
    pace = PACE * (hurry ? 2.1 : between(0.9, 1.7));
    begin('walk', 12);
    return true;
  }

  function hop(floor: Floor): void {
    const to = within(x + between(-30, 30) * size, floor);
    route = { kind: 'jump', to: floor, key: keyAt(floor, to), x: to };
    jumpTo({ x: to, y: floor.y });
  }

  function jumpTo(to: Point, above = JUMP_ABOVE): void {
    // An arc through both ends that peaks above the higher one. The higher, the faster.
    const peak = Math.min(y, to.y) - above * size;
    const [rise, sink] = [y - peak, to.y - peak];
    const gravity = JUMP_GRAVITY * size + 2.6 * Math.max(rise, sink);
    const up = Math.sqrt((2 * rise) / gravity);
    jump = { from: { x, y }, to, peak, up, gravity, time: up + Math.sqrt((2 * sink) / gravity) };
    if (Math.abs(to.x - x) > 3) facing = to.x < x ? -1 : 1;
    speed = 0;
    begin('jump');
  }

  /** In the air, on his way to where `route` says. */
  function leap(): void {
    const time = Math.max(0, since - CROUCH_S);
    const done = Math.min(1, time / jump.time);
    x = jump.from.x + (jump.to.x - jump.from.x) * done;
    pose.flip = flips ? -facing * Math.PI * 2 * smooth(done) : 0;
    y = done < 1 ? jump.peak + (jump.gravity * (time - jump.up) ** 2) / 2 : jump.to.y;
    if (time > 0) here = null;
    if (done < 1 || !route) return;
    const { to, kind } = route;
    if (flips) {
      flips = false;
      pose.flip = 0;
      proud = random() < 0.5;
    }
    drop = jump.gravity * (jump.time - jump.up);
    if (kind !== 'jump') return catchHold(to, x, 0);
    const across = (jump.to.x - jump.from.x) / jump.time;
    const onTheSpot = jump.from.y === jump.to.y;
    land(to);
    // He runs on out of the jump, if there is room for it.
    goal = within(x + Math.sign(across) * between(14, 40) * size, to);
    const room = Math.sqrt(2 * SLOW_DOWN * size * Math.abs(goal - x));
    speed = Math.sign(across) * Math.min(Math.abs(across), room);
    if (hops > 0 && onTheSpot) {
      hops -= 1;
      hop(to);
    }
  }

  /** He comes down on his feet. */
  function land(floor: Floor): void {
    y = floor.y;
    size = floor.size;
    x = within(x, floor);
    standOn(floor);
    landed = 0;
    hard = Math.min(2.6, Math.max(0.8, drop / (260 * size)));
    drop = 0;
    route = null;
    plan = null;
    if (hat.state === 'on') {
      hatMoves = { ...hatMoves, vy: -45 * Math.min(2, hard), lean: between(-0.2, 0.2) };
    }
    goal = x;
    if (proud) {
      proud = false;
      whim = { eyes: 0.6, open: 0.6, wide: 1.15, brows: 0.7, smile: 1.2 };
      whimLeft = 1.8;
      begin('dance', 1.9);
    } else if (hard > 2) begin('look', 0.7);
    else if (random() < WOBBLES) trip();
    else begin('walk', between(2, 5));
  }

  /** His hands get hold of the top edge of something. `side` is set when he hangs beside it. */
  function catchHold(floor: Floor, at: number, side: number): void {
    hold = { x: at, side };
    size = floor.size;
    standOn(floor);
    under = keyAt(floor, at);
    hard = Math.min(2.4, Math.max(0.4, drop / (300 * size)));
    drop = 0;
    speed = 0;
    plan = null;
    begin('hang', side ? 0.12 : hard > 1 ? between(0.9, 1.7) : 0.35);
  }

  function climb(seconds: number, wall: Wall, to: Floor): void {
    x += (wall.x + wall.side * GRIP * size - x) * ease(14, seconds);
    facing = -wall.side;
    // Hand over hand, so not at a steady pace.
    const pull = 0.45 + 0.9 * Math.sin(pose.climbed) ** 2;
    const spring = since < 0.25 ? 2 : 1;
    const up = CLIMB * size * pull * spring * seconds;
    y -= up;
    pose.climbed += up / (15 * size);
    const top = to.y + HANG * size;
    if (y > top) return;
    y = top;
    catchHold(to, wall.x - wall.side * 3, wall.side);
  }

  /** He pulls himself up onto it. */
  function hoist(floor: Floor): void {
    const part = Math.min(1, since / HOIST_S);
    const surface = floor.row.heightAt(hold.x);
    y = surface + HANG * size * (1 - smooth(part)) + (floor.y - surface) * part;
    const over = smooth(Math.min(1, Math.max(0, (part - 0.45) / 0.55)));
    const [from, to] = [hold.x + hold.side * (GRIP + 3) * size, hold.x - hold.side * 12 * size];
    x = from + (within(to, floor) - from) * over;
    if (part < 1) return;
    y = floor.y;
    x = within(x, floor);
    standOn(floor);
    landed = 0.05;
    hard = 0.6;
    route = null;
    goal = x;
    begin('look', between(0.3, 0.8));
  }

  /** Nothing under him any more. */
  function tumble(): void {
    endJob();
    flips = false;
    here = null;
    route = null;
    plan = null;
    shots = 0;
    hops = 0;
    // Quick enough, he gets hold of something on his way down.
    grabs = random() < 0.45;
    if (hat.state === 'lying' || hat.state === 'falling') recallHat();
    begin('fall');
  }

  function fall(seconds: number): void {
    const before = y;
    drop = Math.min(FASTEST_FALL * size, drop + FALL_GRAVITY * size * seconds);
    y += drop * seconds;
    speed *= Math.exp(-1.5 * seconds);
    x += speed * seconds;
    const grab = plan ? plan.grab : grabs;
    const reach = grab ? HANG * size : 0;
    const met = (plan ? [plan.floor] : world.floors).find(
      (floor) =>
        floor.y + reach > before && floor.y + reach <= y && Math.abs(within(x, floor) - x) < 8,
    );
    if (met) {
      if (!grab) return land(met);
      y = met.y + HANG * size;
      return catchHold(met, within(x, met), 0);
    }
    // Far from what is visible, he takes a shortcut.
    const above = y < world.view.top - 140 * size;
    if (above || y - TALL * size > world.view.bottom) leave();
  }

  /** Out of view. */
  function leave(): void {
    endJob();
    flips = false;
    pose.flip = 0;
    wanted = null;
    leftBelow = y - TALL * size > world.view.bottom;
    here = null;
    route = null;
    plan = null;
    shots = 0;
    hops = 0;
    speed = 0;
    drop = 0;
    hatMoves = { up: 0, vx: 0, vy: 0, lean: 0, time: 0 };
    hat.state = 'on';
    begin('away');
  }

  /** Nothing is left of how he looked when he went out of view. */
  function relax(): void {
    for (const name of Object.keys(springs) as (keyof typeof springs)[]) {
      pose[name] = springs[name].set();
    }
    Object.assign(pose, { flash: 0, scarf: 0.5, scarfTip: 0.4 });
    Object.assign(pose, { strapX: 0, strapY: 0, swing: 0, bounce: 0 });
    Object.assign(swing, { near: 0, far: 0 });
    // Coming from somewhere else isn't a movement.
    Object.assign(strap, { x: NaN, y: NaN, vx: 0, vy: 0, swing: 0, bounce: 0 });
    Object.assign(tip, { x: NaN, y: NaN, speed: 0 });
    toy.grown = 0;
    landed = 1;
    spin = 0;
  }

  /** Back into view: leaning there at first, and after that from above or below. */
  function enter(): void {
    const { view } = world;
    const spots = world.floors.filter(inView);
    if (spots.length === 0) return;
    relax();
    // His launcher is still where he left it, or on his back if nobody can see that.
    if (stand && !isSeen(stand)) stand = null;
    slung = true;
    pose.apart = springs.apart.set(Number(stand !== null));
    for (const name of ['shoulder', 'sling'] as const) {
      pose[name] = springs[name].set(Number(stand === null));
    }
    const corner = spots.find((floor) => floor.lean);
    if (!arrived && corner) {
      arrived = true;
      size = corner.size;
      x = corner.lean!.x;
      y = corner.y;
      facing = -corner.lean!.side;
      yaw = Math.PI / 2;
      for (const name of ['fold', 'tilt'] as const) pose[name] = springs[name].set(lounging(name));
      goal = x;
      standOn(corner);
      // His launcher is next to him.
      slung = false;
      stand = putAt(x + 2 * BESIDE * size, corner);
      pose.apart = springs.apart.set(1);
      for (const name of ['shoulder', 'sling'] as const) pose[name] = springs[name].set(0);
      return begin('lounge', LOUNGE_S);
    }
    arrived = true;
    facing = random() < 0.5 ? -1 : 1;
    yaw = facing > 0 ? 0 : Math.PI;
    // From below, only as far up as he has to.
    const near = leftBelow
      ? spots
          .filter((floor) => floor.y + HANG * floor.size < view.bottom)
          .sort((a, b) => a.y - b.y)
          .slice(-3)
      : spots.filter((floor) => floor.y < view.top + (view.bottom - view.top) * 0.75);
    const floor = oneOf(near.length > 0 ? near : spots, ({ charm }) => charm ** 2)!;
    size = floor.size;
    x = between(floor.left, floor.right);
    const key = keyAt(floor, x);
    if (leftBelow) {
      y = view.bottom + (TALL + 10) * size;
      route = { kind: 'leap', to: floor, key, x };
      jumpTo({ x, y: floor.y + HANG * size }, 10);
      since = CROUCH_S;
      return;
    }
    y = view.top - 12;
    drop = 160 * size;
    plan = { floor, key, grab: floor.charm > 1 || random() < 0.5 };
    begin('fall');
  }

  /** The page has changed: is what he stands on, or goes to, still there? */
  function look(): void {
    const { floors } = world;
    if (stand) lookAfter(stand);
    const again = (floor: Floor, key: unknown): Floor | null => {
      const same = floors.find(({ row }) => row.pieces.some((piece) => piece.key === key));
      if (same && Math.abs(same.y - floor.y) <= SHIFT) return same;
      // Or something else in the very same place.
      return floors.find((other) => Math.abs(other.y - floor.y) < 4) ?? null;
    };
    if (plan) {
      const floor = again(plan.floor, plan.key);
      plan = floor && y < floor.y + HANG * size ? { ...plan, floor } : null;
      if (!plan) grabs = true;
    }
    if (route) {
      const to = again(route.to, route.key);
      if (to && route.wall) {
        const { x: at, side } = route.wall;
        const wall = to.walls.find((one) => one.side === side && Math.abs(one.x - at) < 30);
        route = wall ? { ...route, to, wall } : null;
      } else if (to) {
        jump.to.y += doing === 'jump' ? to.y - route.to.y : 0;
        route = { ...route, to };
      } else route = null;
      if (!route) {
        if (doing === 'jump' && since > CROUCH_S) {
          drop = jump.gravity * (since - CROUCH_S - jump.up);
          speed = (jump.to.x - jump.from.x) / jump.time;
          return tumble();
        }
        if (doing === 'climb' || (doing === 'fly' && !here)) {
          drop = doing === 'fly' ? flight.vy : drop;
          return tumble();
        }
        if ((doing === 'jump' || doing === 'fly') && here) begin('look', 0.3);
      }
    }
    if (!here) return;
    const floor = again(here, under);
    const at = doing === 'hang' || doing === 'hoist' ? hold.x : x;
    if (!floor || Math.abs(within(at, floor) - at) > 20 * size) return tumble();
    if (doing !== 'climb') y += floor.y - here.y;
    jump.from.y += floor.y - here.y;
    here = floor;
  }

  // ---------------------------------------------------------------- Firing

  /** Where rockets come out. */
  function muzzle(lift: number): Point {
    const { front } = launcherAt(lift, 0, 1);
    return { x: x + facing * front.x * size, y: y + (dropOf(pose) + front.y) * size };
  }

  /** How to hold the launcher, for the rocket to leave straight along it. */
  function aimed(): number {
    // Where it leaves from depends on the angle too, so close in on it.
    let [low, high] = [0, Math.PI / 2];
    for (let i = 0; i < 18; i++) {
      const angle = (low + high) / 2;
      if (angleOfFire(muzzle(angle), target) > angle) low = angle;
      else high = angle;
    }
    return low;
  }

  function takeAim(findTarget: () => Point, again = false): void {
    target = findTarget();
    // Several in a row mostly go the same way, or he would keep turning around.
    for (let tries = 0; again && tries < 3 && (target.x - x) * facing < 0; tries++) {
      target = findTarget();
    }
    facing = target.x < x ? -1 : 1;
    // Not back over his own head.
    if (Math.abs(target.x - x) < NEAREST * size) target.x = x + facing * NEAREST * size;
    // He never points the launcher down.
    target.y = Math.min(target.y, y - 90 * size);
    begin('aim', between(0.45, 1));
  }

  /** Whether he is turned the right way, with the launcher on his shoulder and pointed. */
  const ready = () =>
    pose.turn === facing &&
    pose.shoulder > 0.985 &&
    pose.sling < 0.005 &&
    pose.apart < 0.005 &&
    Math.abs(pose.tilt) < 0.01 &&
    Math.abs(pose.lean) < 0.01 &&
    Math.abs(pose.lift - aimed()) < 0.02;

  /** How fast to go to get to that spot and stop there, or null once he is there. */
  function towards(to: number): number | null {
    const left = to - x;
    if (Math.abs(left) < 0.5) return null;
    if (Math.abs(left) > 3) facing = Math.sign(left);
    // He turns around first.
    const turned = Math.max(0, pose.turn * facing);
    return (
      Math.sign(left) *
      Math.min(pace * size * turned, Math.sqrt(2 * SLOW_DOWN * size * Math.abs(left)))
    );
  }

  /** Gradually get to this speed, and go there. */
  function move(wanted: number, seconds: number, floor: Floor): void {
    const change = SPEED_UP * size * seconds;
    speed += Math.min(change, Math.max(-change, wanted - speed));
    const next = within(x + speed * seconds, floor);
    // Longer steps when he runs.
    pose.stride +=
      Math.abs(next - x) / size / (10 + Math.max(0, Math.abs(speed) / size - PACE) * 0.08);
    x = next;
    under = keyAt(floor, x);
  }

  function shoot(floor: Floor): void {
    const lift = aimed();
    springs.lift.at = lift;
    shotLift = lift;
    const from = muzzle(lift);
    fire(from, target, FLIGHT_S + Math.hypot(target.x - from.x, target.y - from.y) * FLIGHT_PER_PX);
    floor.row.press(x, 4);
    pose.flash = 1;
    shout = 1;
    sinceShot = 0;
    shots -= 1;
    if (hat.state === 'on') {
      if (random() < HAT_LOST) loseHat(floor);
      else hatMoves = { ...hatMoves, vy: -between(75, 125), lean: between(-0.35, 0.35) };
    }
    for (let i = 0; i < 9; i++) {
      puffs.push({
        ...from,
        vx: facing * Math.cos(lift) * between(10, 60) * size + between(-16, 16) * size,
        vy: -Math.sin(lift) * between(10, 60) * size + between(-14, 6) * size,
        size: between(2, 4.5) * size,
        age: 0,
      });
    }
  }

  /** Off it goes, backwards if there is room, to come down on this floor. */
  function loseHat(floor: Floor): void {
    shots = 0;
    const far = between(35, 80) * size;
    const behind = x - facing * far;
    const spot = within(behind, floor) === behind ? behind : within(x + facing * far, floor);
    const time = fallTime(hatMoves.up);
    hat.state = 'falling';
    hatMoves = {
      up: 0,
      vx: (spot - hat.x) / (time * 1.2),
      vy: -HAT_THROW * size,
      lean: 0,
      time: 0,
    };
    hatFrom = { x: hat.x, y: hat.y };
  }

  /** How long the hat takes to reach the floor. */
  const fallTime = (up: number) =>
    (HAT_THROW + Math.sqrt(HAT_THROW ** 2 + 2 * HAT_GRAVITY * (up - HAT_Y - HAT_RESTS))) /
    HAT_GRAVITY;

  function stepHat(seconds: number, floor: Floor | null): void {
    const top = headTop(pose);
    const head = { x: x + (top.x - pose.turn * pose.recoil * 3) * size, y: y + top.y * size };
    const surface = floor ? floor.row.heightAt(hat.x) - HAT_RESTS * size : hat.y;
    const moves = hatMoves;
    if (hat.state === 'on') {
      const greets = doing === 'greet';
      if (greets) {
        Object.assign(moves, hatLift(since), { vy: 0 });
      } else if (moves.vy < 0 || moves.up > 0) {
        moves.vy += HAT_GRAVITY * seconds;
        moves.up = Math.max(0, moves.up - moves.vy * seconds);
        if (moves.up === 0) moves.vy = 0;
      }
      hat.x = head.x;
      hat.y = head.y - moves.up * size;
      hat.angle = top.angle + moves.lean * (greets ? 1 : Math.min(1, moves.up / 12));
    } else if (hat.state === 'falling' && floor) {
      moves.time += seconds;
      moves.vy += HAT_GRAVITY * size * seconds;
      hat.x = within(hat.x + moves.vx * seconds, floor);
      hat.y += moves.vy * seconds;
      // Once around, to come down the right way up.
      const down = fallTime((y - hatFrom.y) / size + HAT_Y);
      hat.angle = Math.sign(moves.vx) * Math.PI * 2 * Math.min(1, moves.time / down);
      if (hat.y < surface) return;
      hat.y = surface;
      hat.angle = 0;
      // It bounces once.
      if (moves.vy > 150 * size) {
        moves.vy *= -0.35;
        moves.vx *= 0.4;
        moves.time = down;
      } else hat.state = 'lying';
    } else if (hat.state === 'lying' && floor) {
      hat.x = within(hat.x, floor);
      hat.y = surface;
    } else {
      moves.time += seconds;
      const part = Math.min(1, moves.time / PUT_ON_S);
      const done = smooth(part);
      // Up past his far side, so that it doesn't cover his face.
      const by = { x: x - facing * 26 * size, y: y - 42 * size };
      const along = (from: number, over: number, to: number) =>
        from * (1 - done) ** 2 + 2 * over * done * (1 - done) + to * done ** 2;
      hat.x = along(hatFrom.x, by.x, head.x);
      hat.y = along(hatFrom.y, by.y, head.y);
      hat.angle = -facing * 0.5 * Math.sin(done * Math.PI);
      if (part === 1) {
        hat.state = 'on';
        hatMoves = { up: 0, vx: 0, vy: 0, lean: 0, time: 0 };
      }
    }
  }

  /** The tip of his hat is behind him, and swings along with everything the hat does. */
  function swingTip(seconds: number): void {
    if (seconds === 0) return;
    if (Number.isNaN(tip.x)) [tip.x, tip.y] = [hat.x, hat.y];
    const moved = (now: number, before: number) =>
      Math.max(-700, Math.min(700, (now - before) / size / seconds));
    const [vx, vy] = [moved(hat.x, tip.x), moved(hat.y, tip.y)];
    [tip.x, tip.y] = [hat.x, hat.y];
    if (hat.state !== 'lying') side = -facing;
    // Down makes it fly up, and it drags behind.
    const raised = Math.max(-0.12, Math.min(0.85, vy * 0.0016 + Math.abs(vx) * 0.0011));
    const breeze = gust.left > 0 ? Math.sin(pose.clock * 9) * 0.16 * Math.abs(gust.wind) : 0;
    const idle = Math.sin(pose.clock * 1.7) * 0.03;
    const steps = Math.sin(pose.stride * 2) * 0.16 * pose.walking;
    const kick = pose.flash * 0.7;
    const rest = side * Math.max(0.05, 1 - raised - kick + breeze + idle + steps);
    tip.speed += ((rest - hat.flop) * 85 - tip.speed * 6.5) * seconds;
    hat.flop = Math.max(-1.25, Math.min(1.25, hat.flop + tip.speed * seconds));
  }

  /** It comes back to him. */
  function recallHat(): void {
    hat.state = 'carried';
    hatFrom = { x: hat.x, y: hat.y };
    hatMoves = { up: 0, vx: 0, vy: 0, lean: 0, time: 0 };
  }

  /** He loses his balance, and catches himself just in time. */
  function trip(): void {
    hops = 0;
    route = null;
    endJob();
    begin('stumble', between(1, 1.5));
  }

  // ---------------------------------------------------------------- A hat for the logo

  /** Go to where he is closest to the logo. Gives false if he can't get there. */
  function toLogo(crown: Point, floor: Floor): boolean {
    const spotOn = (one: Floor) => within(crown.x + 40 * one.size, one);
    const away = (one: Floor) => Math.hypot(spotOn(one) - crown.x, one.y - crown.y);
    const near = world.floors.filter(
      (one) => inView(one) && one.y > crown.y + 40 && away(one) < TOSS * one.size,
    );
    const best = near.sort((a, b) => away(a) - away(b))[0];
    if (!best) return false;
    slung = true;
    if (best !== floor) return cross(floor, (one) => one === best);
    job = { kind: 'crown', from: spotOn(floor) };
    resume(floor);
    return true;
  }

  /** He had that one behind his back, too. */
  function takeOutHat(): void {
    if (!world.crown) return endJob();
    facing = world.crown.x < x ? -1 : 1;
    if (pose.turn !== facing || !handsFree()) return;
    item = { kind: 'hat', x: x - facing * 9 * size, y: y - 38 * size, angle: 0, size: 0.1 };
    itemFrom = { x: item.x, y: item.y };
    begin('crown', CROWN_S);
  }

  /** Hold it up, and jump with it. */
  function holdUp(floor: Floor): void {
    const { crown } = world;
    if (!crown || item?.kind !== 'hat') {
      endJob();
      return decide(floor);
    }
    const part = smooth(Math.min(1, since / (lasts * 0.7)));
    const [upX, upY] = [x + facing * HOLDS_OUT * size, y + (dropOf(pose) - HOLDS_UP) * size];
    item.x = itemFrom.x + (upX - itemFrom.x) * part + facing * 14 * size * Math.sin(part * Math.PI);
    item.y = itemFrom.y + (upY - itemFrom.y) * part;
    item.angle = -facing * 0.4 * Math.sin(part * Math.PI);
    item.size = Math.min(1, since * 5) * size;
    if (since < lasts) return;
    const missing = (floor.y - crown.y) / size - HOLDS_UP;
    route = { kind: 'jump', to: floor, key: keyAt(floor, x), x };
    jumpTo({ x, y: floor.y }, Math.min(58, Math.max(14, missing + 3)));
  }

  /** At the top of his jump he puts it on the logo, or tosses it there. */
  function letGo(): void {
    const { crown } = world;
    if (job?.kind !== 'crown' || item?.kind !== 'hat') return;
    item.x = x + facing * HOLDS_OUT * size;
    item.y = y - HOLDS_UP * size;
    if (!crown || since - CROUCH_S < jump.up * 0.9) return;
    const far = Math.hypot(crown.x - item.x, crown.y - item.y);
    const { x: fromX, y: fromY, size: big } = item;
    tossed = { from: { x: fromX, y: fromY }, size: big, time: 0, lasts: 0.12 + far / 330 };
    item = null;
    job = null;
    proud = true;
  }

  /** The hat goes on by itself. */
  function flyHat(seconds: number): void {
    if (!tossed) return;
    const { crown } = world;
    if (!crown) tossed = null;
    else {
      const landed = tossed.time >= tossed.lasts;
      tossed.time += seconds;
      if (!landed && (tossed.time >= tossed.lasts || doing === 'away')) crown.put();
    }
  }

  function drawTossed(ctx: CanvasRenderingContext2D): void {
    const { crown } = world;
    if (!tossed || !crown) return;
    const part = Math.min(1, tossed.time / tossed.lasts);
    const { from } = tossed;
    const [dx, dy] = [crown.x - from.x, crown.y - from.y];
    const far = Math.hypot(dx, dy);
    // Once around, if it has the time.
    const spin = far > 60 ? Math.sign(dx) * Math.PI * 2 * (part - 1) : 0;
    ctx.save();
    ctx.translate(
      from.x + dx * part,
      from.y + dy * part - Math.sin(part * Math.PI) * (6 + far * 0.22),
    );
    ctx.rotate(crown.angle * part + spin);
    const big = tossed.size + (crown.size - tossed.size) * part;
    ctx.scale(big, big);
    drawHat(ctx, OUTFITS.december, hat.flop + (1 - hat.flop) * part);
    ctx.restore();
  }

  // ---------------------------------------------------------------- Something to tell

  /** Go to what it is about. Or say it from here, when that is out of view. */
  function tell(errand: Errand, floor: Floor): void {
    const { at, spot } = errand;
    slung = true;
    if (spot && spot.floor !== floor) {
      if (cross(floor, (one) => one === spot.floor, errand.prompt)) return;
      // He needs his launcher to get there.
      if (stand) return fetchStand(floor);
    }
    let from = x;
    if (spot?.floor === floor) {
      const side = at.x - spot.left > spot.right - at.x ? -1 : 1;
      from = within(at.x + side * POINTS_FROM * size, spot);
    }
    job = { kind: 'tell', from, errand };
    resume(floor);
  }

  /** With one finger, and he says what it is. */
  function point(floor: Floor): void {
    if (job?.kind !== 'tell' || world.errand !== job.errand) {
      endJob();
      return decide(floor);
    }
    const { errand } = job;
    if (errand.held) since = Math.min(since, lasts - 0.8);
    if (since < lasts) return;
    job = null;
    errand.done();
    lastIdea = 'wave';
    begin(random() < 0.4 ? 'wave' : 'look', between(0.8, 1.6));
  }

  /** His hand, along the line from his shoulder to what it is about. */
  function pointer({ at }: Errand): Point {
    const from = {
      x: x + pose.lean * facing * 18 * size,
      y: y + (dropOf(pose) - SHOULDERS) * size,
    };
    // Never straight down, or up in front of his face.
    const [down, ahead] = [at.y - from.y, Math.max(0, (at.x - from.x) * facing)];
    const angle = Math.max(-0.75, Math.min(0.95, Math.atan2(down, ahead)));
    // There, there!
    const jab = since < 1.5 ? 0.12 * Math.sin(since * 9) ** 2 : 0;
    const far = ARM * (0.96 - jab) * size;
    return { x: from.x + Math.cos(angle) * far * facing, y: from.y + Math.sin(angle) * far };
  }

  // ---------------------------------------------------------------- In the snow

  /** Where a ball is on the page. */
  const spotOf = (yard: Yard, { x: ballX, y: ballY }: Point): Point => ({
    x: yard.x + ballX,
    y: yard.y + ballY,
  });

  /** Throw a snowball away from the snowmen. Or right at one, when there are two, or at a stray ball. */
  function startThrow(floor: Floor, yard: Yard, heads: Ball[]): void {
    // Too many balls lying around are in his way.
    const strays = yard.balls.strays.length > 2 ? yard.balls.strays : [];
    const targets = strays.length > 0 ? strays : heads;
    const chance = strays.length > 0 ? 0.85 : heads.length > 1 ? 0.6 : 0.12;
    const at = random() < chance ? (oneOf(targets) ?? null) : null;
    const spotted = heads.map((head) => yard.x + head.x);
    const clear = [-1, 1].filter((way) => spotted.every((other) => (other - x) * way < 0));
    let [way, from] = [oneOf(clear) ?? 0, x];
    if (at) {
      const to = yard.x + at.x;
      way = to < x ? -1 : 1;
      from = within(to - way * Math.min(190, Math.max(100, Math.abs(to - x))) * size, floor);
      if (Math.abs(to - from) < 60 * size) return begin('look', 0.5);
    }
    if (way === 0) return begin('look', 0.5);
    job = { kind: 'throw', way, from, ball: null, at };
    resume(floor);
  }

  function startJob(idea: 'build' | 'mend' | 'hat' | 'throw', floor: Floor): void {
    const yard = floor.yard!;
    const { balls } = yard;
    const heads = balls.heads.filter((head) => !head.kept);
    slung = true;
    if (idea === 'throw') return startThrow(floor, yard, heads);
    if (idea === 'build') {
      const taken = balls.all.map((ball) => yard.x + ball.x);
      // Not where his launcher stands, either.
      if (stand && isOn(floor)) taken.push(stand.x);
      const space = { left: yard.x + 30 * size, right: yard.x + yard.width - 30 * size };
      const far = Math.min(between(100, 190) * size, (space.right - space.left) * 0.6);
      const way = random() < 0.5 ? -1 : 1;
      const spots = Array.from({ length: 12 }, () => between(space.left, space.right));
      const isClear = (other: number, at: number) =>
        (other - at) * (other - at + way * (far + 30 * size)) > 0 && Math.abs(other - at) > 45;
      const spot = spots.find((at) => {
        const start = at - way * (far + 30 * size);
        const free = taken.every((other) => isClear(other, at));
        return within(start, space) === start && within(start, floor) === start && free;
      });
      if (spot === undefined) return begin('look', 0.5);
      job = { kind: 'build', way, spot, far, base: null, ball: null };
      const reach = [spot, spot - way * (far + 30 * size)].map((at) => Math.abs(at - x));
      const near = Math.max(...reach) < 250 * size;
      // His hands are full enough without it.
      if (
        near &&
        !stand &&
        random() < 0.7 &&
        mayPutDown(floor) &&
        isClear(x + facing * BESIDE * size, spot)
      ) {
        slung = false;
        return begin('putdown', PUT_DOWN_S);
      }
    } else {
      const head = oneOf(heads.filter((one) => (idea === 'mend' ? !one.missing : !one.hat)));
      if (!head) return begin('look', 0.5);
      if (idea === 'mend') {
        // The nose comes off the most.
        const bit = oneOf(BITS, (one) => (one === 'nose' ? 2 : 1))!;
        job = { kind: 'mend', head, bit, found: false };
        const way = yard.x + head.x < x ? 1 : -1;
        const falls = bit === 'left arm' ? -1 : bit === 'right arm' ? 1 : way;
        balls.lose(head, bit, falls * between(0.6, 1.2));
        facing = -way;
        return begin('look', 0.8);
      }
      job = { kind: 'hat', head };
    }
    resume(floor);
  }

  function endJob(): void {
    if (job?.kind === 'build' || job?.kind === 'throw') job.ball = null;
    if (item) item = null;
    for (const { yard } of world.floors) {
      yard?.balls.all.filter((ball) => ball.kept).forEach((ball) => yard.balls.leave(ball));
    }
    job = null;
  }

  /** On which side of a snowman he stands, and how far from it. */
  const besides = (yard: Yard, head: Ball, floor: Floor) => {
    const at = yard.x + head.x;
    const bit = job?.kind === 'mend' ? job.bit : null;
    const far = (head.on?.r ?? head.r) + 13 * size;
    const sided = bit === 'left arm' ? -1 : bit === 'right arm' ? 1 : 0;
    const side = sided || (at < x ? 1 : -1);
    const spot = at + side * far;
    return within(spot, floor) === spot ? spot : at - side * far;
  };

  /** Go to where the next part of the job is. */
  function resume(floor: Floor): void {
    const { yard } = floor;
    pace = PACE * 1.25;
    route = null;
    if (job?.kind === 'crown') {
      goal = within(job.from, floor);
      return begin('walk', 20);
    }
    if (job?.kind === 'tell') {
      if (job.errand !== world.errand) {
        endJob();
        return begin('look', 0.3);
      }
      goal = within(job.from, floor);
      return begin('walk', 20);
    }
    if (!job || !yard) {
      endJob();
      return begin('look', 0.4);
    }
    const { balls } = yard;
    if (job.kind === 'build') {
      if (job.base && !balls.all.includes(job.base)) return giveUp();
      goal = job.spot - job.way * ((job.base ? 0.8 : 1) * job.far + 26 * size);
    } else if (job.kind === 'throw') goal = job.from;
    else if (!balls.heads.includes(job.head)) return giveUp();
    else if (job.kind === 'mend' && !job.found) {
      if (!balls.loose) return giveUp();
      const at = yard.x + balls.loose.x;
      goal = at + (at < x ? 1 : -1) * 12 * size;
    } else goal = besides(yard, job.head, floor);
    goal = within(goal, floor);
    begin('walk', 20);
  }

  /** Someone has taken it away from him. */
  function giveUp(): void {
    endJob();
    whim = { eyes: 1.35, brows: 1, frown: -1, open: 0.8, wide: 0.65, smile: -0.5 };
    whimLeft = 0.9;
    begin('look', 1.1);
  }

  const handsFree = () => pose.sling > 0.9 || pose.apart > 0.99;

  /** He is where the work is. */
  function work(floor: Floor): void {
    const { yard } = floor;
    if (job?.kind === 'crown') return takeOutHat();
    if (job?.kind === 'tell') {
      const { errand } = job;
      if (errand !== world.errand) return resume(floor);
      facing = errand.at.x < x ? -1 : 1;
      if (pose.turn === facing && handsFree()) begin('point', errand.seconds);
      return;
    }
    if (!job || !yard) return decide(floor);
    if (job.kind === 'build') {
      facing = job.way;
      if (pose.turn !== facing || !handsFree()) return;
      job.ball = yard.balls.start(x + job.way * 14 * size - yard.x);
      if (!job.ball) return giveUp();
      goal = x;
      return begin('roll');
    }
    if (job.kind === 'throw') {
      facing = job.way;
      if (pose.turn === facing && handsFree()) begin('scoop', SCOOP_S);
      return;
    }
    const at =
      yard.x + (job.kind === 'mend' && !job.found ? (yard.balls.loose?.x ?? 0) : job.head.x);
    facing = at < x ? -1 : 1;
    if (pose.turn !== facing || !handsFree()) return;
    if (job.kind === 'mend' && !job.found) return begin('stoop', BEND_S + 0.25);
    if (job.kind === 'hat') {
      // He had another one behind his back.
      item = { kind: 'hat', x: x - facing * 9 * size, y: y - 38 * size, angle: 0, size: 0.1 };
    }
    if (item) itemFrom = { ...item };
    begin('dress', DRESS_S);
  }

  /** Where his hand is with the snowball: from the snow to behind his head, and forward. */
  function ballInHand(): Point {
    const spots: [part: number, ahead: number, up: number][] =
      doing === 'scoop'
        ? [
            [0, 15, 3],
            [BEND_S / SCOOP_S, 15, 3],
            [1, 14, 36],
          ]
        : [
            [0, 14, 36],
            [0.36, -20, 54],
            [0.48, -24, 58],
            [LET_GO, 21, 61],
          ];
    const part = Math.min(since / lasts, spots.at(-1)![0]);
    const next = Math.max(
      1,
      spots.findIndex(([at]) => at >= part),
    );
    const [from, to] = [spots[next - 1]!, spots[next]!];
    const done = smooth((part - from[0]) / (to[0] - from[0]));
    const between = (index: 1 | 2) => from[index] + (to[index] - from[index]) * done;
    const [atX, up] = [x + facing * between(1) * size, between(2)];
    // Down there, it is on the snow, and further up on him.
    const snow = here?.row.heightAt(atX) ?? y;
    const high = Math.min(1, up / 30);
    return { x: atX, y: snow + (y - snow + dropOf(pose) * 0.5 * size) * high - up * size };
  }

  /** Pick up a handful of snow. */
  function scoop(floor: Floor): void {
    const { yard } = floor;
    if (job?.kind !== 'throw' || !yard || (job.ball && !job.ball.kept)) return giveUp();
    const at = ballInHand();
    if (since > BEND_S) {
      if (!job.ball) floor.row.press(at.x, 4);
      job.ball ??= yard.balls.start(at.x - yard.x);
      if (!job.ball) return giveUp();
      yard.balls.carry(job.ball, at.x - yard.x, at.y - yard.y);
    }
    if (since > lasts) begin('throw', THROW_S);
  }

  /** And throw it. */
  function hurl(floor: Floor): void {
    if (job?.kind === 'throw') {
      const { yard } = floor;
      const { ball, at, way } = job;
      if (!yard || !ball?.kept) return giveUp();
      const hand = ballInHand();
      yard.balls.carry(ball, hand.x - yard.x, hand.y - yard.y);
      if (since < lasts * LET_GO) return;
      if (at && yard.balls.all.includes(at)) {
        const seconds = Math.max(0.12, Math.abs(at.x - ball.x) / THROW_SPEED);
        const vy = (at.y - ball.y) / seconds - (BALL_GRAVITY * seconds) / 2;
        yard.balls.hurl(ball, way * THROW_SPEED, vy);
      } else yard.balls.hurl(ball, way * between(230, 430), -between(220, 420));
      job = null;
      whim = at
        ? { eyes: 0.55, open: 0.75, wide: 1.15, brows: 0.8, smile: 1.2 }
        : { look: way, gaze: 0.5, brows: 0.5, smile: 1.1 };
      whimLeft = 1.4;
    }
    if (since > lasts) begin('look', 0.8);
  }

  /** Push a snowball ahead of him. Gives how fast he goes. */
  function roll(floor: Floor): number {
    const yard = floor.yard;
    if (job?.kind !== 'build' || !job.ball?.kept || !yard) {
      giveUp();
      return 0;
    }
    const { base, ball, way, spot } = job;
    const biggest = Math.min(yard.balls.largest, 15.5 * size);
    const full = base ? base.r * 0.8 : biggest;
    const gone = Math.abs(x - goal);
    ball.r = Math.max(ball.r, Math.min(full, 4.5 + (full - 4.5) * (gone / (job.far * 0.85))));
    yard.balls.carry(ball, x + way * (ball.r + 8 * size) - yard.x);
    const end = base ? yard.x + base.x - way * (base.r + ball.r + 1) : spot;
    const left = (end - (yard.x + ball.x)) * way;
    if (left > 0.7) return way * Math.min(ROLLING * size, Math.sqrt(2 * SLOW_DOWN * size * left));
    speed = 0;
    if (base) begin('lift', LIFT_S);
    else {
      yard.balls.leave(ball);
      job.base = ball;
      job.ball = null;
      begin('look', 0.35);
    }
    return 0;
  }

  /** Lift the second ball onto the first. Gives how fast he steps up to it. */
  function lift(floor: Floor): number {
    const yard = floor.yard;
    const base = job?.kind === 'build' ? job.base : null;
    const ball = job?.kind === 'build' ? job.ball : null;
    if (!yard || !base || !ball?.kept || !yard.balls.all.includes(base)) {
      giveUp();
      return 0;
    }
    const part = Math.min(1, since / lasts);
    if (since < 0.05) itemFrom = { x: ball.x, y: ball.y };
    const [up, over] = [
      smooth(Math.min(1, Math.max(0, part - 0.2) / 0.5)),
      smooth(Math.min(1, Math.max(0, part - 0.45) / 0.55)),
    ];
    const top = base.y - (base.r + ball.r) * 0.95 - 3;
    yard.balls.carry(
      ball,
      itemFrom.x + (base.x - itemFrom.x) * over,
      itemFrom.y + (top - itemFrom.y) * up,
    );
    const left = (yard.x + base.x - x) * facing - base.r - 11 * size;
    if (part < 1) return part > 0.35 ? facing * Math.min(44, Math.max(0, left * 6)) : 0;
    yard.balls.leave(ball);
    // Every snowman needs a hat.
    job = random() < 0.75 ? { kind: 'hat', head: ball } : null;
    begin('look', 1.5);
    return 0;
  }

  /** Put what he has on a snowman. */
  function dress(floor: Floor): void {
    const yard = floor.yard;
    if (!item || !yard || !job || !('head' in job)) return giveUp();
    const { head } = job;
    if (!yard.balls.heads.includes(head)) return giveUp();
    const at = spotOf(yard, head);
    const part = smooth(Math.min(1, since / (lasts * 0.8)));
    const blend = (from: number, to: number) => from + (to - from) * part;
    if (item.kind === 'hat') {
      const [toX, toY] = [at.x, at.y - head.r * 0.82];
      item.x = blend(itemFrom.x, toX);
      item.y = blend(itemFrom.y, toY) - Math.sin(part * Math.PI) * 22 * size;
      item.angle = facing * 0.5 * Math.sin(part * Math.PI);
      item.size = Math.min(1, since * 5) * blend(size, head.r / 10);
      // Its tip stays on the side it hangs on, and ends up just as the snowman wears it.
      if (!item.flop) head.hatSide = -facing;
      item.flop = blend(hat.flop, hatFlop(head));
    } else if (job.kind === 'mend') {
      // It turns into exactly what the snowman is missing.
      const to = shapeOf(head, job.bit);
      item.x = blend(itemFrom.x, yard.x + to.x);
      item.y = blend(itemFrom.y, yard.y + to.y) - Math.sin(part * Math.PI) * 6 * size;
      for (const name of ['tipX', 'tipY', 'thick', 'bend'] as const) {
        item[name] = blend(itemFrom[name] ?? 0, to[name]);
      }
    }
    if (since < lasts) return;
    if (item.kind === 'hat') head.hat = true;
    else yard.balls.mend(head);
    item = null;
    job = null;
    lastIdea = 'wave';
    begin(random() < 0.5 ? 'dance' : 'wave', 1.6);
  }

  // ---------------------------------------------------------------- How he looks

  /** What his face should look like, with whatever he is doing. */
  function face(): Face {
    const { clock } = pose;
    const talk = Math.max(0, Math.sin(clock * 13) * 0.6 + Math.sin(clock * 7.3) * 0.4);
    const calm: Face = {
      ...{ look: 0.6 * facing, gaze: 0, eyes: 1, wink: 0, brows: 0, frown: 0, quirk: 0 },
      ...{ open: 0, wide: 1, smile: 1 },
    };
    const shocked = { eyes: 1.35, brows: 1, frown: -1, open: 0.8, wide: 0.65, smile: -0.5 };
    if (doing === 'fall' || (doing === 'hang' && !hold.side && hard > 1 && since < 0.5)) {
      return { ...calm, ...shocked, open: 1, gaze: -1, look: 0.3 * facing };
    }
    if (doing === 'lounge') {
      // Up at the number, or at whoever has just come in.
      if (!world.findTarget && !world.quiet)
        return { ...calm, look: 0.6, gaze: 1, brows: 0.6, eyes: 1.1 };
      return { ...calm, look: 0, eyes: 0.7, brows: 0.3, smile: 1.1, ...whim };
    }
    if (isPlay(doing))
      return {
        ...calm,
        ...GAMES[doing].face(since, world.cold === true),
        ...(doing === 'sit' && whim),
      };
    if (doing === 'fly') {
      const up = since < IGNITE_S || flight.vy < 0;
      return up
        ? { ...calm, eyes: 1.15, brows: 0.9, gaze: 0.6, open: 0.7, wide: 1.1, smile: 1.1 }
        : { ...calm, eyes: 0.9, brows: 0.4, gaze: -0.8, open: 0.2, smile: 1 };
    }
    if (doing === 'point') {
      // At it, at us, and at it again.
      const atUs = Math.sin(since * 1.7 - 0.9) > 0;
      const says = since < lasts * 0.6 ? 0.15 + 0.65 * talk : 0.1;
      const there = job?.kind === 'tell' && job.errand.at.y < y - 70 * size ? 0.8 : -0.8;
      return {
        ...{ ...calm, eyes: 1.1, brows: 0.8, open: says, smile: 1.1 },
        ...(atUs ? { look: 0 } : { look: facing, gaze: there }),
      };
    }
    if (doing === 'slide') return { ...calm, eyes: 1.15, brows: 0.9, open: 0.8, wide: 1.1 };
    if (job?.kind === 'crown' && item) {
      return { ...calm, gaze: 1, open: 0.35, wide: 0.8, brows: 0.6, eyes: 1.1 };
    }
    if (doing === 'climb' || doing === 'hoist' || doing === 'hang') {
      return {
        ...calm,
        eyes: 0.8,
        frown: 0.7,
        brows: -0.3,
        gaze: 0.9,
        open: 0.35,
        wide: 0.8,
        smile: 0,
      };
    }
    if (doing === 'roll' || (doing === 'lift' && since < lasts * 0.7)) {
      return {
        ...calm,
        eyes: 0.6,
        frown: 0.7,
        gaze: -0.7,
        open: 0.3,
        wide: 0.7,
        smile: 0.2,
        ...whim,
      };
    }
    if (doing === 'stoop' || doing === 'dress' || doing === 'lift') {
      return { ...calm, look: facing, gaze: -0.6, eyes: 0.9, brows: 0.5, open: 0.15, smile: 1.1 };
    }
    if (doing === 'call') {
      const whistles = since < WHISTLE_S;
      const look = stand ? Math.sign(stand.x - x) : facing;
      return whistles
        ? { ...calm, eyes: 0.8, brows: 0.5, open: 0.35, wide: 0.3, smile: 0 }
        : { ...calm, look, gaze: 0.5, eyes: 1.15, brows: 0.8, open: 0.2 };
    }
    if (job?.kind === 'mend' && doing === 'look') {
      return { ...calm, ...shocked, look: facing, gaze: -0.6 };
    }
    if (hat.state === 'falling' || doing === 'fetch') {
      // He can't keep his eyes off it.
      const [dx, dy] = [hat.x - x, y - 65 * size - hat.y];
      const far = Math.hypot(dx, dy) || 1;
      return { ...calm, ...shocked, look: dx / far, gaze: dy / far };
    }
    if (doing === 'pick') {
      const bent = since < BEND_S + PUT_ON_S / 2;
      if (!bent) return { ...calm, eyes: 0.55, brows: 0.6, look: 0 };
      return {
        ...calm,
        eyes: 0.6,
        frown: 0.6,
        brows: -0.5,
        gaze: -1,
        open: 0.2,
        wide: 0.5,
        smile: 0,
      };
    }
    if (doing === 'stumble') {
      if (since < lasts * 0.7) return { ...calm, ...shocked, open: 1, gaze: -0.5 };
      // Phew.
      return { ...calm, eyes: 0.4, brows: 0.8, frown: -0.5, open: 0.25, look: 0 };
    }
    // The bang makes him squint, and then he is delighted.
    if (shout > 0.6) return { ...calm, eyes: 0.25, frown: 0.7, open: 0.9, wide: 0.9, gaze: 1 };
    if (shout > 0.25) return { ...calm, eyes: 1.25, brows: 1, open: 0.8, wide: 0.85, gaze: 1 };
    if (doing === 'aim' && shots > 0) {
      // One eye shut, to aim with the other.
      const aiming = pose.shoulder > 0.5;
      const eyes = { eyes: aiming ? 0.7 : 1, wink: Number(aiming), brows: -0.4, frown: 0.9 };
      return { ...calm, ...eyes, gaze: 0.8, wide: 0.6, smile: 0.1 };
    }
    if (doing === 'wave') {
      return { ...calm, look: 0, eyes: 1.1, brows: 0.8, open: 0.15 + 0.7 * talk, ...whim };
    }
    if (doing === 'dance') {
      return { ...calm, eyes: 0.45, brows: 0.7, open: 0.55 + 0.25 * talk, wide: 1.1, ...whim };
    }
    if (doing === 'jump') return { ...calm, eyes: 1.2, brows: 0.8, open: 0.6, wide: 0.8 };
    if (doing === 'look') {
      const around = Math.sin(clock * 2.4);
      return { ...calm, look: around, gaze: 0.4, open: 0.5 * talk, wide: 0.85, ...whim };
    }
    if (doing === 'walk' && pace > PACE) {
      return { ...calm, eyes: 0.8, brows: -0.3, frown: 0.6, open: 0.4, ...whim };
    }
    // On some walks he whistles.
    if (doing === 'walk' && pace > PACE * 0.88) {
      return { ...calm, brows: 0.5, open: 0.3 + 0.15 * talk, wide: 0.35, smile: 0, ...whim };
    }
    return { ...calm, ...whim };
  }

  /** Now and then something goes through his mind, and he blinks. */
  function wonder(seconds: number): void {
    whimLeft -= seconds;
    if (whimLeft < 0) whim = {};
    nextWhim -= seconds;
    // Not in the middle of one that he has a reason for.
    if (nextWhim < 0 && whimLeft < 0) {
      whim = WHIMS[Math.floor(random() * WHIMS.length)]!;
      if (world.cold && random() < 0.15) whim = CATCHES_FLAKES;
      whimLeft = between(0.6, 1.6);
      nextWhim = whimLeft + between(0.8, 3.5);
    }
    nextBlink -= seconds;
    if (nextBlink < 0) nextBlink = random() < 0.2 ? 0.3 : between(1.5, 4.5);
    // Shut and open again, in the last bit before the next one is due.
    pose.blink = Math.max(0, 1 - Math.abs(nextBlink - BLINK_S / 2) / (BLINK_S / 2));
  }

  /** What all of him does while he leans on a word. */
  const lounging = (name: 'fold' | 'tilt') =>
    name === 'fold' ? 1 : 0.17 * (here?.lean?.side ?? -Math.sign(facing));

  /** Where his hands are, if they hold on to something. */
  function hands(): [Point | null, Point | null] {
    if (doing === 'climb' && route?.wall) {
      const wall = route.wall.x + route.wall.side * size;
      const reach = Math.sin(pose.climbed) * 12;
      return [
        { x: wall, y: y - (64 + reach) * size },
        { x: wall, y: y - (64 - reach) * size },
      ];
    }
    if (isPlay(doing)) {
      if (since === 0) return [null, null];
      const spots = GAMES[doing].hands(since, lasts - since, world.cold === true);
      const onPage = (spot: Point | null) =>
        spot && { x: x + spot.x * size, y: y + (spot.y + dropOf(pose)) * size };
      return [onPage(spots[0]), onPage(spots[1])];
    }
    if (doing === 'slide') {
      return [
        { x: x - facing * 20 * size, y: y - 45 * size },
        { x: x + facing * 21 * size, y: y - 41 * size },
      ];
    }
    if (doing === 'point' && job?.kind === 'tell') return [pointer(job.errand), null];
    // One fist ahead, like a superhero.
    if (doing === 'fly' && !here && flight.vy < -20) {
      // It leans along with him.
      const [ahead, up] = [20, -71 - HIPS];
      const [cos, sin] = [Math.cos(pose.lean), Math.sin(pose.lean)];
      const at = { x: ahead * cos - up * sin, y: ahead * sin + up * cos + HIPS + dropOf(pose) };
      return [null, { x: x + facing * at.x * size, y: y + at.y * size }];
    }
    if ((doing === 'hang' || doing === 'hoist') && here) {
      // He lets go once he is up.
      if (here.row.heightAt(hold.x) - y > -24 * size) return [null, null];
      const at = (spot: number) => ({ x: spot, y: here!.row.heightAt(within(spot, here!)) });
      // Next to it, the hand that is closer to us goes further.
      if (hold.side) return [at(hold.x), at(hold.x - hold.side * 5 * size)];
      return [at(hold.x - 14 * size), at(hold.x + 14 * size)];
    }
    if ((doing === 'putdown' || (doing === 'takeup' && since > 0.2)) && stand && here) {
      // Along the launcher, wherever that is on its way.
      const { back, lift } = launcherAt(pose.lift, 0, pose.shoulder, pose.sling);
      const held = { x: x + back.x * pose.turn * size, y: y + (back.y + dropOf(pose)) * size };
      const part = pose.apart;
      const from = { x: held.x + (stand.x - held.x) * part, y: held.y + (stand.y - held.y) * part };
      const upright = Math.PI / 2;
      const angle = lift + (upright - lift) * part;
      const along = (far: number) => ({
        x: from.x + Math.cos(angle) * far * facing * size,
        y: from.y - Math.sin(angle) * far * size,
      });
      return doing === 'putdown' && since > lasts * 0.8
        ? [null, null]
        : [along(16 + 22 * part), along(3 + 19 * part)];
    }
    const yard = here?.yard;
    if ((doing === 'roll' || doing === 'lift') && job?.kind === 'build' && job.ball && yard) {
      const { r } = job.ball;
      const at = spotOf(yard, job.ball);
      const low = doing === 'lift' ? 0.75 : 0.1;
      return [
        { x: at.x - job.way * r * 0.72, y: at.y - r * (0.7 - low) },
        { x: at.x - job.way * r * 0.95, y: at.y + r * low },
      ];
    }
    // Two fingers in his mouth.
    if (doing === 'call' && since < WHISTLE_S) {
      return [{ x: x + facing * 6.5 * size, y: y + (dropOf(pose) - 58) * size }, null];
    }
    if (doing === 'stoop' && yard) {
      const at = item ?? (yard.balls.loose ? spotOf(yard, yard.balls.loose) : null);
      return [at, null];
    }
    if (doing === 'scoop' || (doing === 'throw' && since < lasts * LET_GO)) {
      return [ballInHand(), null];
    }
    if (item) return [item, null];
    return [null, null];
  }

  /** Bring how he looks closer to what he is doing. */
  function adjust(seconds: number): void {
    // Towards us when he leans on something, or hangs in front of it.
    const inFront =
      isPlay(doing) ||
      doing === 'lounge' ||
      ((doing === 'hang' || doing === 'hoist') && !hold.side);
    const side = inFront ? Math.PI / 2 - 0.25 * facing : facing > 0 ? 0 : Math.PI;
    // The launcher has to come off his shoulder before he can turn around with it.
    if (pose.shoulder < 0.05 || pose.sling > 0.95 || pose.apart > 0.95) {
      const left = side - yaw;
      const fastest = Math.min(TURNS, Math.sqrt(2 * TURNS_UP * Math.abs(left)));
      const more = Math.sign(left) * fastest - spin;
      spin += Math.max(-TURNS_UP * seconds, Math.min(TURNS_UP * seconds, more));
      if (Math.abs(left) < Math.max(0.03, Math.abs(spin * seconds))) [yaw, spin] = [side, 0];
      else yaw += spin * seconds;
    } else spin = 0;
    pose.turn = Math.cos(yaw);
    pose.clock += seconds;
    pose.flash *= Math.exp(-9 * seconds);
    shout *= Math.exp(-3.5 * seconds);
    const falling = doing === 'fall';
    const dangling = doing === 'hang' && !hold.side;
    const going = falling
      ? 1.1
      : dangling
        ? 0.55
        : doing === 'slide'
          ? 0
          : Math.abs(speed) / size / PACE;
    if (falling || dangling) pose.stride += (falling ? 15 : 8) * seconds;
    landed += seconds;
    // He keeps the launcher up for a moment after the last shot.
    const firing = shots > 0 ? aimed() : shotLift;
    const beat = Math.abs(Math.sin(since * 6.5));
    let [lifted, bent, tuck] = [CARRY, 0, 0];
    if (doing === 'aim') lifted = firing;
    else if (doing === 'wave') lifted = 1.1;
    else if (doing === 'dance') [lifted, bent] = [0.5 + 0.7 * beat, 0.9 * (1 - beat)];
    else if (['pick', 'stoop', 'scoop'].includes(doing) && since < BEND_S) bent = 1.9;
    else if (doing === 'putdown') bent = 1.1 * Math.sin(Math.min(1, since / lasts) * Math.PI);
    else if (doing === 'takeup')
      bent = 1.1 * Math.max(0, Math.sin((since / lasts) * 1.4 * Math.PI));
    else if (doing === 'roll') bent = 1.5;
    else if (doing === 'lift') bent = 1.9 * (1 - smooth(Math.min(1, since / (lasts * 0.6))));
    if (doing === 'jump') {
      if (since < CROUCH_S) bent = route?.kind === 'leap' ? 1.9 : 1;
      else tuck = Math.sin(Math.min(1, (since - CROUCH_S) / jump.time) * Math.PI);
    } else if (doing === 'hoist') {
      const part = Math.min(1, since / HOIST_S);
      tuck = Math.sin(part * Math.PI) * 1.1;
      bent = 2 * Math.sin(Math.max(0, part - 0.4) * (Math.PI / 0.75));
    } else if (doing === 'fly') {
      if (since < IGNITE_S) bent = 1.3 * smooth(since / IGNITE_S);
      else tuck = flight.vy < 0 ? 0.15 : 0.5;
    } else if (doing === 'slide') bent = 0.8;
    else if (doing === 'point') bent = 0.25;
    // Shivering.
    else if (doing === 'warm') bent = 0.35 + 0.13 * Math.sin(since * 23);
    if (landed < 0.1 + 0.1 * (hard - 1)) bent = Math.max(bent, 0.9 * hard);
    // He leans into a run. When he trips he goes far forward, then back, then settles.
    let lean = Math.max(0, Math.abs(speed) / size / PACE - 0.9) * 0.16;
    if (doing === 'stumble') {
      const part = since / lasts;
      lean = 0.75 * Math.cos(part * Math.PI * 2.6) * (1 - part) ** 1.2;
      bent = 0.5 * (1 - part);
    } else if (doing === 'roll') lean = 0.62;
    // Back, with his face clear of his arms.
    else if (doing === 'climb') lean = -0.2;
    else if ((doing === 'hang' || doing === 'hoist') && hold.side) lean = -0.12;
    else if (doing === 'stoop' || doing === 'scoop') lean = since < BEND_S ? 0.75 : 0.1;
    else if (doing === 'pick') lean = since < BEND_S ? 0.7 : 0;
    else if (doing === 'throw')
      lean = since < lasts * 0.46 ? -0.16 : since < lasts * 0.8 ? 0.32 : 0;
    else if (doing === 'lift') lean = 0.62 * (1 - smooth(Math.min(1, since / (lasts * 0.6))));
    else if (doing === 'dress') lean = item?.kind === 'hat' ? 0.22 : 0.4;
    else if (falling) lean = 0.25;
    else if (doing === 'slide') lean = -0.2;
    else if (doing === 'point') lean = 0.12;
    else if (doing === 'nap') lean = 0.7 + 0.12 * Math.sin(since * 1.9);
    else if (doing === 'fly') {
      lean = Math.min(0.4, Math.max(-0.2, (flight.vx * facing) / size / 420));
    }
    let tilt = 0;
    if (doing === 'lounge') tilt = lounging('tilt');
    else if (dangling) {
      const part = Math.min(1, since / lasts);
      tilt = 0.24 * Math.min(1.4, hard) * Math.sin(since * 6.4) * (1 - part) * facing;
    }
    const up = doing === 'aim' && pose.turn === facing;
    const busy =
      !stand &&
      (['lounge', 'climb', 'hang', 'hoist', 'fall', 'fly', 'slide', 'away'].includes(doing) ||
        isPlay(doing) ||
        job !== null ||
        world.quiet ||
        (route !== null && route.kind !== 'jump') ||
        (slung && ['walk', 'look', 'jump', 'stumble', 'throw'].includes(doing)));
    // On his shoulder first, and from there onto his back.
    const onBack = (busy || (pose.sling > 0.5 && pose.turn !== facing)) && pose.shoulder > 0.9;
    wonder(seconds);
    const holds = hands();
    const goals = {
      walking: Math.min(1.45, going),
      lift: lifted,
      shoulder: Number(up || busy || pose.sling > 0.04),
      sling: Number(onBack),
      apart: Number(stand !== null && !(doing === 'takeup' && turnedToMe())),
      fold: Number(doing === 'lounge'),
      tilt,
      sit: Number(seated && since > 0),
      spread: doing === 'jacks' ? jackAt(since).out : Number(doing === 'slide') * 0.6,
      hop: doing === 'jacks' ? jackAt(since).hop : 0,
      jet: doing === 'fly' ? (here ? 0.45 : flight.vy < 0 ? 1 : 0.65) : 0,
      gripA: Number(holds[0] !== null),
      gripB: Number(holds[1] !== null),
      finger: Number(doing === 'point'),
      perch: Number(doing === 'climb'),
      tuck,
      recoil: pose.flash,
      wave: Number(doing === 'wave'),
      reach: Number(doing === 'pick' && hat.state !== 'on'),
      crouch: bent,
      lean,
      flail: Number(falling || (doing === 'stumble' && since < lasts * 0.75)),
      ...face(),
    };
    for (const name of Object.keys(goals) as (keyof typeof goals)[]) {
      pose[name] = springs[name].step(goals[name], seconds);
    }
    // Out of a flip that didn't end on his feet, he turns the shortest way back.
    if (!flips && pose.flip !== 0) {
      pose.flip = Math.atan2(Math.sin(pose.flip), Math.cos(pose.flip)) * (1 - ease(12, seconds));
      if (Math.abs(pose.flip) < 0.01) pose.flip = 0;
    }
    const playing = isPlay(doing) && since > 0;
    if (playing && toy.play !== doing) Object.assign(toy, { play: doing, grown: 0 });
    if (playing) toy.time = since;
    // It is there once his hand is.
    const held = toy.grown > 0 || Math.max(pose.gripA, pose.gripB) > 0.8;
    const wanted = playing && held && since < lasts - 0.25;
    toy.grown += (Number(wanted) - toy.grown) * ease(13, seconds);
    if (stand && pose.apart > 0.999 && goals.apart === 1) pose.apart = springs.apart.set(1);
    if (stand) {
      pose.standX = (stand.x - x) / size;
      pose.standY = (stand.y - y) / size;
    }
    holds.forEach((spot, index) => moveHand(index as 0 | 1, spot, seconds));
  }

  /** Keep a hand on what it holds. When that is suddenly somewhere else, it goes there smoothly. */
  function moveHand(index: 0 | 1, spot: Point | null, seconds: number): void {
    const [atX, atY] = (['A', 'B'] as const).map(
      (hand) => [`hold${hand}X`, `hold${hand}Y`] as const,
    )[index]!;
    const hand = reaching[index]!;
    const to = spot && { x: (spot.x - x) / size, y: (spot.y - y) / size };
    if (to) {
      const free = (index === 0 ? pose.gripA : pose.gripB) < 0.05;
      const moved = hand.to && { x: to.x - hand.to.x, y: to.y - hand.to.y };
      // It may be quick, as in a throw, but not all at once.
      const gone = !moved || Math.hypot(moved.x - hand.moved.x, moved.y - hand.moved.y) > HAND_JUMP;
      if (free || gone) {
        hand.x.set(free ? 0 : pose[atX] - to.x);
        hand.y.set(free ? 0 : pose[atY] - to.y);
      }
      hand.moved = gone ? { x: 0, y: 0 } : moved;
      pose[atX] = to.x + hand.x.step(0, seconds);
      pose[atY] = to.y + hand.y.step(0, seconds);
    }
    hand.to = to;
  }

  /** His scarf hangs down, but the blast of a shot, the wind and his own speed blow it back. */
  function blowScarf(seconds: number): void {
    gust.next -= seconds;
    gust.left -= seconds;
    if (gust.next < 0) {
      gust = { wind: between(0.4, 1.1), left: between(0.6, 1.6), next: between(2.5, 6) };
    }
    const blast = pose.flash * 2.6;
    // It lags behind him when he goes up or down, too.
    const airborne =
      doing === 'jump' && since > CROUCH_S ? (since - CROUCH_S) / jump.time - 0.35 : 0;
    const falling = doing === 'fall' ? drop / size / 260 : 0;
    const [flownX, flownY] = doing === 'fly' && !here ? [flight.vx, flight.vy] : [0, 0];
    // So does the page when it is scrolled.
    const draught = Math.min(1.5, Math.abs(world.scrolling ?? 0) / 1400);
    const wind =
      ((speed + flownX) * facing) / size / PACE +
      Math.max(-0.3, flownY / size / 260) +
      blast +
      airborne * 1.8 +
      falling +
      draught +
      (gust.left > 0 ? gust.wind : 0);
    // The harder it blows, the more it flutters.
    const flutter = 0.06 + 0.16 * Math.min(2, Math.abs(wind));
    // It hangs down, also when he leans over.
    const rest = 0.35 + 1.25 * Math.tanh(wind * 0.8) - 0.75 * pose.lean;
    const { clock } = pose;
    const near = rest + Math.sin(clock * 9) * flutter;
    const far = pose.scarf + Math.sin(clock * 12.5 + 1) * flutter * 2;
    swing.near += ((near - pose.scarf) * 95 - swing.near * 6) * seconds;
    swing.far += ((far - pose.scarfTip) * 130 - swing.far * 7) * seconds;
    pose.scarf += swing.near * seconds;
    pose.scarfTip += swing.far * seconds;
  }

  /** The strap is slower than he is, so it swings when he moves, turns or fires. */
  function swingStrap(seconds: number): void {
    if (seconds === 0) return;
    const { stride, walking, flash, turn } = pose;
    if (Number.isNaN(strap.x)) [strap.x, strap.y] = [x, y];
    const moved = (now: number, before: number) =>
      Math.max(-9, Math.min(9, ((before - now) / size / seconds) * 0.05));
    const goalX = moved(x, strap.x) + Math.sin(stride) * 2.2 * walking - flash * 5 * turn;
    const goalY = moved(y, strap.y) + Math.cos(stride * 2) * 1.8 * walking;
    // The wind gets hold of it, too.
    const breeze = gust.left > 0 ? Math.sin(pose.clock * 7) * gust.wind * 1.5 : 0;
    strap.vx += ((goalX + breeze - pose.strapX) * 130 - strap.vx * 7) * seconds;
    strap.vy += ((goalY - pose.strapY) * 160 - strap.vy * 8) * seconds;
    pose.strapX += strap.vx * seconds;
    pose.strapY += strap.vy * seconds;
    // On his back, the launcher bounces at every step. When he runs or falls it swings out,
    // but never into him.
    const running = Math.max(0, Math.abs(speed) / size / PACE - 0.9);
    const lifted = doing === 'fall' ? 0.4 : doing === 'jump' ? pose.tuck * 0.22 : 0;
    const out = Math.abs(Math.sin(stride)) * (0.12 + 0.26 * running) * walking + 0.1 * running;
    strap.swing += ((out + lifted - pose.swing) * 190 - strap.swing * 9) * seconds;
    pose.swing = Math.min(0.6, Math.max(0, pose.swing + strap.swing * seconds));
    if (pose.swing === 0) strap.swing = Math.abs(strap.swing) * 0.3;
    const down = Math.cos(stride * 2) * (1.6 + 2 * running) * walking + goalY * 0.3;
    strap.bounce += ((down - pose.bounce) * 190 - strap.bounce * 10) * seconds;
    pose.bounce = Math.min(6, Math.max(-6, pose.bounce + strap.bounce * seconds));
    [strap.x, strap.y] = [x, y];
  }

  /** Put his feet on what he walks on, and his weight on it. */
  function putFeetDown(seconds: number): void {
    const row = here?.row;
    const [front, back] = [footOf(pose, true), footOf(pose, false)];
    const onFeet = row && !['jump', 'climb', 'hang', 'hoist', 'fall'].includes(doing);
    const crouching = row && doing === 'jump' && since < CROUCH_S;
    const grounded = onFeet || crouching;
    const lower = (foot: { x: number }) =>
      grounded ? (row.heightAt(x + foot.x * size) - y) / size : 0;
    const [frontAt, backAt] = [lower(front), lower(back)];
    pose.frontFoot = springs.frontFoot.step(frontAt, seconds);
    pose.backFoot = springs.backFoot.step(backAt, seconds);
    pose.sink = springs.sink.step((frontAt + backAt) / 2, seconds);
    if (!row) return;
    if (doing === 'hang' || doing === 'hoist') {
      row.press(hold.x, 1 + 3 * hard * Math.exp(-since * 6) * Number(doing === 'hang'));
      return;
    }
    if (!grounded) return;
    // More of it when he lands or bends his knees, and on the foot that is down.
    const weight = 1 + 1.1 * pose.crouch + 3.5 * hard * Math.exp(-landed * 13);
    const ahead = (1 - Math.cos(pose.stride) * Math.min(1, pose.walking)) / 2;
    row.press(x + front.x * size, weight * ahead);
    row.press(x + back.x * size, weight * (1 - ahead));
  }

  /** Go on with whatever he is doing. Gives the speed at which he wants to walk. */
  function act(seconds: number, floor: Floor | null): number {
    if (doing === 'jump') {
      leap();
      letGo();
      return 0;
    }
    if (doing === 'fall') {
      fall(seconds);
      return 0;
    }
    if (doing === 'fly') {
      fly(seconds);
      return 0;
    }
    if (doing === 'climb') {
      if (route?.wall) climb(seconds, route.wall, route.to);
      else tumble();
      return 0;
    }
    if (!floor) return 0;
    if (doing === 'hang') {
      y = floor.row.heightAt(hold.x) + HANG * size;
      if (since > lasts) begin('hoist');
    } else if (doing === 'hoist') hoist(floor);
    else if (isPlay(doing)) goOnPlaying(floor);
    else if (doing === 'call') {
      if (stand && !stand.flight && !isOn(floor) && since > WHISTLE_S) sendBack(stand);
      if (since > lasts || isOn(floor) || !stand) decide(floor);
    } else if (doing === 'slide') return slide(seconds, floor);
    else if (doing === 'walk') {
      // On his feet first.
      if (pose.sit > 0.12) return 0;
      const speedy = towards(goal);
      if (glides && Math.abs(speed) > SLIDES_FROM * size) {
        begin('slide');
        return speed;
      }
      if (speedy === null) {
        if (route) return depart();
        const atHand = stand && isOn(floor) && Math.abs(Math.abs(stand.x - x) - BESIDE * size) < 3;
        if (fetching && atHand && !job) {
          facing = stand!.x < x ? -1 : 1;
          if (pose.turn === facing) begin('takeup', TAKE_UP_S);
        } else if (job) work(floor);
        else decide(floor);
      } else if (since > lasts) decide(floor);
      else if (Math.abs(speed) > TOO_FAST * size && !route && random() < TRIPS * seconds) trip();
      else return speedy;
    } else if (doing === 'stumble') {
      if (since > lasts) decide(floor);
      // A few more steps, but not off the end.
      const end = Math.abs((speed < 0 ? floor.left : floor.right) - x);
      const left = Math.abs(speed) * Math.exp(-2.6 * seconds);
      return Math.sign(speed) * Math.min(left, Math.sqrt(2 * SLOW_DOWN * size * end));
    } else if (doing === 'fetch') {
      if (hat.state !== 'lying') decide(floor);
      else {
        // He stops with the hat right in front of him.
        const side = hat.x < x ? -1 : 1;
        const speedy = towards(within(hat.x - side * 13 * size, floor));
        if (speedy !== null) return speedy;
        facing = side;
        if (pose.turn === facing) begin('pick');
      }
    } else if (doing === 'pick') {
      if (hat.state === 'lying' && since >= BEND_S) recallHat();
      else if (since > BEND_S + PUT_ON_S + 0.25) decide(floor);
    } else if (doing === 'roll') return roll(floor);
    else if (doing === 'lift') return lift(floor);
    else if (doing === 'dress') dress(floor);
    else if (doing === 'crown') holdUp(floor);
    else if (doing === 'point') point(floor);
    else if (doing === 'scoop') scoop(floor);
    else if (doing === 'throw') hurl(floor);
    else if (doing === 'stoop') {
      const loose = floor.yard?.balls.loose;
      if (!item && since > BEND_S && loose && job?.kind === 'mend') {
        const { kind, tipX, tipY, thick, bend, full } = loose;
        const at = spotOf(floor.yard!, loose);
        item = { kind, ...at, tipX, tipY, thick, bend, long: full };
        job.found = true;
        floor.yard!.balls.take();
      }
      if (since > lasts) resume(floor);
    } else if (doing === 'aim' && shots > 0 && world.findTarget) {
      if (since > lasts && ready()) {
        shoot(floor);
        if (shots > 0) takeAim(world.findTarget, true);
        else begin('aim', RELOAD_S);
      }
    } else if (doing === 'putdown') {
      stand ??= putAt(x + facing * BESIDE * size, floor);
      if (since > lasts) decide(floor);
    } else if (doing === 'takeup') {
      if (since < lasts || pose.apart > 0.02) return 0;
      stand = null;
      pose.apart = springs.apart.set(0);
      if (wanted === 'wave') {
        wanted = null;
        begin('wave', WAVE_S);
      } else decide(floor);
    } else if (doing === 'lounge') {
      // Until the number is over, he just watches.
      if (since > lasts && (world.findTarget || world.quiet)) {
        slung = false;
        sinceShot = RESTLESS_S;
        wanted = 'wave';
        if (stand) fetchStand(floor);
        else begin('wave', WAVE_S);
      }
    } else {
      if (doing === 'dance' && Math.floor(since / 0.95) % 2 !== Number(facing < 0)) {
        if (since < lasts - 0.4) facing = -facing;
      }
      if (since > lasts) decide(floor);
    }
    return 0;
  }

  /** On his soles, until he stops. Snow sprays up in front of him. */
  function slide(seconds: number, floor: Floor): number {
    const end = Math.abs((speed < 0 ? floor.left : floor.right) - x);
    const fast = Math.max(0, Math.abs(speed) * Math.exp(-0.5 * seconds) - 24 * size * seconds);
    if (random() < seconds * 14) floor.row.press(x + facing * 9 * size, 3.2);
    if (since > 0.3 && Math.abs(speed) < 16 * size) {
      whim = { look: 0, eyes: 0.6, open: 0.6, wide: 1.15, brows: 0.7, smile: 1.2 };
      whimLeft = 1;
      begin('look', 1);
      return 0;
    }
    return Math.sign(speed) * Math.min(fast, Math.sqrt(2 * SLOW_DOWN * size * end));
  }

  /** He is where he can leave for the other floor. */
  function depart(): number {
    const { kind, to, wall, x: landing } = route!;
    if (kind !== 'jump' && !handsFree()) return 0;
    if (kind === 'fly') {
      if (Math.abs(landing - x) > 3) facing = landing < x ? -1 : 1;
      if (pose.turn !== facing) return 0;
      speed = 0;
      begin('fly');
    } else if (kind === 'climb') {
      facing = -wall!.side;
      if (pose.turn !== facing) return 0;
      here = null;
      speed = 0;
      pose.climbed = 0;
      begin('climb');
    } else if (kind === 'leap') jumpTo({ x: landing, y: to.y + HANG * to.size }, 6);
    else jumpTo({ x: landing, y: to.y });
    return 0;
  }

  /** Whatever he holds in his hand moves along with him. */
  function carryItem(seconds: number): void {
    if (!item || item.kind === 'hat' || doing === 'dress') return;
    const lifted = doing === 'stoop' ? Math.min(1, Math.max(0, since - BEND_S) / 0.25) : 1;
    item.x += (x + pose.turn * 15 * size - item.x) * smooth(lifted);
    item.y += (y + (dropOf(pose) - 40) * size - item.y) * smooth(lifted);
    // A nose points ahead, and a twig up.
    const angle = item.kind === 'arm' ? 1 : 0.1;
    item.tipX += (Math.cos(angle) * item.long * facing - item.tipX) * ease(13, seconds);
    item.tipY += (-Math.sin(angle) * item.long - item.tipY) * ease(13, seconds);
  }

  /** Go after the visible part of the page, and out of the way of the mouse. */
  function follow(seconds: number, floor: Floor): void {
    const { view, pointer } = world;
    hidden = inView(floor) ? 0 : hidden + seconds;
    const gone = y < view.top + 4 * size || y - TALL * size > view.bottom;
    if (gone && hidden > 0.15) return leave();
    if (settled < SETTLES_S) return;
    const idle =
      isPlay(doing) ||
      [
        'walk',
        'look',
        'dance',
        'wave',
        'lounge',
        'aim',
        'fetch',
        'slide',
        'call',
        'point',
      ].includes(doing);
    lost = inView(floor) ? 0 : lost + seconds;
    // It takes him too long to get back on foot. Falling is quicker.
    if (lost > LOST_S && (idle || doing === 'putdown' || doing === 'takeup')) {
      lost = 0;
      if (hat.state === 'lying') recallHat();
      return tumble();
    }
    if (!idle || (doing === 'walk' && route && inView(route.to))) return;
    if (hidden > 0.25 && pose.flash < 0.05) {
      if (hat.state === 'lying') recallHat();
      endJob();
      shots = 0;
      hops = 0;
      slung = true;
      if (cross(floor, () => true, true)) hidden = -4;
      // Too high up, so down it is.
      else if (y - TALL * size < view.top) tumble();
      return;
    }
    const on =
      pointer &&
      Math.abs(pointer.x - x) < 30 * size &&
      pointer.y < y + 6 &&
      pointer.y > y - TALL * size;
    poked = on ? poked + seconds : Math.min(0, poked + seconds);
    if (poked < 0.3 || job || doing === 'lounge' || hat.state !== 'on') return;
    // Someone wants to see what he is in front of.
    poked = -2.5;
    const room = pointer!.x < x ? floor.right - x : x - floor.left;
    const way = (pointer!.x < x ? 1 : -1) * (room > 90 * size ? 1 : -1);
    shots = 0;
    route = null;
    goal = within(x + way * between(110, 240) * size, floor);
    pace = PACE * 1.7;
    slung = true;
    begin('walk', 5);
  }

  /** Whether he can leave what he is doing for something that can't wait. */
  const mayInterrupt = () =>
    !job &&
    !route &&
    !fetching &&
    hat.state === 'on' &&
    (isPlay(doing) || ['walk', 'look', 'dance', 'wave', 'aim'].includes(doing));

  /** They are gone before they get to the edge of the canvas, below `floor`. */
  function drawPuffs(ctx: CanvasRenderingContext2D, list: readonly Puff[], floor: number): void {
    for (const puff of list) {
      const near = Math.min(1, Math.max(0, (108 - (puff.y - floor)) / 45));
      ctx.globalAlpha = (puff.spark ? 0.95 : 0.45) * near * (1 - puff.age / 1.1);
      ctx.fillStyle = puff.spark ? '#ffb53a' : '#aab2bd';
      circle(ctx, puff.x, puff.y, puff.size);
    }
    ctx.globalAlpha = 1;
  }

  return {
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get size() {
      return size;
    },
    get doing() {
      return doing;
    },
    get facing() {
      return facing;
    },
    pose,
    hat,
    get telling() {
      return doing === 'point' && job?.kind === 'tell' ? job.errand : null;
    },
    get scattered() {
      const between = pose.apart > 0 && pose.apart < 1;
      return hat.state !== 'on' || !!item || !!tossed || puffs.length > 0 || between;
    },
    get left() {
      return stand && pose.apart === 1 ? stand : null;
    },

    drawLeft(ctx, outfit) {
      if (!stand) return;
      drawPuffs(ctx, trail, stand.y);
      ctx.save();
      ctx.translate(stand.x, stand.y);
      ctx.scale(stand.size, stand.size);
      drawLeft(ctx, outfit, { ...stand, clock: pose.clock });
      ctx.restore();
    },

    step(seconds, next) {
      const changed = next.floors !== known;
      known = next.floors;
      world = next;
      since += seconds;
      if (world.findTarget) sinceShot += seconds;
      const rush = Math.abs(world.scrolling ?? 0);
      settled = rush > 30 ? 0 : settled + seconds;
      still = rush > 30 || world.pointer ? 0 : still + seconds;
      stayed += seconds;
      without = stand ? without + seconds : 0;
      if (doing === 'away') {
        if (settled < SETTLES_S || (arrived && since < 0.3)) return;
        enter();
        if (doing === 'away') return;
      }
      if (changed) look();
      if (stand) stepStand(stand, seconds);
      if (here) {
        if (
          !['climb', 'hang', 'hoist'].includes(doing) &&
          !(doing === 'jump' && since > CROUCH_S)
        ) {
          x = within(x, here);
          y = here.y;
          goal = within(goal, here);
        }
        follow(seconds, here);
        if (world.errand?.prompt && here && mayInterrupt()) decide(here);
      }
      // His size changes on the way, when he goes to where he is bigger.
      const flying = doing === 'fly' && !here;
      const nextSize =
        route && (doing === 'jump' || flying) ? route.to.size : (plan?.floor.size ?? size);
      size += (nextSize - size) * ease(7, seconds);
      const going = act(seconds, here);
      // It may have changed since.
      const now = doing as Doing;
      if (here && !['jump', 'climb', 'hang', 'hoist', 'fall', 'fly', 'away'].includes(now)) {
        move(going, seconds, here);
      }
      adjust(seconds);
      carryItem(seconds);
      blowScarf(seconds);
      swingStrap(seconds);
      putFeetDown(seconds);
      stepHat(seconds, here);
      swingTip(seconds);
      flyHat(seconds);

      for (const puff of [...puffs, ...trail]) {
        puff.age += seconds;
        puff.vx *= Math.exp(-3 * seconds);
        puff.vy = puff.vy * Math.exp(-3 * seconds) - 12 * seconds;
        puff.x += puff.vx * seconds;
        puff.y += puff.vy * seconds;
        if (!puff.spark) puff.size += 7 * size * seconds;
      }
      // Its smoke stays when he takes it.
      if (!stand || pose.apart < 1) [puffs, trail] = [[...puffs, ...trail], []];
      puffs = puffs.filter((puff) => puff.age < 1.1);
      trail = trail.filter((puff) => puff.age < 1.1);
    },

    draw(ctx, outfit) {
      if (doing === 'away') return;
      drawPuffs(ctx, puffs, y);
      const at = { x: x - pose.turn * pose.recoil * 3 * size, y };
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.scale(size, size);
      const { angle, flop, state } = hat;
      const where = { x: (hat.x - at.x) / size, y: (hat.y - at.y) / size };
      drawMan(ctx, outfit, pose, { ...where, angle, flop, worn: state === 'on' });
      const { draw } = GAMES[toy.play];
      if (draw && toy.grown > 0.03) {
        const drop = dropOf(pose);
        ctx.translate(0, drop);
        const held = [
          { x: pose.holdAX, y: pose.holdAY - drop },
          { x: pose.holdBX, y: pose.holdBY - drop },
        ] as const;
        draw(ctx, toy.time, held, toy.grown, outfit.scarf !== null);
      }
      ctx.restore();
      drawTossed(ctx);
      if (!item) return;
      if (item.kind !== 'hat') return drawShape(ctx, item);
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.angle);
      ctx.scale(item.size, item.size);
      // Snowmen and the logo get a Santa hat, whatever he wears.
      drawHat(ctx, OUTFITS.december, item.flop ?? hat.flop);
      ctx.restore();
    },
  };
}
