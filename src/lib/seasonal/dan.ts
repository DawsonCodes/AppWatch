/**
 * Dan, the sidekick. He is all over the page: when it opens he leans on the word
 * "updates", and after that he makes up his own mind, differently for everyone.
 * He wanders, runs until he trips, jumps between the words, the search box and
 * the cards, climbs up their sides, dances and looks around. He goes up on a bar
 * chart, too, and jumps from column to column. Everything gives way under his feet
 * (see ground.ts). When there is something to tell (see tips.ts), he goes there and
 * points at it.
 *
 * On New Year's Day and the Fourth of July he fires real rockets (see
 * fireworks.ts). Now and then a shot knocks his hat off, and he has to go and get
 * it. On Valentine's Day he has a bow instead, and shoots hearts (see danBow.ts).
 * In the snow he builds snowmen, and looks after them. On AppWatch's birthday he
 * brings a cake with a candle for every year, and blows them out (see danCake.ts).
 * At Easter he hides some of the eggs, and catches the ones that someone finds
 * (see danEggs.ts). In the fall he rakes the leaves into a pile, and jumps into it
 * (see danRake.ts). On April Fools' Day he plays tricks on us, and on himself (see
 * danPranks.ts), and flies with the propeller on his hat.
 *
 * He stays with the visible part of the page. When what he stands on goes away,
 * he falls, and when he is left behind, he comes back in from the outside.
 *
 * Positions are in px from the upper left corner of the page. What is drawn
 * around him is in his own units (see danLooks.ts), which are `size` px each.
 */

import type { Point } from './fireworks.ts';
import { angleOfFire, steepness } from './aim.ts';
import type { Board, Ride } from './danBoard.ts';
import { createBoard } from './danBoard.ts';
import { BROOM } from './danBroom.ts';
import {
  arrowAt,
  CARRIED,
  DRAWN_S,
  GRABS_S,
  leanFor,
  letGoAt,
  NOCKS_S,
  OUT_S,
  pullOf,
  restingBow,
  SHORTER,
  shotAt,
  STEEPEST,
} from './danBow.ts';
import type { Shot } from './danBow.ts';
import { ARROW } from './hearts.ts';
import type { Bare, Grip, Outfit, Pose } from './danLooks.ts';
import type { Row } from './ground.ts';
import { nearestPiece } from './ground.ts';
import { makeLeaf } from './leafLitter.ts';
import type { Leaf, Litter } from './leafLitter.ts';
import { drawLeaf } from './leafShapes.ts';
import {
  drawLantern,
  drawLight,
  LAMP_BESIDE,
  LAMP_HIGH,
  LAMP_IN_HAND,
  sprayLight,
  SWINGS,
  swinging,
} from './danNight.ts';
import type { Lamp } from './danNight.ts';
import {
  betweenRakes,
  CLONK_S,
  clonkedHands,
  clonkedPose,
  CARRIED_RAKE,
  drawRake,
  drawStars,
  GOES_ON_AT,
  handsInPile,
  higherHand,
  HITS_AT,
  IN_PILE_S,
  isTimeFor,
  LETS_GO_AT,
  LIES_AT,
  looksInPile,
  PEEKS_AT,
  PICKS_UP_AT,
  RAKES_FROM,
  READY_S,
  RUSTLES_AT,
  SHAKE_S,
  shaken,
  starsAt,
  STEPS_ON,
  STROKE_S,
  strokeAt,
  sunkAt,
  THROWN_TO,
  thrownRake,
  TOSS_S,
  tossAt,
  TOSSES_AT,
  wiggles,
} from './danRake.ts';
import type { RakeAt } from './danRake.ts';
import type { Bird } from './turkey.ts';
import type { Ball, Snowballs } from './snowballs.ts';
import { BITS, drawShape, hatFlop, shapeOf } from './snowman.ts';
import type { Bit, Shape } from './snowman.ts';
import { feastingPose, GOBBLED_AT, handFreeFromPie } from './danFeasts.ts';
import {
  BANG_LIFTS,
  BANG_S,
  bangFace,
  BANGS,
  CROWNED_AT,
  drawBang,
  drawCushion,
  drawPeel,
  drawWornGlasses,
  HITS_GROUND_AT,
  isBehindHim,
  PEEL_AT,
  PEEL_FLIES_AT,
  PEEL_LIES_AT,
  PRANKS,
  prankJumps,
  prankPose,
  SLIP_ROOM,
  SLIP_S,
  slipFace,
  slippedHands,
  slipPose,
  slipStars,
  SPINS_AT,
  SPUN_OFF_AT,
  STROLLS_AT,
  throwingHand,
  THROWS_AT,
} from './danPranks.ts';
import type { Spin } from './beanie.ts';
import { danced, dyeTime, FLINCHES, flexed, GAMES, hatLift, isPlay } from './danPlays.ts';
import { cheered, holdingUp, jackAt, JIG_S, jigOf, kissingHands } from './danPlays.ts';
import type { Play } from './danPlays.ts';
import {
  bowsToLight,
  CHANGED_AT,
  drawHatOnSheet,
  drawMatch,
  gripOnMatch,
  hatJumps,
  holdsMatch,
  KINDLE_S,
  kindlingHands,
  LIT_AT,
  spookedPose,
} from './danSpooks.ts';
import {
  BAG_FLIES_AT,
  bagAt,
  CORN_AT,
  drawBagFront,
  drawBagInside,
  drawHandful,
  FEED_S,
  feedingHands,
  feedingLean,
  feedingLook,
  HANDFULS_AT,
  HANDFULS_TO,
  hasHandful,
} from './cornBag.ts';
import {
  CHASED_S,
  CHASES_S,
  CHASING,
  chasingHands,
  drawMouthful,
  FLEEING,
  FLOPS_AT,
  HOLDS_AT,
  JUMPS_AT,
  heldAt,
  HUG_S,
  hugBends,
  huggingHands,
  MISSES_AT,
  MOST_POUNCES,
  MOUTH,
  MOUTHFUL,
  NEXT_CHASE_S,
  PANT_S,
  pantingAt,
  pantingHands,
  PARDONS_AT,
  POUNCE_AGAIN_S,
  POUNCE_ROOM,
  POUNCE_S,
  pounceAt,
  POUNCES_AT,
  pouncingFace,
  pouncingHands,
  SNEAKING,
  sneakingHands,
  SPITS_AT,
  WAITS_FOR_IT_S,
} from './danChase.ts';
import { footing, liftOf, plant, strideLength } from './danSteps.ts';
import { drawHat, drawLogoHat } from './danHats.ts';
import { bake, createFlames, drawCake, STAND } from './danCake.ts';
import type { Flames } from './danCake.ts';
import { aboveHeap, drawBasket, drawChick, IN_BASKET } from './danEggs.ts';
import type { Landing, Perch } from './eggFlight.ts';
import type { EggLook } from './eggs.ts';
import { CHICK_HIGH, drawEgg, EGG_LOOKS, EGG_MIDDLE, EGG_PX, PETALS } from './eggs.ts';
import { circle, during, mix, smooth, traceSparkle } from './drawing.ts';
import { createSpring, ease } from './springs.ts';
import { BRUSH, brushAt, drawBrush, drawPalette, STARTS_S, strokesFor } from './danPaint.ts';
import type { Painted, Paper, Strokes } from './danPaint.ts';
import { colorsFor, suits, TALLEST } from './danPictures.ts';
import type { Picture } from './danPictures.ts';
import type { PaintColor } from '../paintColors.ts';
import {
  drawFist,
  ARM,
  COSTUMES,
  HIPS,
  drawLeft,
  drawMan,
  dropOf,
  footOf,
  HANG,
  HAT_Y,
  headTop,
  launcherAt,
  mountAt,
  OUTFITS,
  SHRUG,
  SKIN,
  stanceOf,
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
  /** Going to his hat, and putting it back on. */
  | 'fetch'
  | 'pick'
  /** Putting the launcher down, and picking it up again. */
  | 'putdown'
  | 'takeup'
  /** Whistling for it, when it is too far away. */
  | 'call'
  /** Swinging the carrot off his back, and slinging it onto it. */
  | 'unstrap'
  | 'strap'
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
  /** Up and over to something with his launcher for a jetpack, or on top of it. */
  | 'fly'
  | 'ride'
  /** Sliding along after a run. */
  | 'slide'
  /** At what he has to tell something about. */
  | 'point'
  /** Getting some paint, and painting with it. */
  | 'dip'
  | 'paint'
  /** Putting the cake down, making a wish, and blowing out the candles. */
  | 'serve'
  | 'wish'
  | 'blow'
  /** Putting an egg into the grass, and asking us not to tell anyone. */
  | 'hide'
  | 'hush'
  /** Holding out his basket for an egg that someone has found, and watching one hatch. */
  | 'catch'
  | 'marvel'
  /** Raking leaves, being proud of the pile, and getting ready to run and jump into it. */
  | 'rake'
  | 'admire'
  | 'ready'
  | 'dash'
  /** Throwing the rake down, and stepping on it. */
  | 'clonk'
  /** In there, and shaking them off afterwards. */
  | 'buried'
  | 'shake'
  /** Throwing up an armful of them. */
  | 'toss'
  /** Lighting a pumpkin with a match. */
  | 'kindle'
  /** After the turkey, down on his belly without it, away from it, and out of breath. */
  | 'chase'
  | 'pounce'
  | 'flee'
  | 'pant'
  /** Throwing corn, sneaking up on it, and having it in his arms. */
  | 'feed'
  | 'sneak'
  | 'hug'
  /** Throwing the peel of his banana away, and slipping on it. */
  | 'slip'
  | Play;

/** The side of something he can climb: -1 is its left side. */
export interface Wall {
  x: number;
  side: number;
  bottom: number;
}

/** From here to there. */
export interface Stretch {
  left: number;
  right: number;
}

/** The snow on a floor. */
export interface Yard {
  x: number;
  y: number;
  width: number;
  /** How deep it is, on average, and in one spot. There is none beside it, or where it has been swept off. */
  depth: number;
  depthAt(x: number): number;
  balls: Snowballs;
  /** Where nothing is right above it, which a snowman would stand behind. */
  open: readonly Stretch[];
}

/** The leaves on a floor. */
export interface Bed {
  x: number;
  y: number;
  width: number;
  leaves: Litter;
  /** Where nothing is right above it, which a pile would be behind. */
  open: readonly Stretch[];
}

/** Something he can walk on. */
export interface Floor {
  left: number;
  right: number;
  y: number;
  /** How big he is there, and whether that is bigger than anywhere else. */
  size: number;
  big?: true;
  row: Row;
  walls: readonly Wall[];
  /** How much he likes to be there: 1 is as usual. */
  charm: number;
  /** Where he can lean against a word: its end, and which way he leans. */
  lean?: { x: number; side: number };
  /** Where what he rides on waits for him, if he does. */
  shelf?: number;
  yard?: Yard | undefined;
  bed?: Bed;
  /** There is no edge to sit on. */
  flat?: true;
  /** It is made of cards that may change places. */
  loose?: true;
  /** The chart that it belongs to: one of its columns, or what they stand on if it is `flat`. */
  chart?: unknown;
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
  /** He is so happy about it that he dances, and doesn't point at anything. */
  glad?: boolean;
  /** Someone is about to press it: he goes on for as long as that. */
  held: boolean;
  /** He has said it. */
  done: () => void;
}

/** The bottom of the page in MS Paint: its colors, and a wall for his pictures. */
export interface Studio {
  /** The colors are something to stand on. */
  colors: Floor;
  /** Which one is there, and where the middle of one is. */
  colorAt(x: number): PaintColor;
  whereIs(color: PaintColor): number;
  /** The free parts of the wall that he can get at, and from where. */
  walls: readonly (Stretch & { top: number; bottom: number; floor: Floor })[];
  /** What is on it, and where its upper left corner is. */
  paper: Paper;
  corner: Point;
  /** What he can paint today, and what suits the day the best. */
  pictures: readonly Picture[];
  likes(picture: Picture): boolean;
  /** Someone wants to see him paint with this one. He takes it only once. */
  readonly pick: PaintColor | null;
  take(): PaintColor | null;
}

/** Some grass, and whether there is room for an egg in it. */
export interface Nest {
  /** What it is called in the hunt. */
  place: string;
  free: boolean;
  /** What it grows on, and where on that the egg goes. */
  floor: Floor;
  x: number;
  /** How much of an egg is out of sight in it, and how that is turned, in radians. */
  deep: number;
  angle: number;
}

/** One of the pumpkins that stand around on Halloween. */
export interface Gourd {
  id: string;
  lit: boolean;
  /** What it stands on, where its middle is on that, and how many px one of its units has. */
  floor: Floor;
  x: number;
  size: number;
}

/** What there is to do for him in the egg hunt (see eggHunt.ts). */
export interface Meadow {
  /** The next egg that he has to hide, if there is one, and whether it is the only one left. */
  next: EggLook | null;
  waits: boolean;
  nests: readonly Nest[];
  hide(place: string): void;
  /** What has been found is in his basket. */
  basket: readonly EggLook[];
  /** So many have hatched, and sit on his head. */
  chicks: number;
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
  /** It is dark out there. */
  night?: boolean;
  /** It is snowing. */
  cold?: boolean;
  errand?: Errand | null;
  /** Where a hat is missing on the logo, which one, and what to do once he has put it there. */
  crown?: (Point & { size: number; angle: number; hat: Outfit; put: () => void }) | null;
  /** How fast the page is being scrolled, in px per second. */
  scrolling?: number;
  /** The cards are changing places. The floors stay as they were until that is over. */
  shuffling?: boolean;
  /** The mouse, if it has just been moved. */
  pointer?: Point | null;
  studio?: Studio | null;
  /**
   * The parts of the floors that a cake can stand on, if it is that wide to each side of its
   * middle, and that high: there is nothing behind it. Without this, that is all of them.
   */
  findTables?: ((wide: number, high: number) => readonly Table[]) | undefined;
  /** He doesn't come in with his cake yet: everyone looks at something else. */
  waits?: boolean;
  /** Easter: an egg hunt is on. */
  garden?: Meadow | null;
  /** Halloween: the pumpkins that he can get at, and what lights one. */
  patch?: { pumpkins: readonly Gourd[]; light(id: string): void } | null;
  /** Thanksgiving: the turkey, once it is there. */
  turkey?: Bird | null;
  /** April Fools' Day: turns a letter upside down, and throws a pie at the screen from there. */
  turnOver?: (letter: unknown) => void;
  splat?: (from: Point, size: number) => void;
}

/** Where a cake can stand. */
export interface Table extends Stretch {
  floor: Floor;
  /** How much of him and of what he says is in front of nothing there: 0 to 1. */
  roomAt?(x: number): number;
}

interface Puff extends Point {
  /** Glowing, on its way down. */
  spark?: true;
  /** One of a flower, in this color. */
  petal?: string;
  /** It twinkles, in this color. */
  star?: string;
  vx: number;
  vy: number;
  size: number;
  age: number;
}

/** Of a banana, by its end. */
interface Peel extends Point {
  /** In his hand, through the air to behind him, there, up from under his foot, on his hat, and away. */
  at: 'hand' | 'flies' | 'lies' | 'up' | 'on' | 'off';
  angle: number;
  /** Where it was thrown from, or flew up from, and for how long it has been off. */
  from: Point;
  vx: number;
  vy: number;
  gone: number;
  /** When he has stepped on it. */
  trod: number;
}

interface Hat extends Point {
  angle: number;
  /** Which way the tip of a Santa hat hangs: -1 to 1, with 0 straight up. */
  flop: number;
  /** How much higher than usual it is, or lower (below 0) when he lands with it. */
  bob: number;
  /** Its propeller, if it has one. */
  spin: Spin;
  /** On his head, on its way down, on the floor, or in his hand on its way back. */
  state: 'on' | 'falling' | 'lying' | 'carried';
}

/** On his way to somewhere else. */
interface Route {
  kind: 'jump' | 'leap' | 'climb' | 'fly';
  to: Floor;
  key: unknown;
  x: number;
  wall?: Wall;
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
  flight: {
    from: Point;
    to: Point;
    side: number;
    since: number;
    time: number;
    /** How much of the way is left, from 1 to 0. */
    left: number;
  } | null;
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
  | { kind: 'tell'; from: number; errand: Errand }
  | { kind: 'dip'; from: number; way: number }
  | { kind: 'paint'; from: number; way: number }
  /** The cake goes there, or its candles are burning. */
  | { kind: 'serve'; from: number; way: number; at: number }
  | { kind: 'blow'; from: number; way: number }
  /** There is some grass for an egg. */
  | { kind: 'hide'; from: number; way: number; place: string }
  /** `done` once it is on. */
  | { kind: 'kindle'; from: number; way: number; id: string; done: boolean }
  /** There is room for some corn, or the turkey is there for him to pick it up. */
  | { kind: 'corn'; from: number; way: number }
  | { kind: 'cuddle'; from: number; way: number }
  /**
   * The leaves on both sides of a spot get there, first the ones to that side. Before that, he
   * parks his launcher where it isn't in his way.
   */
  | {
      kind: 'rake';
      from: number;
      way: number;
      spot: number;
      park: number | null;
      sides: { way: number; from: number }[];
    }
  /** Where he starts to run, to jump into the pile. */
  | { kind: 'dive'; from: number; way: number; spot: number; ready?: true };

interface Tray {
  size: number;
  /** From its middle to its side, and from its foot to its top, in px. */
  wide: number;
  high: number;
  floor: Floor | null;
  /** How many of its candles burn. */
  burning: number;
}

/** The cake, with its foot at this spot. */
interface Cake extends Point {
  size: number;
  flames: Flames;
  /** He has it in his hands, and for how long it has been around. */
  held: boolean;
  age: number;
  /** What it stands on, which piece of it, and how high that was. */
  floor: Floor | null;
  key: unknown;
  base: number;
  /** Out of view it waits there for someone to come back. */
  waits: boolean;
  /** How far it is tipped over, in radians, and how fast that changes. */
  tilt: number;
  tips: number;
  /** How fast it moves to the side, in his units per second, and how fast it falls, in px. */
  speed: number;
  drop: number;
  /** How often he has blown out its candles, and how long until they go on again. */
  blown: number;
  relights: number;
}

/** An egg on its way into the grass, by its middle. */
interface Gift extends Point {
  look: EggLook;
  angle: number;
  /** For how long he has had it in his hands. */
  age: number;
  /** Where it belongs, and how long it has been there. */
  nest: Nest;
  hidden: number;
}

/** What he paints, from the idea on. */
interface Art {
  picture: Picture;
  color: PaintColor;
  /** Someone has asked for it. */
  asked: boolean;
  /** It is on his brush. */
  dipped: boolean;
  /** How often he has set out for where he has to be. */
  tries: number;
  strokes: Strokes;
  /** Once he has found a place for it: how far he is, and on which side of it he stands. */
  painted: Painted | null;
  side: number;
  /** From which floor (see placeOf). */
  from: unknown;
  /** How many dabs of it are on the wall. */
  done: number;
}

export interface Dan {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** What he stands on. */
  readonly floor: Floor | null;
  readonly doing: Doing;
  /** Which way he faces: 1 is right. */
  readonly facing: number;
  readonly pose: Readonly<Pose>;
  readonly hat: Readonly<Hat>;
  /** What he is telling right now. */
  readonly telling: Errand | null;
  /** He has something to do that can't wait: a picture to paint, or a cake to take care of. */
  readonly busy: boolean;
  /** What he stands on or is on his way to, or null while he falls or isn't around. */
  readonly holdsOn: { key: unknown; x: number } | null;
  /** Out of view he goes. He comes back when he can. */
  leave(): void;
  /** The cake, when he doesn't have it in his hands: its foot, what that stands on, and how big it is. */
  readonly cake: Readonly<Point & Tray> | null;
  drawCake(ctx: CanvasRenderingContext2D): void;
  /** Someone has lit its candles again. */
  lightCake(): void;
  /**
   * An egg that someone has found comes from there. Gives where it lands in his basket and how
   * big it is in there, in px, or null if he can't catch it now.
   */
  catchEgg(from: Point): Landing | null;
  /**
   * Something is about to hatch, or has: that is where it is right now. He watches it until
   * there is nothing there any more. Gives where it can sit on his head, if he is around.
   */
  watch(at: Point | null): Perch | null;
  /** What he is dressed up as on Halloween: one of COSTUMES. */
  readonly costume: number;
  /** Something of his is flying around, further away from him than `REACH`. */
  readonly scattered: boolean;
  /** Whether he puts a hat on the logo: then he is in front of the header, and not behind it. */
  readonly reachesUp: boolean;
  /** Where his launcher is when he doesn't have it on him, and whether its smoke is far from it. */
  readonly left: Readonly<Point & { size: number; smokes: boolean }> | null;
  drawLeft(ctx: CanvasRenderingContext2D, outfit: Outfit): void;
  step(seconds: number, world: World): void;
  draw(ctx: CanvasRenderingContext2D, outfit: Outfit, sprays?: boolean): void;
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
const WAVES_HIGH_S = 2;
/** He never goes longer than this without firing, unless he is busy. */
const RESTLESS_S = 6;
const RELOAD_S = 0.5;
/** The same with his bow. He is slower with that, and has more to look at. */
const BOW_RESTLESS_S = 9;
/** He never points it lower than this, in radians above level. */
const LOWEST = 0.06;
/** How he carries the launcher, in radians above level. */
const CARRY = 0.55;
/** He doesn't aim at anything closer to him sideways than this. */
const NEAREST = 90;
const BOW_NEAREST = 170;
/** He bends his knees before a jump, and again when he lands. */
const CROUCH_S = 0.17;
/** How far above the higher floor he gets. */
const JUMP_ABOVE = 24;
/** When cards move away under his feet. */
const STARTLED_ABOVE = 40;
const JUMP_GRAVITY = 500;
/** How high he can jump up to, how high if he only has to grab it, and how far across. */
const JUMP_UP = 125;
const LEAP_UP = 300;
const JUMP_ACROSS = 260;
/** And how far down. */
const JUMP_DOWN = 400;
/** Everything this close above or below him is still the same part of the page. */
const AROUND = 120;
/** On something as narrow as this he can't go anywhere, or put anything down. */
const NARROW = 40;
/** His legs dangle this far down when he sits. */
const DANGLE = 15;
/** How fast he climbs, and how far from a wall he is. */
const CLIMB = 128;
const GRIP = 10;
const HOIST_S = 0.72;
const FALL_GRAVITY = 1150;
const FASTEST_FALL = 900;
/** What he stands on may move this far without him falling off. Columns only this far without a start. */
const SHIFT = 60;
const JOLT = 6;
/** How tall he is with his hat on. */
export const TALL = 90;
/** How far he and what he holds get from his feet: to each side, up and down. */
export const REACH = { side: 80, up: 122, down: 30 };
/** How long a rocket flies: this, and longer the further it goes. */
const FLIGHT_S = 0.75;
const FLIGHT_PER_PX = 1 / 1100;
/** And an arrow. */
const ARROW_S = 0.42;
const ARROW_PER_PX = 1 / 950;
/** How often a shot knocks his hat off, and how it falls. */
const HAT_LOST = 0.15;
const BOW_HAT_LOST = 0.06;
/** How often he blows a kiss after his last arrow. */
const KISSES_AFTER = 0.15;
const HAT_GRAVITY = 420;
const HAT_THROW = 130;
/** How far the middle of its brim is off the floor when it lies there. */
const HAT_RESTS = 2.8;
/** Bending down for something, and putting it where it belongs. */
const BEND_S = 0.45;
const PUT_ON_S = 0.6;
const LIFT_S = 1.25;
/** He gets to his new size in this time, when he is already there. */
const GROWS_S = 0.4;
/** He may be out of view for this long before he takes a shortcut. */
const LOST_S = 1.1;
const PUT_DOWN_S = 0.75;
const TAKE_UP_S = 0.8;
/** How far away he puts the launcher down. */
const BESIDE = 21;
/** It fires up this long before it takes off. */
const WARMS_UP_S = 0.45;
const WHISTLE_S = 0.5;
/** He reaches for the carrot this long before he takes it off his back, or puts it there. */
const REACHES_S = 0.2;
/** Where he holds it, from its leaves: next to his head, and by its tip when it is behind him. */
const BY_LEAVES = 14;
const BY_TIP = 46;
/** How often he puts it on his back again after a ride. If not, it goes into its letter. */
const KEEPS = 0.7;
const DRESS_S = 1;
/** Picking up a handful of snow, and throwing it: when he lets go, as a share of it. */
const SCOOP_S = 0.6;
const THROW_S = 0.85;
const LET_GO = 0.66;
/** Down, back and up behind his head by then, and this is when he lowers that arm again. */
const WOUND_UP = 0.42;
const SWUNG = 0.86;
/** From the middle of his hand to the middle of the ball. */
const FINGERTIPS = 5;
const THROW_SPEED = 430;
const BALL_GRAVITY = 900;
/** Where the hand is that picks up a handful of snow, after that much of the time. */
const scoopedAt = (part: number) => {
  const rises = smooth(Math.max(0, part - BEND_S / SCOOP_S) / (1 - BEND_S / SCOOP_S));
  return { ahead: GRABS_AT - rises, up: 3 + 33 * rises, holds: rises };
};
/** The same as it throws that: below his shoulder to behind his head, over that, and down again. */
const swungAt = (part: number) => {
  const back = smooth(Math.min(1, part / WOUND_UP));
  const over = smooth(Math.min(1, Math.max(0, part - WOUND_UP - 0.03) / (SWUNG - WOUND_UP - 0.05)));
  // In degrees, with 0 ahead of him and 90 above his head.
  const angle = ((-45 - 165 * back - 212 * over) / 180) * Math.PI;
  const far = 20 + 7 * back;
  return { ahead: far * Math.cos(angle), up: 50 + far * Math.sin(angle), holds: 1 };
};
/** How far next to what he points at he stands, and how high his shoulders are. */
export const POINTS_FROM = 64;
const SHOULDERS = 48;
/** Taking out a hat for the logo, how high he holds it, and how far he can toss it. */
const CROWN_S = 0.75;
const HOLDS_UP = 77;
const HOLDS_OUT = 21;
const TOSS = 290;
/** How often he flies somewhere just for fun, and with his bow, rides there. */
const FLIES = 0.14;
const RIDES = 0.3;
/** Firing up his jetpack, and how fast he flies. */
const IGNITE_S = 0.55;
const FLYING = 185;
/** With the propeller on his hat that takes longer, and he does it more often. */
const WINDS_UP_S = 0.95;
const FLIES_BY_HAT = 0.42;
/** How fast that turns then, in radians per second. */
const WHIRLS = 46;
/** From the middle of his hat to where he holds on to it, and what his fingers are around there. */
const BRIM = 10.4;
const ON_BRIM: readonly [Grip, Grip] = [
  { angle: -Math.PI / 2, side: 1, thick: 1.8 },
  { angle: -Math.PI / 2, side: -1, thick: 1.8 },
];
/** Getting onto it when it carries him, how fast that goes, and how far its nose goes up and down. */
const HOP_S = 0.46;
const RIDING = 290;
const PITCHES = [-0.42, 0.62] as const;
/** How far ahead of him it waits for that, in the middle. */
const AHEAD = 27;
/** How far he is turned away from us on it, in radians. */
const RIDES_TURNED = 0.62;
/** The same on the broom, and how far ahead of him he holds on to its handle. */
const SITS_TURNED = 0.4;
const HOLDS_BROOM = [20, 14.5];
/** What it leaves behind. */
const STARDUST = ['#ff9a2e', '#a878ff', '#ffc933', '#8fce4a'] as const;
/** How far from what he flies over he stays. */
const CLEAR = 65;
/** Sliding: how fast he has to run for it, and how much room he needs. */
const SLIDES_FROM = 126;
const SLIDE_ROOM = 230;
/** After this long without anyone moving the mouse or scrolling he may doze off. */
const DOZES_S = 12;
const DOZES_AT_NIGHT_S = 4;
/** With his lantern in one hand he can do that. */
const WITH_LAMP: Doing[] = ['walk', 'look', 'jump', 'stumble', 'swing'];
/** For these he puts it down next to him, like for whatever he plays. */
const LAMP_WAITS: Doing[] = [
  ...(['lounge', 'wave', 'point', 'call', 'takeup', 'aim', 'crown', 'slip'] as const),
];
/** What he only does on Halloween, and how long it is from one pumpkin to the next. */
const ONLY_SPOOKS: string[] = ['haunt', 'treat', 'spider', 'disguise', 'kindle'];
const NEXT_PUMPKIN_S = 14;
const GLAD: Partial<Face> = { look: 0, eyes: 0.5, open: 0.6, wide: 1.15, brows: 0.7, smile: 1.2 };
/** What takes too much of him late in the evening. */
const LIVELY: string[] = ['run', 'flip', 'jacks', 'slide', 'skip', 'dance', 'flex'];
/** What he does with the turkey. */
const HUNTING: string[] = ['chase', 'corn', 'cuddle', 'flee'];
/** The rest of what he only does on Thanksgiving. */
const ONLY_FEASTS: string[] = ['pie', 'football', 'gobble'];
/** On April Fools' Day. For a pie he waits until nobody has done anything for this long. */
const ONLY_PRANKS: string[] = [...Object.keys(PRANKS), 'bang'];
const NOBODY_MOVES_S = 5;
const CONFETTI = ['#ef4444', '#ffcf3a', '#3b82f6', '#38b777', '#f0588a'] as const;
const FEEDS_AGAIN_S = 14;
const YAWNS: Partial<Face> = { eyes: 0.06, open: 0.95, wide: 0.72, brows: 0.7, smile: 0, look: 0 };
/** Snow this deep is enough for a snowman, who needs this much room on both sides. */
const ENOUGH_SNOW = 4;
/** How deep it has to be for a snowball, and how far ahead of him he takes it from. */
const HANDFUL = 2;
const GRABS_AT = 15;
const ELBOWS = 30;
/** How fast he rolls a snowball. */
const ROLLING = 44;
/** Getting some paint, and when his brush is in it. */
const DIP_S = 1.05;
const DIPS_AT = 0.62;
/** How big the squares of his pictures are, and how far from them he stands. */
const SQUARE = 3.45;
const PAINTS_FROM = 12;
/** Between his pictures, in px. */
const FRAME = 10;
/** So many of his steps leave a print after he was in some paint. */
const PRINTS = 9;
/** He paints again after this long. */
const INSPIRED_S = 34;
/** How far the foot of the cake is off the ground while he carries it. */
const CAKE_UP = 21;
/** Putting it down, and when it stands there. */
const SERVE_S = 1.15;
const SERVED_AT = 0.72;
const WISH_S = 2.1;
/** One breath: he takes it, and then he blows for a while. How many candles that is good for. */
const BREATH_S = 1.65;
const BLOWS_AT = 0.62;
const BLOWS_S = 0.78;
const PER_BREATH = 9;
const MOST_BREATHS = 4;
/** Those are trick candles: they go on again after so many seconds. The last time, he gives up. */
const RELIGHTS_S = [12, 30, 70] as const;
/** He has nothing else to say for this long when the candles still burn. */
const PATIENT_S = 40;
/** He takes out another cake this long after the last one was gone. */
const NEXT_CAKE_S = 14;
/** Putting an egg into the grass, when it is there, and how far from it he stands. */
const HIDE_S = 1.6;
const HIDDEN_AT = 0.85;
const HIDES_FROM = 23;
/** His finger is on his lips for this long. */
const HUSH_S = 1.9;
/** He leaves the next egg in his pocket for this long. */
const NEXT_EGG_S = 11;
/** He doesn't stay in front of one that lies there: he is at least this far to one side of it. */
const CLEAR_OF_EGG = 26;
/** Hopping along like a bunny: how high, how far, and with how much room to one of his sides. */
const BUNNY = { high: 15, near: 28, far: 40, room: 120 };
/** He is quicker to do that again than any other jump. */
const BUNNY_CROUCH_S = 0.11;
/** How far ahead of him he holds an egg, and how far its middle is off the ground. */
const HUGS = { ahead: 13, up: 35 };
/** The same for the foot of his basket. */
const HOLDS = { ahead: 19, up: 30 };
/** An egg takes at least this long to get there, and that is how much longer he looks at it. */
const CATCHES_S = 1.2;
const CATCH_PER_PX = 1 / 1500;
const ADMIRES_S = 1.5;
/** So long does it take to get out his basket, and for an egg to fall down into that. */
const BASKET_S = 0.34;
const FALLS_S = 0.1;
/** How big the chick on his hat is, and how far its middle is above the edge of that. */
const CHICK_SIZE = 0.56;
const CHICK_UP = 14.4;
const MOST_CHICKS = 3;
/** So long does he look up when it has landed there. */
const GASPS_S = 1.5;

/** He rakes together what lies this far to both sides, and there have to be so many leaves. */
const RAKES_WIDE = 165;
const ENOUGH_LEAVES = 15;
const ENOUGH_TO_SIDE = 5;
/** A pile of this many is worth jumping into, and with this many it is big enough. */
const SOFT_PILE = 22;
const BIG_PILE = 46;
/** How much of a run-up he takes, at least and at most, and from how far away he jumps in. */
const RUN_UP = [128, 172] as const;
const DIVES_FROM = 88;
const DIVES_ABOVE = 47;
const DASHES = 2.25;

/** The page has to have stopped this long before he comes after it. */
const SETTLES_S = 0.3;

const SMOKE = '#aab2bd';

/** Where he holds his palette: ahead of him, and that high. */
const PALETTE_AT = [8.5, -34] as const;
/** How big the squares of a picture are next to a floor. */
const squareOn = ({ size }: Pick<Floor, 'size'>) => Math.max(2, Math.round(SQUARE * size));
/** How far up and down he paints there, if the wall goes on for that long. */
export const wallAt = (floor: Pick<Floor, 'size' | 'y'>) => ({
  top: floor.y - SHOULDERS * floor.size - (TALLEST * squareOn(floor)) / 2,
  bottom: floor.y - 10 * floor.size,
});

/** How quickly a hand goes from one thing to the next, and what is too far to be the same thing. */
const HAND_OVER = 26;
const HAND_JUMP = 5;

type Face = Pick<
  Pose,
  | 'look'
  | 'gaze'
  | 'eyes'
  | 'wink'
  | 'brows'
  | 'frown'
  | 'quirk'
  | 'open'
  | 'wide'
  | 'smile'
  | 'puff'
  | 'teeth'
>;

const BLINK_S = 0.16;
const STARTLED: Partial<Face> = {
  ...{ eyes: 1.35, brows: 1, frown: -1 },
  ...{ open: 0.8, wide: 0.65, smile: -0.5 },
};
const CATCHES_FLAKES: Partial<Face> = { look: 0, gaze: 1, open: 0.75, wide: 0.6, brows: 0.5 };
/** For all of these, the launcher has to be on his back. */
const HANDS_FULL: Doing[] = [
  ...(['lounge', 'wave', 'climb', 'hang', 'hoist', 'fall', 'fly', 'slide', 'away'] as const),
];
/** For these he folds his hands. */
const FOLDED: Doing[] = ['wish', 'marvel'];
/** His hands go somewhere, but there is nothing in them. */
const along = (): readonly [Bare, Bare] => ['along', 'along'];
const onLegs = (_since: number, turn: number): readonly [Bare, Bare] => [
  -0.25 * turn,
  -0.25 * turn,
];
/** In front of him, like a bunny. */
const PAWS = [0, 0] as const;
const BARE_HANDS: Partial<Record<Doing, (since: number, turn: number) => readonly [Bare, Bare]>> = {
  ...{ dance: along, jacks: along, slide: along, cheer: along, juggle: along, nap: along },
  ...{ ride: along, disguise: along, spider: along, football: along, gobble: along },
  ...{ roll: along, lift: along, stoop: along, scoop: along, throw: along, warm: along },
  ...{ chase: along, pounce: along, sneak: along, buried: along, toss: along },
  // One arm is under the turkey, and the other hand on its back.
  hug: (_since, turn) => [-1.3 * turn, 'along'],
  // One hand is on the bag of corn until he throws that, too.
  feed: (since) => [since > BAG_FLIES_AT ? 'along' : null, 'along'],
  pie: (since) => [null, handFreeFromPie(since) ? 'along' : null],
  // He feels whether his own ears are still there.
  nibble: () => ['along', null],
  // Of what he has in the other one he pulls something off, throws it, or puts it down.
  ...{ nuts: () => [null, 'along'], banana: () => [null, 'along'] },
  disguised: (since) => (since > 1.2 && since < 5.9 ? ['along', 'along'] : [null, null]),
  cushion: (since) => [since > 2.35 ? 'along' : null, since > 3.3 ? 'along' : null],
  creampie: (since) => ['along', since > THROWS_AT ? 'along' : null],
  slip: (since, turn) =>
    since < 0.8
      ? [since > PEEL_FLIES_AT ? 'along' : null, null]
      : [1.5 * Math.sign(turn), 1.5 * Math.sign(turn)],
  // He covers his mouth, and rubs one of his eyes.
  yawn: (since) => ['fist', since < 2.28 ? 'along' : 'fist'],
  stargaze: () => ['along', null],
  // The other one has the bucket.
  treat: () => [null, 'along'],
  flex: () => ['fist', 'fist'],
  // One has the match until it is out, and the other one is around the flame.
  kindle: (since) => [since > LIT_AT + 0.1 ? 'along' : null, 'along'],
  // Two fingers in his mouth, to whistle.
  call: () => ['fist', null],
  ...{ blow: onLegs, pant: onLegs },
  // Next to him, flat on what he sits on.
  ...{ sit: () => [1.5, -1.5], yoyo: () => [null, 'along'] },
  photo: (since) => [holdingUp(since) < 0.4 ? 'along' : null, null],
  // Open as he reaches for an arrow, and when he has just let go of the string.
  aim: () => ['along', null],
  kiss: (since) => {
    const { near, far } = kissingHands(since);
    return [far, near];
  },
};
/** As far to the side as he gets with his hands. */
const WIDE_ARMS = 34;
/** And that far, when he points his launcher there. */
const WITH_LAUNCHER = 62;
/** So far behind him the launcher swings on his back. */
const SWINGS_BACK = 36;
/** Over the cake: from where to where, how close he may be for that, and how high above it. */
const LEAPS_FROM = 24;
const LEAPS_NEAR = 14;
const LEAPS_OVER = 9;
/** How much room he takes in the air: to each side, up to his fist, and down to his flames. */
const IN_THE_AIR = { wide: 30, tall: 102, low: 26 };
/** How high he flies, and how much of the way across he is early on, and late. */
interface Curve {
  top: number;
  early: number;
  late: number;
}
const STRAIGHT: Curve = { top: 0, early: 0, late: 1 };
/** Early and late, from the usual one to the ones that are only there to miss the cake. */
const CROSSINGS: readonly (readonly [early: number, late: number])[] = [
  [0, 1],
  // First over and then down, or first up and then over.
  [0.5, 1],
  [0, 0.5],
  [0.5, 1.3],
  [-0.3, 0.5],
  // And more of both.
  [1, 1],
  [0, 0],
  [1, 1.4],
  [-0.4, 0],
];
/** Just above his knees, to blow as hard as he can. */
const BLOWS_WITH: readonly [Point, Point] = [
  { x: 5.2, y: -22 },
  { x: 3, y: -21 },
];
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

/** What he has with him today. */
export interface Gear {
  /** An arrow starts where the middle of his bow is, and is drawn as big as he is. */
  bow?: boolean;
  /** What he calls to ride on: his launcher, when there is no room for it on his back, a carrot or a broom. */
  rides?: Ride;
  /** So many are on the cake that he brings. */
  candles?: number;
  /** He is dressed up, and up to no good (see danSpooks.ts). */
  spooks?: boolean;
  /** He is after the turkey (see danChase.ts). */
  feast?: boolean;
  /** He plays tricks, and flies with his hat (see danPranks.ts). */
  pranks?: boolean;
}

/** `fire` sends something from one spot to another in that many seconds. */
export function createDan(
  fire: (from: Point, to: Point, seconds: number, size: number) => void,
  random: () => number = Math.random,
  gear: Gear = {},
): Dan {
  const { bow: hasBow = false, rides, candles = 0 } = gear;
  const { spooks = false, feast = false, pranks = false } = gear;
  let x = 0;
  let y = 0;
  let size = 1;
  /** How much of the way to where he is bigger or smaller he has behind him. */
  let grown = 0;
  /** Whether he is big by now, and has already shown that off. */
  let big = false;
  let bragged = false;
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
  /** His speed a moment ago. */
  let spedAt = 0;
  /** How far he has walked in this step, and where his feet are while he does. */
  let walked = 0;
  const feet = [footing(), footing()] as const;
  /** How he gets to another floor, once he is at `goal`. */
  let route: Route | null = null;
  let jump = {
    ...{ from: { x: 0, y: 0 }, to: { x: 0, y: 0 } },
    ...{ above: 0, peak: 0, up: 0, time: 0, gravity: 0 },
  };
  /** He `floats` down when he comes from above with the cake. */
  let flight = { from: { x: 0, y: 0 }, curve: STRAIGHT, time: 1, vx: 0, vy: 0, floats: false };
  /** What he rides on, and how he does that. */
  const board = rides ? createBoard(rides) : null;
  /** The carrot and the broom have a strap: they can be on his back, and at first they are. */
  const straps = rides === 'carrot' || rides === 'broom';
  /** He sits on that one. */
  const sits = rides === 'broom';
  let worn = straps;
  /** The side of him that it is on when he picks it up. */
  let berth = 1;
  const RESTLESS = hasBow ? BOW_RESTLESS_S : RESTLESS_S;
  let voyage = { from: { x: 0, y: 0 }, start: { x: 0, y: 0 }, time: 1, pitch: 0 };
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
  /** He has only just let go of the last arrow when he takes the next one. */
  let again = false;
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
  /** What he is dressed up as (see COSTUMES), and how long ago he has lit a pumpkin. */
  let costume = spooks ? Math.floor(random() * COSTUMES.length) : 0;
  let sinceLit = NEXT_PUMPKIN_S - 4;
  /**
   * The turkey: whether it knows that he is after it, for how much longer he is, how often he has
   * jumped at it this time, how often he has missed it, for how much longer he runs away, and whether
   * he has given it some corn yet.
   * And how long all of that is ago.
   */
  const hunt = {
    ...{
      begun: false,
      on: false,
      left: 0,
      pounces: 0,
      misses: 0,
      scared: 0,
      beside: 0,
      pardoned: false,
      fed: false,
    },
    ...{ sinceChase: NEXT_CHASE_S - 2, sincePounce: 9, sinceFed: 9 },
  };
  /** Whether he has the launcher on his back while he wanders around. */
  let slung = false;
  let job: Job | null = null;
  let item:
    // A Santa hat for a snowman, or the one that the logo gets.
    | (Point & { kind: 'hat'; angle: number; size: number; flop?: number; logo?: Outfit })
    // Something of a snowman, and how long it is.
    | (Shape & { long: number })
    | null = null;
  /** Where that was when he started to put it on. */
  let itemFrom: Point & Partial<Omit<Shape, 'kind'>> = { x: 0, y: 0 };
  /** The logo's hat on its way there, and whether he is pleased with himself. */
  let tossed: { from: Point; size: number; time: number; lasts: number } | null = null;
  let proud = false;
  /** What he is painting, his brush, and how long ago he was done with the last one. */
  let art: Art | null = null;
  const brush = {
    ...{ x: 0, y: 0, color: null as PaintColor | null, grown: 0 },
    /** The colors on what is in his other hand. */
    ...{ colors: [] as PaintColor[], palette: 0 },
  };
  let inspired = INSPIRED_S;
  let paintedBefore: string[] = [];
  /** What he goes on with once he has jumped over the cake. */
  let beyond: {
    doing: Doing;
    since: number;
    lasts: number;
    goal: number;
    route: Route | null;
    fetching: boolean;
  } | null = null;
  /** He has just blown out all of them, and will dance about that. */
  let jigs = false;
  /** How much his hands are folded, and how he keeps them when they are empty. */
  let folded = 0;
  let bare: readonly [Bare, Bare] = [null, null];
  /** What the cake looks like, where it is, and for how long there hasn't been one. */
  const baked = candles > 0 ? bake(candles) : null;
  // How far ahead of him the middle of it is when he carries it, puts it down, and blows. The
  // bigger it is, the closer he holds it.
  const bulk = baked ? baked.wide - 20 : 0;
  const carried = 28 + 0.6 * bulk;
  const served = carried + 6;
  const blownFrom = baked ? Math.max(baked.wide + 13, baked.spread + 28) : 0;
  let cake: Cake | null = null;
  let withoutCake = Infinity;
  /** How often he has looked for a place for it, and how many breaths he has taken. */
  let seeks = 0;
  let breaths = 0;
  /** The egg that he is about to hide, and how long ago he has hidden one. */
  let egg: Gift | null = null;
  let sinceHid = NEXT_EGG_S - 3;
  /** The one that he paints before that, and the last one that is done. */
  let dyes = EGG_LOOKS[0]!;
  let dyed: EggLook | null = null;
  /**
   * His basket: how much of it he has taken out, how many eggs are in it and on their way, how
   * far the last one has pushed it down, how long ago that fell into it, and where it came from.
   */
  const basket = {
    ...{ out: 0, count: 0, awaits: 0, dip: 0, dips: 0, fell: 1 },
    ...{ from: { x: 0, y: 0 }, since: 0, lands: 0 },
  };
  /** Where something hatches. */
  let marvel: Point | null = null;
  /**
   * His rake: how much of it he has taken out, how much he works with it instead of carrying it,
   * for how long he has been at this stroke, and how many there were on this side.
   */
  const rake = { out: 0, works: 0, time: 0, strokes: 0, done: false };
  /**
   * At night he has a lantern: how much of it he has taken out, whether it is in his hand (0) or
   * stands next to him (1), and where that is. `before` is where he was until now.
   */
  const lamp = { out: 0, down: 0, x: 0, y: 0, before: 0, floor: 0 };
  /**
   * Its handle swings from his hand, and the rest of it from its handle. He moves his hand back
   * and forth for that, `far` ahead. `at` and `pace` are where that was, and how fast.
   * `shows` is how much he holds it out for us, in his `hand`.
   */
  const hangs = {
    ...{ swing: 0, speed: 0, tilt: 0, turns: 0, lies: 0 },
    ...{ far: 0, plays: 0, shows: 0, at: 0, pace: 0 },
    hand: swinging(0).hand,
  };
  let lampPlace: ReturnType<typeof placeOf>;
  /** Where its tines are after he has thrown it down, and since when he has stood on them. */
  let thrown: { x: number; way: number; from: number } | null = null;
  /** He is about to jump into the pile. Then he is in there, on ground this high. */
  let dives = false;
  let pit: { y: number } | null = null;
  /** He has some of them all over him, and one of them on his hat. */
  let leafy = false;
  let onHat: Leaf | null = null;
  /** The paint under his feet, the one in front first. */
  const soles = [0, 1].map(() => ({ color: null as PaintColor | null, left: 0, down: true }));
  /** Whether he sits, slides at the end of this run, or turns over in this jump. */
  let seated = false;
  let glides = false;
  let flips = false;
  /** How fast the propeller on his hat turns. */
  let whirl = 1;
  /** What comes out of his launcher, how far that points up, and how much of it is out. */
  const flag = { text: BANGS[0] as string, lift: 0.4, out: 0, speed: 0 };
  /** He has already thrown one at us. */
  let threw = false;
  /** The peel of his banana, and when he has stepped on it (see `slip`). It flies `off` in the end. */
  let peel: Peel | null = null;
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
  const tip = { x: 0, y: 0, speed: 0, vy: 0, bobs: 0 };
  let side = -1;
  let gust = { wind: 0, left: 0, next: 2 };
  let puffs: Puff[] = [];
  /** The smoke of the launcher when it flies by itself. */
  let trail: Puff[] = [];
  const pose: Pose = {
    turn: 1,
    stride: 0,
    walking: 0,
    frontSlip: 0,
    frontLift: 0,
    backSlip: 0,
    backLift: 0,
    lift: CARRY,
    shoulder: 0,
    sling: 0,
    apart: 0,
    standLean: 0,
    standPower: 0,
    standX: 0,
    standY: 0,
    recoil: 0,
    flash: 0,
    wave: 0,
    reach: 0,
    swings: 0,
    wrist: 0,
    high: 0,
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
    astride: 0,
    spread: 0,
    hop: 0,
    flip: 0,
    flat: 0,
    floored: 0,
    jet: 0,
    lean: 0,
    flail: 0,
    hips: 0,
    bend: 0,
    fling: 0,
    fold: 0,
    tilt: 0,
    gripA: 0,
    gripB: 0,
    holdAX: 0,
    holdAY: 0,
    holdBX: 0,
    holdBY: 0,
    finger: 0,
    hushed: 0,
    perch: 0,
    climbed: 0,
    scarf: 0.5,
    scarfTip: 0.4,
    strapX: 0,
    strapY: 0,
    swing: 0,
    bounce: 0,
    sink: 0,
    buried: 0,
    frontFoot: 0,
    backFoot: 0,
    open: 0,
    wide: 1,
    smile: 1,
    puff: 0,
    teeth: 0,
    clock: 0,
    bow: hasBow ? restingBow() : null,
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
    hushed: createSpring(0, 20),
    perch: createSpring(0, 18),
    tuck: createSpring(0, 22),
    sit: createSpring(0, 11),
    astride: createSpring(0, 17),
    spread: createSpring(0, 24),
    hop: createSpring(0, 45),
    flat: createSpring(0, 38),
    floored: createSpring(0, 34),
    jet: createSpring(0, 13),
    recoil: createSpring(0, 45),
    wave: createSpring(0, 11),
    reach: createSpring(0, 14),
    swings: createSpring(0, 38),
    wrist: createSpring(0, 17),
    high: createSpring(0, 14),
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
    hips: createSpring(0, 26),
    bend: createSpring(0, 26),
    fling: createSpring(0, 21),
    sink: createSpring(0, 32),
    frontFoot: createSpring(0, 60),
    backFoot: createSpring(0, 60),
    open: createSpring(0, 26),
    wide: createSpring(1, 18),
    smile: createSpring(1, 14),
    puff: createSpring(0, 17),
    teeth: createSpring(0, 20),
  };
  const bowSprings = {
    stow: createSpring(1, 11),
    tilt: createSpring(CARRIED, 15),
    over: createSpring(0, 18),
    back: createSpring(0, 22),
  };
  /** Where each hand has to be, how far that moved, and how far it still is from there. */
  const reaching = [0, 1].map(() => ({
    to: null as Point | null,
    moved: { x: 0, y: 0 },
    x: createSpring(0, HAND_OVER),
    y: createSpring(0, HAND_OVER),
  }));
  /** Its propeller, on April Fools' Day. */
  const propeller: Spin = { angle: 0.7, blur: 0 };
  const hat: Hat = { ...{ x: 0, y: 0, angle: 0, flop: -1, bob: 0 }, spin: propeller, state: 'on' };
  /** How far it is above his head, how fast it moves, and how long it has been falling. */
  let hatMoves = { up: 0, vx: 0, vy: 0, lean: 0, time: 0 };
  let hatFrom: Point = { x: 0, y: 0 };

  const between = (low: number, high: number) => low + random() * (high - low);
  const oneOf = <T>(list: readonly T[], weight: (one: T) => number = () => 1): T | undefined => {
    let left = random() * list.reduce((sum, one) => sum + weight(one), 0);
    return list.find((one) => (left -= weight(one)) <= 0) ?? list.at(-1);
  };
  const within = (at: number, { left, right }: Stretch) => Math.min(right, Math.max(left, at));
  const keyAt = (floor: Floor, at: number) => nearestPiece(floor.row.pieces, at)?.key;
  /** The same for a floor whenever the page is looked at. */
  const placeOf = (floor: Floor) => floor.row.pieces[0]?.key;
  const isNarrow = ({ left, right }: Floor) => right - left < NARROW;
  /** What the columns of a chart stand on. */
  const groundOf = ({ chart }: Floor) =>
    chart === undefined ? undefined : world.floors.find((one) => one.chart === chart && one.flat);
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
    dance: between(0.7, 2),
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
    kiss: 1.2,
    skip: 18,
    flex: 1.4,
    paint: 11,
    cake: 9,
    eat: 4.5,
    hide: 24,
    dye: 40,
    nibble: 3,
    bunny: 6.5,
    rake: 13,
    dive: 11,
    toss: 5,
    peekaboo: 3.5,
    yawn: 7,
    stargaze: 5,
    swing: 4.5,
    haunt: 9,
    treat: 6,
    pie: 9,
    football: 9,
    gobble: 6,
    spider: 6.5,
    disguise: 7,
    kindle: 26,
    chase: 24,
    corn: 14,
    cuddle: 5,
    flee: 0,
    ...{ nuts: 13, disguised: 13, cushion: 14, creampie: 22, banana: 17, bang: 14 },
  };
  type Idea = keyof typeof likes;
  let lastIdea: Idea = 'wave';
  /** Whether the cards were already moving, and whether he has just been thrown up by them. */
  let shuffled = false;
  let startled = false;
  /** He doesn't play the same thing again right away. */
  let played: Play[] = [];
  let hops = 0;
  /** While he hops along like a bunny: to the right (1) or to the left (-1). */
  let along = 0;
  /** Which way he jumps along the columns of a chart, and how many more of them. */
  let tour: { way: number; left: number; rested: boolean; cheered: boolean } | null = null;

  function begin(next: Doing, seconds = 0): void {
    startled = false;
    grown = along = 0;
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
    if (cake?.held) return serve(floor);
    if (job) return resume(floor);
    // The candles come first, and then a hat for the logo.
    if (cake?.blown === 0 && blowOut(floor)) return;
    if (world.crown && !tossed && toLogo(world.crown, floor)) return;
    // It is still after him, or he is after it. Nothing else is as urgent.
    if (wanted === 'flee' && hunt.scared > 0) {
      wanted = null;
      return begin('flee');
    }
    if ((!hunt.begun || wanted === 'chase') && mayHunt('chase', floor)) {
      wanted = null;
      return startChase(floor);
    }
    const { errand } = world;
    if (errand?.prompt) return tell(errand, floor);
    if (blowOut(floor)) return;
    // Someone waits for his picture, so any other news can wait.
    if (errand && !world.studio?.pick) return tell(errand, floor);
    if (goOnPainting(floor)) return;
    if (tour && skip(floor)) return;
    const { findTarget, floors, studio } = world;
    const { yard } = floor;
    const heads = yard?.balls.heads.filter((head) => !head.kept && head.seconds > 1) ?? [];
    const dangles = (groundOf(floor)?.y ?? Infinity) - floor.y > DANGLE * size;
    const ideas = (Object.keys(likes) as Idea[]).filter((idea) => {
      if (idea === 'fire') return findTarget !== null && lastIdea !== 'fire';
      if (idea === 'takeup') return (stand || (straps && !worn)) && lastIdea !== 'putdown';
      if (idea === 'putdown') return !stand && lastIdea !== 'takeup' && mayPutDown(floor);
      if (idea === 'build') {
        return yard && yard.depth > ENOUGH_SNOW && heads.length < 2 && roomIn(yard).length > 0;
      }
      if (idea === 'throw') return yard && yard.depth > 1.5 && lastIdea !== 'throw';
      if (idea === 'mend') return !yard?.balls.loose && heads.some((head) => !head.missing);
      if (idea === 'hat') return heads.some((head) => !head.hat);
      if (idea === 'flip') return handsFree() && lastIdea !== 'flip';
      if (idea === 'slide') return roomToSlide(floor) > 0 && lastIdea !== 'slide';
      if (idea === 'sit' && (floor.flat || !dangles)) return false;
      if (idea === 'warm' && !world.cold) return false;
      if (idea === 'kiss' && !hasBow) return false;
      if (idea === 'flex' && !floor.big) return false;
      if (idea === 'paint') return !!studio && !!floor.big && inView(studio.colors);
      if (idea === 'cake') {
        return baked && lacksCake() && tableFor(floor) !== null;
      }
      if (idea === 'eat' && !cake?.floor) return false;
      if (idea === 'hide') return mayHide() && sinceHid > NEXT_EGG_S;
      if (idea === 'dye') return paintsNext();
      if (idea === 'nibble' && !world.garden) return false;
      if (idea === 'peekaboo' && !hasLeaves()) return false;
      if ((idea === 'yawn' || idea === 'stargaze') && !world.night) return false;
      if (idea === 'swing' && lamp.out < 1) return false;
      if (!spooks && ONLY_SPOOKS.includes(idea)) return false;
      if (!feast && ONLY_FEASTS.includes(idea)) return false;
      if (!pranks && ONLY_PRANKS.includes(idea)) return false;
      if (idea === 'bang') return lastIdea !== 'bang';
      if (idea === 'banana' && !roomToSlip(floor)) return false;
      if (idea === 'creampie' && (threw || !world.splat || still < NOBODY_MOVES_S)) return false;
      if (HUNTING.includes(idea)) return mayHunt(idea, floor);
      if (idea === 'kindle') return mayKindle() && sinceLit > NEXT_PUMPKIN_S;
      if (idea === 'bunny') return !!world.garden && lastIdea !== 'bunny' && roomToHop(floor);
      if (idea === 'rake') return mayRake(floor);
      if (idea === 'dive') return mayDive(floor) && lastIdea !== 'dive';
      if (idea === 'toss') return leavesAround(floor) > 4 && lastIdea !== 'toss';
      if (idea === 'skip') return floor.chart !== undefined && lastIdea !== 'skip';
      if (isNarrow(floor) && ['walk', 'run', 'jacks'].includes(idea)) return false;
      if (isPlay(idea)) return !played.includes(idea);
      return idea !== lastIdea && (idea !== 'cross' || floors.length > 1);
    });
    // On letters he likes to jump up and down.
    const liking = (one: Idea) => {
      // The longer he has been somewhere, the more he wants to see something else.
      if (one === 'takeup') return likes.takeup * (0.4 + without / 16);
      if (one === 'cross') return likes.cross * (0.9 + stayed / 9 + (stayed / 12) ** 2);
      if (one === 'paint') {
        // Once he has found out that he can, he has to try it.
        const first = paintedBefore.length === 0 ? 5 : 1;
        return likes.paint * first * Math.min(1, inspired / INSPIRED_S) ** 3;
      }
      // Running doesn't get him anywhere, so he can't wait to try the corn.
      if (one === 'corn' && !hunt.fed) return likes.corn * 12;
      const twice = (one === 'hop' && floor.charm > 1) || (one === 'throw' && world.quiet);
      // He would rather have his bow in his hands than anything else.
      const less = hasBow && isPlay(one) && one !== 'kiss';
      // Late in the evening he would rather sit down.
      const sleepy = !world.night ? 1 : one === 'sit' ? 2.4 : LIVELY.includes(one) ? 0.4 : 1;
      return likes[one] * (twice ? 2 : less ? 0.6 : 1) * sleepy;
    };
    let idea = oneOf(ideas, liking)!;
    if (findTarget && sinceShot > (stand ? 2.5 : 1) * RESTLESS) idea = 'fire';
    if (wanted === 'takeup' && !stand) wanted = null;
    if (wanted === 'hide' && !mayHide()) wanted = null;
    // Someone has found everything else, and waits for him.
    if (!wanted && world.garden?.waits && mayHide() && sinceHid > 2) wanted = 'hide';
    if (HUNTING.includes(wanted ?? '') && !world.turkey?.floor) wanted = null;
    if (jigs) wanted = 'dance';
    if (wanted) [idea, wanted] = [wanted, null];
    lastIdea = idea;
    pace = PACE * between(0.65, 1);
    const stays = isPlay(idea) || idea === 'fire' || idea === 'bang' || idea === 'wave';
    // Now they are out, he can dance. But not into the cake.
    const goesOn = jigs;
    jigs = false;
    if (stays && stepsAside(floor)) {
      if (goesOn) wanted = 'dance';
      return;
    }
    if (stand && (idea === 'fire' || idea === 'bang')) [wanted, idea] = [idea, 'takeup'];
    if (stand && idea === 'cross') {
      // He mostly leaves it where it is, if he can get there without it. But only for a while.
      if (random() < 0.75 / (1 + stayed / 25) && cross(floor, () => true)) return;
      [wanted, idea] = [idea, 'takeup'];
    }
    if (idea === 'takeup') fetchStand(floor);
    else if (idea === 'putdown' && board) begin('unstrap');
    else if (idea === 'putdown') {
      slung = false;
      begin('putdown', PUT_DOWN_S);
    } else if (idea === 'fire') {
      shots = hasBow ? 1 + Math.floor(random() * 3) : 2 + Math.floor(random() * 4);
      again = false;
      takeAim(findTarget!);
    } else if (idea === 'bang') aimForFun();
    else if (idea === 'walk' || idea === 'run') {
      const [near, far] = idea === 'walk' ? [60, 330] : [180, 600];
      const [least, most] = [near * floor.size, far * floor.size];
      let to = within(x + between(least, most) * (random() < 0.5 ? -1 : 1), floor);
      // The other way, if this one leads straight into the end.
      if (Math.abs(to - x) < least) to = within(2 * x - to + Math.sign(x - to) * least, floor);
      goal = nextToCake(to, floor);
      if (idea === 'run') pace = PACE * between(1.75, 2.3);
      slung = random() < 0.4 || world.night === true;
      begin('walk', between(2, 7));
    } else if (idea === 'cross') {
      if (!cross(floor, () => true)) begin('look', between(0.5, 1));
    } else if (idea === 'skip') {
      const way = random() < 0.5 ? -1 : 1;
      tour = { way, left: Math.floor(between(3, 13)), rested: false, cheered: false };
      if (!skip(floor)) begin('look', 0.5);
    } else if (idea === 'hop') {
      hops = floor.charm > 1 ? Math.floor(between(1, 5)) : Math.floor(between(0, 2));
      hop(floor);
    } else if (idea === 'look') {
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
    else if (idea === 'paint') {
      art = newArt(studio!, null);
      if (!goOnPainting(floor)) begin('look', 0.5);
    } else if (idea === 'cake') serve(floor);
    else if (idea === 'hide') hideEgg(floor);
    else if (idea === 'kindle') lightPumpkin(floor);
    else if (idea === 'chase') startChase(floor);
    else if (idea === 'flee') begin('flee');
    else if (idea === 'corn') scatterCorn(floor);
    else if (idea === 'cuddle') cuddle(floor);
    else if (idea === 'bunny') playBunny(floor);
    else if (idea === 'rake') startRaking(floor);
    else if (idea === 'dive') startDive(floor);
    else if (idea === 'toss') {
      slung = true;
      begin('toss', TOSS_S);
    } else startJob(idea, floor);
  }

  /** How far he can slide from here, or 0 if there isn't enough room for it. */
  function roomToSlide(floor: Floor): number {
    if (cakeOn(floor)) return 0;
    const room = Math.max(floor.right - x, x - floor.left);
    return room > SLIDE_ROOM * floor.size ? room : 0;
  }

  // ---------------------------------------------------------------- Passing the time

  function startPlay(play: Play, seconds = between(...GAMES[play].seconds)): void {
    slung = true;
    if (play === 'sit') seated = true;
    if (play === 'creampie') threw = true;
    if (play === 'dye') {
      dyes = world.garden!.next!;
      seconds = dyeTime(dyes);
      // And then it goes into the grass.
      wanted = 'hide';
    }
    played = [...played.slice(-3), play];
    begin(play, seconds);
  }

  /** What his games depend on. */
  const today = () => ({ winter: world.cold === true, egg: dyes });

  /** He turns to us first, and gets his hands free. */
  function goOnPlaying(floor: Floor): void {
    const puts = lamp.down > 0 && lamp.down < 1;
    if (since < 0.1 && !(handsFree() && Math.abs(pose.turn) < 0.3 && !puts)) since = 0;
    if (job?.kind === 'tell') return point(floor);
    if (doing === 'nap' && still === 0 && since > 1) {
      // Someone is there!
      whim = STARTLED;
      whimLeft = 0.8;
      return begin('look', 1.2);
    }
    if (since < lasts) return;
    if (doing === 'dye') dyed = dyes;
    if (doing === 'banana') return begin('slip');
    // He doesn't leave without his lantern.
    if (!seated && lamp.down > 0 && doing !== 'jacks') return begin('look', 0.55);
    if (!seated) return doing === 'jacks' ? begin('look', 0.8) : decide(floor);
    // As long as he sits there anyway...
    const next = (
      [
        'nap',
        'drink',
        'photo',
        'read',
        'nibble',
        'peekaboo',
        'yawn',
        'stargaze',
        'treat',
        'pie',
      ] as const
    ).filter(
      (one) =>
        !played.includes(one) &&
        (one !== 'treat' || spooks) &&
        (one !== 'pie' || feast) &&
        (one !== 'nap' || (world.quiet && still > (world.night ? DOZES_AT_NIGHT_S : DOZES_S))) &&
        (one !== 'nibble' || world.garden) &&
        (one !== 'peekaboo' || hasLeaves()) &&
        ((one !== 'yawn' && one !== 'stargaze') || world.night),
    );
    const busy = world.errand || (world.findTarget && sinceShot > RESTLESS);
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

  /**
   * He doesn't stay right in front of the cake, of his launcher when it waits there or of an
   * egg, if there is room next to it.
   */
  function stepsAside(floor: Floor): boolean {
    const { shelf } = floor;
    const treat = cakeOn(floor);
    const it = treat?.x ?? shelf;
    const things = eggsOn(floor).map((nest) => ({ at: nest.x, room: CLEAR_OF_EGG * size }));
    // As far from the cake as his arms are long.
    const room = treat ? baked!.wide + WIDE_ARMS : 1.4 * BESIDE;
    if (it !== undefined) things.push({ at: it, room: room * size });
    const isClear = (spot: number) => things.every(({ at, room }) => Math.abs(at - spot) > room);
    if (isClear(x)) return false;
    const spots = things
      .flatMap(({ at, room }) => [at - room - 4, at + room + 4])
      .filter((spot) => within(spot, floor) === spot && isClear(spot));
    if (spots.length === 0) return false;
    goal = oneOf(spots, (at) => 1 / Math.abs(at - x))!;
    begin('walk', 5);
    return true;
  }

  /** Whether there is room in front of him to put it down. */
  function mayPutDown(floor: Floor, way = facing): boolean {
    // The carrot goes into its letter, as long as we can see that.
    if (board) return worn && world.floors.some((one) => one.shelf !== undefined && inView(one));
    if (world.studio && isSame(world.studio.colors, floor)) return false;
    const at = x + way * BESIDE * floor.size;
    const { yard } = floor;
    const treat = cakeOn(floor);
    if (treat && Math.abs(treat.x - at) < blownFrom * floor.size) return false;
    if (treat && Math.abs(treat.x - x) < (baked!.wide + 14) * floor.size) return false;
    // Not into the leaves that he has just raked together.
    const { bed } = floor;
    const { pile } = bed?.leaves ?? {};
    if (bed && pile && Math.abs(bed.x + pile.x - at) < pile.wide + 16) return false;
    // Not on somebody's egg.
    const isThere = (nest: Nest) =>
      isSame(nest.floor, floor) && Math.abs(nest.x - at) < 30 * floor.size;
    if (world.garden?.nests.some(isThere)) return false;
    const inTheWay = yard?.balls.all.some((ball) => Math.abs(yard.x + ball.x - at) < ball.r + 14);
    return !inTheWay && within(at, floor) === at && floor.right - floor.left > 170 * floor.size;
  }

  /** The same for a while, to have his hands free. What he rides on stays on his back for that. */
  const mayPark = (floor: Floor, way = facing) => !stand && !board && mayPutDown(floor, way);

  /** Go and get it, or have it come to him. */
  function fetchStand(floor: Floor): void {
    if (straps) {
      fetching = true;
      return begin('call', 7);
    }
    if (!stand) return begin('look', 0.3);
    if (isNarrow(floor)) {
      // There is no room for it up here.
      wanted ??= 'takeup';
      if (!cross(floor, (one) => !isNarrow(one))) begin('look', 0.5);
      return;
    }
    if (isOn(floor)) {
      // Not between it and the cake.
      const from = cakeOn(floor)?.x;
      const side = (from === undefined ? stand.x < x : from < stand.x) ? 1 : -1;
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
    one.flight = { from, to: { x, y }, side: 0, since: 0, time, left: 1 };
  }

  /** The page has changed. Is there still something under what stands there? */
  function stillUnder(one: Pick<Stand, 'x' | 'size' | 'key' | 'base'>): Floor | null {
    const has = ({ row }: Floor) => row.pieces.some(({ key }) => key === one.key);
    const reaches = (floor: Floor) => Math.abs(within(one.x, floor) - one.x) < 14 * one.size;
    const on =
      world.floors.find((floor) => has(floor) && Math.abs(floor.y - one.base) <= SHIFT) ??
      world.floors.find((floor) => Math.abs(floor.y - one.base) < 4);
    return on && reaches(on) ? on : null;
  }

  function lookAfter(one: Stand): void {
    if (one.flight) return;
    one.floor = stillUnder(one);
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
    // He may be bigger or smaller by now.
    one.size = size + ((one.size - size) * (1 - done)) / trip.left;
    trip.left = Math.max(1 - done, 1e-6);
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
    // A cake on one of them, or on what is between them.
    const isBetween = (at: number) => at > Math.min(from.y, to.y) && at < Math.max(from.y, to.y);
    const among = cake?.floor && isBetween(cake.y) ? cake : null;
    const treat = cakeOn(from) ?? cakeOn(to) ?? among;
    const sideOf = (at: number) => (treat ? Math.sign(at - treat.x) : 0);
    const climbing = (wall: Wall) => ({
      start: within(wall.x + wall.side * GRIP * from.size, from),
      way: wayTo('climb', wall.x - wall.side * 12 * to.size, wall),
    });
    const isFree = (wall: Wall) => {
      const { start, way } = climbing(wall);
      return clearOf(treat, start, from) === start && clearOf(treat, way.x, to) === way.x;
    };
    // He mostly pulls himself up on a column of a chart, if he can't reach over it from the ground.
    const isBase = from.flat && from.chart !== undefined && from.chart === to.chart;
    if (isBase && up > HANG * from.size && to.walls.length > 0 && random() < 0.8) {
      return climbing(oneOf(to.walls)!);
    }
    if (up <= JUMP_UP * from.size) {
      if (left <= right) {
        const at =
          near.left < near.right ? between(near.left, near.right) : within(x, { left, right });
        const start = clearOf(treat, at, from);
        if (start === null) return null;
        const next = within(start + between(10, 60) * (start < x ? -1 : 1), to);
        const land = clearOf(treat, next, to, sideOf(start));
        return land === null ? null : { start, way: wayTo('jump', land) };
      }
      const start = to.left > from.right ? from.right : from.left;
      const land = to.left > from.right ? to.left : to.right;
      if (Math.abs(land - start) > JUMP_ACROSS * from.size) return null;
      const next = within(land + Math.sign(land - start) * 10, to);
      const isClear = clearOf(treat, next, to, sideOf(start)) === next;
      return isClear ? { start, way: wayTo('jump', next) } : null;
    }
    const walls = to.walls.filter(
      (wall) =>
        to.chart === undefined &&
        isFree(wall) &&
        from.y - wall.bottom <= JUMP_UP * from.size &&
        Math.abs(within(wall.x, from) - wall.x) < 30 * from.size,
    );
    const nearest = walls.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, 3);
    const mayLeap = left <= right && up <= LEAP_UP * from.size;
    if (nearest.length > 0 && !(mayLeap && random() < 0.35)) return climbing(oneOf(nearest)!);
    if (!mayLeap) return null;
    const at = near.left < near.right ? between(near.left, near.right) : within(x, { left, right });
    const start = clearOf(treat, at, from);
    // Straight up, so there has to be something above him there, too.
    if (start === null || within(start, to) !== start) return null;
    return { start, way: wayTo('leap', start) };
  }

  /** With his launcher for a jetpack he gets anywhere. */
  function flightTo(from: Floor, to: Floor): { start: number; way: NonNullable<typeof route> } {
    const aside = Math.min(40 * to.size, (to.right - to.left) / 4);
    const middle = { left: to.left + aside, right: to.right - aside };
    const near = { left: Math.max(middle.left, x - 420), right: Math.min(middle.right, x + 420) };
    const spot = near.left < near.right ? between(near.left, near.right) : within(x, middle);
    // He goes straight up and comes straight down: there may be no cake above him, either.
    const highest = Math.min(from.y, to.y) - (CLEAR + IN_THE_AIR.tall) * size;
    const passes = (floor: Floor) =>
      cake?.floor && cake.y > highest && cake.y < floor.y ? cake : cakeOn(floor);
    const at = nextToCake(spot, to, passes(to));
    const start = nextToCake(within(x + between(-25, 25) * size, from), from, passes(from));
    return { start, way: { kind: 'fly', to, key: keyAt(to, at), x: at } };
  }

  /** Where he is when that much of a flight is done: it starts straight up, and ends straight down. */
  function flownTo(done: number, from: Point, land: Point, { top, early, late }: Curve): Point {
    const along = (a: number, b: number, c: number, d: number) =>
      a * (1 - done) ** 3 +
      3 * b * done * (1 - done) ** 2 +
      3 * c * done ** 2 * (1 - done) +
      d * done ** 3;
    // It gets about that high.
    const over = (top - 0.125 * (from.y + land.y)) / 0.75;
    const across = (part: number) => mix(from.x, land.x, part);
    return {
      x: along(from.x, across(early), across(late), land.x),
      y: Math.max(Math.min(top, y), along(from.y, over, over, land.y)),
    };
  }

  /** The way he flies: about as high as `top`, unless he would get in front of the cake then. */
  function pastTheCake(from: Point, land: Point, top: number, { left, right }: Floor): Curve {
    const usual = { top, early: 0, late: 1 };
    if (!cake?.floor) return usual;
    const { x: atX, y: atY } = cake;
    const wide = (baked!.wide + IN_THE_AIR.wide) * size;
    const above = atY - (baked!.high + IN_THE_AIR.low) * size;
    const below = atY + IN_THE_AIR.tall * size;
    // How far it gets into the cake, or out of the page.
    const wrong = (curve: Curve) => {
      let most = 0;
      for (let done = 0; done <= 1; done += 0.04) {
        const at = flownTo(done, from, land, curve);
        const aside = wide - Math.abs(at.x - atX);
        const outside = Math.max(Math.min(left, from.x) - at.x, at.x - Math.max(right, from.x));
        most = Math.max(most, outside, Math.min(aside, at.y - above, below - at.y));
      }
      return most;
    };
    const lowest = Math.min(from.y, land.y) - 20 * size;
    const others = [below, above, above - 40 * size, above - 80 * size];
    const curves = [top, ...others.filter((high) => high < lowest)].flatMap((high) =>
      CROSSINGS.map(([early, late]) => ({ top: high, early, late })),
    );
    const free = curves.find((curve) => wrong(curve) === 0);
    return free ?? curves.sort((a, b) => wrong(a) - wrong(b))[0]!;
  }

  /** The same on top of it. That can't go straight up, so it goes a bit further to the side. */
  function rideTo(from: Floor, to: Floor): { start: number; way: NonNullable<typeof route> } {
    const aside = Math.min(44 * to.size, (to.right - to.left) / 4);
    const middle = { left: to.left + aside, right: to.right - aside };
    const far = Math.max(180, Math.abs(to.y - from.y) * 0.9) * between(0.9, 1.6);
    const spots = [-1, 1].map((side) => within(x + side * far, middle));
    const at = oneOf(spots, (spot) => (spot - x) ** 2)!;
    const start = within(x + between(-20, 20) * size, from);
    return { start, way: { kind: 'fly', to, key: keyAt(to, at), x: at } };
  }

  /** How long it takes until he takes off. */
  const warms = pranks ? WINDS_UP_S : IGNITE_S;

  /** Sparks and smoke first, and then up, over, and down onto it. */
  function fly(seconds: number): void {
    if (!route) return tumble();
    const { to } = route;
    const pushed = since < warms ? 0.5 * (since / warms) : 1;
    const back = { x: x - 12 * pose.turn * size, y: y + (dropOf(pose) - 20) * size };
    if (!pranks) blow(puffs, back, seconds, pushed, flight.vy * 0.2);
    if (since < warms) {
      const high = Math.max(world.view.top + (TALL + 8) * size, Math.min(y, to.y) - CLEAR * size);
      const curve = pastTheCake({ x, y }, { x: within(route.x, to), y: to.y }, high, to);
      const far = Math.hypot(route.x - x, y - curve.top, to.y - curve.top);
      const time = Math.min(3.8, Math.max(1.5, 0.8 + far / (FLYING * size)));
      // Faster when someone waits for him.
      const hurries = art?.asked ? 0.65 : 1;
      flight = { from: { x, y }, curve, time: time * hurries, vx: 0, vy: 0, floats: false };
      return;
    }
    if (pranks && here) throwUpDust(8);
    here = null;
    const { from, curve, time, floats } = flight;
    const part = Math.min(1, (since - warms) / time);
    const done = smooth(part);
    const [landX, landY] = [within(route.x, to), to.y];
    // Coming down from above, he is slower and slower.
    const next = floats
      ? {
          x: landX + (from.x - landX) * (1 - part) ** 2,
          y: landY + (from.y - landY) * (1 - part) ** 1.7,
        }
      : flownTo(done, from, { x: landX, y: landY }, curve);
    if (seconds > 0) {
      flight.vx = (next.x - x) / seconds;
      flight.vy = (next.y - y) / seconds;
    }
    ({ x, y } = next);
    if (part < 1) return;
    drop = 70 * size;
    land(to);
  }

  /**
   * Where the middle of what he rides on waits for him to hop onto it, ahead of him. After a
   * ride it is behind him.
   */
  const boarding = () => {
    const from = doing === 'ride' ? voyage.from : { x, y };
    const side = doing === 'strap' || worn ? berth : facing;
    return { x: from.x + side * AHEAD * size, y: from.y - (board?.hovers ?? 0) * size, size };
  };

  /** Off his back it swings, and then he rides on it, or it goes into its letter. */
  function takeOff(): void {
    if (!board || !readyToSwing()) return;
    if (worn && since > REACHES_S) {
      worn = false;
      board.offer(facing, boarding());
    }
    if (pose.apart < 1) return;
    if (route) return getOn(route.to);
    whim = { look: 0.5 * facing, gaze: 0.8, smile: 1.1, brows: 0.6 };
    whimLeft = 1.1;
    begin('look', 1.2);
  }

  /** Up onto his back. */
  function putOn(floor: Floor): void {
    if (!board || !readyToSwing()) return;
    if (since > REACHES_S) worn = true;
    if (worn && pose.apart === 0) decide(floor);
  }

  /** On his feet, and turned the way he goes. */
  function readyToSwing(): boolean {
    if (since > REACHES_S || (pose.sit < 0.05 && pose.turn === facing)) return true;
    since = 0;
    return false;
  }

  /** Go and put it on, with the carrot on that side of him. */
  function sling(side: number): void {
    berth = side;
    lastIdea = 'takeup';
    board!.stay();
    begin('strap');
  }

  /** He hops onto it, off they go, and he hops off again when they are there. */
  function ride(seconds: number): void {
    if (!route || !board) return tumble();
    if (since < CROUCH_S) return;
    here = null;
    const { to } = route;
    const { from, start, time } = voyage;
    const [on, there] = [CROUCH_S + HOP_S, CROUCH_S + HOP_S + time];
    const landing = { x: within(route.x, to), y: to.y };
    const end = {
      x: landing.x - facing * AHEAD * to.size,
      y: to.y - (board.hovers + board.thick) * to.size,
    };
    const hop = (a: Point, b: Point, part: number, high: number) => {
      x = a.x + (b.x - a.x) * part;
      y = a.y + (b.y - a.y) * part - high * size * 4 * part * (1 - part);
    };
    if (since < on) return hop(from, start, (since - CROUCH_S) / HOP_S, 13);
    if (since >= there) {
      const part = Math.min(1, (since - there) / HOP_S);
      // It goes down a bit as he pushes himself off, and stays there until he is on his feet.
      const down = 7 * Math.exp(-4 * part) * Math.sin(part * 9) * size;
      board.carry({ x: end.x, y: end.y + down }, voyage.pitch * (1 - part), size);
      hop(end, landing, part, 11);
      if (part < 1) return;
      drop = 150 * size;
      land(to);
      // It is right behind him, so he may as well take it along.
      if (straps && (doing as Doing) === 'walk' && random() < KEEPS) sling(-facing);
      return;
    }
    const done = smooth((since - on) / time);
    const before = { x, y };
    const far = Math.abs(end.x - start.x);
    const bow = facing * Math.max(80, Math.min(far * 0.45, 320));
    const curve = (a: number, b: number, c: number, d: number) =>
      a * (1 - done) ** 3 +
      3 * b * done * (1 - done) ** 2 +
      3 * c * done ** 2 * (1 - done) +
      d * done ** 3;
    x = curve(start.x, start.x + bow, end.x - bow, end.x);
    const top = Math.min(world.view.top + (TALL + 12) * size, start.y, end.y);
    // It gives way when he lands on it.
    const age = since - on;
    const dip = 9 * Math.exp(-5 * age) * Math.sin(10 * age) * size;
    y = Math.max(top, curve(start.y, start.y - 22 * size, end.y - 34 * size, end.y)) + dip;
    if (seconds > 0) {
      flight.vx = (x - before.x) / seconds;
      flight.vy = (y - before.y) / seconds;
    }
    const [down, up] = PITCHES;
    const steep = Math.atan2(-flight.vy, Math.max(70, Math.abs(flight.vx))) * 0.8;
    voyage.pitch += (Math.max(down, Math.min(up, steep)) - voyage.pitch) * ease(6, seconds);
    board.carry({ x, y }, voyage.pitch, size);
  }

  /** Whether he sits on his broom, or is about to. */
  const isAstride = () =>
    sits &&
    doing === 'ride' &&
    since > CROUCH_S &&
    since < CROUCH_S + HOP_S + voyage.time + HOP_S * 0.2;

  /** A spot on its handle, that far ahead of its middle. */
  function onBroom(ahead: number): Point {
    const { x: atX, y: atY, lean, size: big } = board!.at;
    const along = (BROOM / 2 + ahead) * big;
    return { x: atX + Math.sin(lean) * along, y: atY - Math.cos(lean) * along };
  }

  /** It is here: get ready to hop onto it. */
  function getOn(to: Floor): void {
    const { x: middleX, y: middleY } = boarding();
    const start = { x: middleX, y: middleY - board!.thick * size };
    const far = Math.hypot(within(route!.x, to) - x, to.y - y);
    const time = Math.min(3.7, Math.max(1.5, 0.75 + far / (RIDING * size)));
    voyage = { from: { x, y }, start, time, pitch: 0 };
    Object.assign(flight, { vx: 0, vy: 0 });
    begin('ride');
  }

  /** Smoke and sparks out of a jetpack, that way: usually down. */
  function blow(
    list: Puff[],
    from: Point,
    seconds: number,
    power: number,
    vy: number,
    way: Point = { x: 0, y: 1 },
  ): void {
    for (let left = 48 * power * seconds; left > random(); left--) {
      const spark = random() < 0.45;
      const aside = between(-22, 22) * size;
      const fast = (spark ? between(110, 210) : between(60, 110)) * size;
      list.push({
        ...{ x: from.x + way.x * 4 * size, y: from.y + way.y * 4 * size },
        vx: way.x * fast + way.y * aside,
        vy: way.y * fast + way.x * aside + vy,
        size: (spark ? between(0.9, 1.6) : between(2, 3.6)) * size,
        age: spark ? 0.5 : 0.1,
        ...(spark && { spark }),
      });
    }
  }

  /** Set off to another floor in view that is `good`. */
  function cross(
    from: Floor,
    good: (floor: Floor) => boolean,
    { hurry = false, rather }: { hurry?: boolean; rather?: 'on foot' } = {},
  ): boolean {
    // When he has to call for his ride first, that takes too long while nobody can see him.
    const mayFly = board ? inView(from) : !stand || pranks;
    const flies = board ? RIDES * Number(!hurry) : pranks ? FLIES_BY_HAT : FLIES;
    const options = world.floors
      .filter((floor) => floor !== from && inView(floor) && good(floor))
      .map((floor) => {
        const found = routeTo(from, floor);
        // With the cake he can't hold on to anything.
        const climbs = found?.way.kind === 'climb' || found?.way.kind === 'leap';
        const onFoot = cake?.held && climbs ? null : found;
        // Too far for that, or just for fun.
        const justForFun = random() < flies && !rather && Math.abs(floor.y - from.y) > 60;
        const flown = (!onFoot || justForFun) && mayFly;
        return { floor, route: flown ? (board ? rideTo : flightTo)(from, floor) : onFoot };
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
      const isFlight = one!.way.kind === 'fly';
      const snowy = fresh(floor) ? 4 : floor.yard && world.quiet ? 2 : 1;
      // How far it is doesn't matter to him when he flies.
      const near = isFlight ? 1 : 1 / (1 + Math.abs(floor.y - from.y) / 300);
      // Up and down between the same two lines gets old.
      const old = isElsewhere(floor) ? 1 : 1 / (1 + stayed / 12);
      const been = isNew(floor) ? 1 : 0.2;
      const rather = isFlight && canWalk ? (board || pranks ? 0.4 : 0.12) : 1;
      return floor.charm * snowy * near * been * old * rather;
    });
    if (!chosen) return false;
    route = chosen.route!.way;
    goal = chosen.route!.start;
    pace = PACE * (hurry ? 2.1 : between(0.9, 1.7));
    begin('walk', 12);
    return true;
  }

  /**
   * On to the next column of a chart, or up on one of them. At the end he turns around, or
   * goes down to climb up again. Nothing is better than being on the highest one. Gives
   * false when that was it.
   */
  function skip(floor: Floor): boolean {
    const others = world.floors.filter(
      (one) => one !== floor && one.chart === floor.chart && !one.flat && inView(one),
    );
    if (!tour || floor.chart === undefined || others.length === 0 || tour.left < 1) {
      tour = null;
      return false;
    }
    if (!floor.flat && !tour.cheered && others.every(({ y: top }) => top > floor.y)) {
      tour.cheered = true;
      if (random() < 0.6) {
        rejoice();
        return true;
      }
    }
    if (!tour.rested && random() < 0.3) {
      tour.rested = true;
      begin('look', between(0.3, 1));
      return true;
    }
    const next = (way: number) =>
      others
        .filter(({ left }) => (left - floor.left) * way > 0)
        .sort((a, b) => (a.left - b.left) * way)[0];
    // From the ground he likes one that he can climb the most, and then one that is low.
    const to = floor.flat
      ? oneOf(others, ({ walls, y: top }) => {
          const up = (floor.y - top) / size;
          return up < HANG / 2 ? 1 : up > HANG && walls.length > 0 ? 3 : 0.3;
        })
      : (next(tour.way) ?? (random() < 0.6 ? groundOf(floor) : next(-tour.way)));
    const found = to && routeTo(floor, to);
    if (!to || !found) {
      tour = null;
      return false;
    }
    // From there on to where most of them are.
    const after = others.filter(({ left }) => left > to.left).length;
    const way = floor.flat ? after * 2 - others.length + 1 || 1 : to.left - floor.left;
    tour.way = Math.sign(way);
    tour.left -= 1;
    tour.rested = false;
    slung = true;
    route = found.way;
    goal = found.start;
    pace = PACE * between(1, 1.7);
    begin('walk', 8);
    return true;
  }

  function hop(floor: Floor): void {
    const there = within(x + between(-30, 30) * size, floor);
    const to = nextToCake(there, floor) === there ? there : x;
    route = { kind: 'jump', to: floor, key: keyAt(floor, to), x: to };
    jumpTo({ x: to, y: floor.y });
  }

  const roomToHop = (floor: Floor) =>
    Math.max(floor.right - x, x - floor.left) > BUNNY.room * floor.size;

  /** With those ears he has to. */
  function playBunny(floor: Floor): void {
    slung = true;
    // Mostly to where there is more room.
    const way = random() * (floor.right - floor.left) < floor.right - x ? 1 : -1;
    hops = Math.floor(between(3, 8));
    hopAlong(floor, way);
  }

  /** The next hop: over an egg, but never onto one. He turns around at the end. */
  function hopAlong(floor: Floor, ahead: number): void {
    const eggs = eggsOn(floor);
    const far = between(BUNNY.near, BUNNY.far) * size;
    const spot = (way: number) => {
      const under = eggs.find((nest) => Math.abs(nest.x - (x + way * far)) < 17 * size);
      return under ? under.x + way * 18 * size : x + way * far;
    };
    const way = within(spot(ahead), floor) === spot(ahead) ? ahead : -ahead;
    const to = within(spot(way), floor);
    route = { kind: 'jump', to: floor, key: keyAt(floor, to), x: to };
    jumpTo({ x: to, y: floor.y }, BUNNY.high);
    since = CROUCH_S - BUNNY_CROUCH_S;
    along = way;
  }

  /** An arc from where he is that peaks above the higher end. The higher, the faster. */
  function arcTo(to: Point, above: number): typeof jump {
    const peak = Math.min(y, to.y) - above * size;
    const [rise, sink] = [y - peak, to.y - peak];
    const gravity = JUMP_GRAVITY * size + 2.6 * Math.max(rise, sink);
    const up = Math.sqrt((2 * rise) / gravity);
    const time = up + Math.sqrt((2 * sink) / gravity);
    return { from: { x, y }, to, above, peak, up, gravity, time };
  }

  function jumpTo(to: Point, above = JUMP_ABOVE): void {
    beyond = null;
    jump = arcTo(to, above);
    if (Math.abs(to.x - x) > 3) facing = to.x < x ? -1 : 1;
    speed = 0;
    begin('jump');
  }

  /**
   * On the way to that spot the cake may be in his way. Then he jumps over it, with all of its
   * candles. Gives how fast he moves for that, or null as long as he can just walk on.
   */
  function hurdle(spot: number, floor: Floor): number | null {
    const treat = cakeOn(floor);
    if (!treat || !baked) return null;
    const way = Math.sign(treat.x - x) || facing;
    if ((spot - treat.x) * way <= 0) return null;
    const [far, near] = [(baked.wide + LEAPS_FROM) * size, (baked.wide + LEAPS_NEAR) * size];
    const [from, to] = [treat.x - way * far, treat.x + way * far];
    if (within(to, floor) !== to) return null;
    // With both hands free.
    slung = true;
    if ((from - x) * way > 3 * size) return null;
    if ((treat.x - x) * way < near) return within(from, floor) === from ? towards(from) : null;
    facing = way;
    if (pose.turn * way < 0.95) return 0;
    const rest = { doing, since, lasts, goal, route, fetching };
    route = { kind: 'jump', to: floor, key: keyAt(floor, to), x: to };
    jumpTo({ x: to, y: floor.y }, baked.high + LEAPS_OVER);
    beyond = rest;
    return 0;
  }

  /** Not in front of the cake, but next to it. */
  function nextToCake(spot: number, floor: Floor, treat = cakeOn(floor)): number {
    return clearOf(treat, spot, floor) ?? (within(x, floor) === x ? x : spot);
  }

  /** That spot, or the nearest one with enough room to the cake. On that side of it, if any. */
  function clearOf(treat: Cake | null, spot: number, floor: Floor, side = 0): number | null {
    if (!treat) return spot;
    const room = (baked!.wide + WIDE_ARMS) * size;
    const away = spot - treat.x;
    if (Math.abs(away) >= room && (side === 0 || away * side > 0)) return spot;
    const sides = side === 0 ? [Math.sign(away) || 1, -Math.sign(away) || -1] : [side];
    const spots = sides.map((way) => treat.x + way * room);
    return spots.find((at) => within(at, floor) === at) ?? null;
  }

  /** He is in the air, and what he jumps to is this high by now. */
  function landAt(top: number): void {
    const to = { x: jump.to.x, y: top };
    const time = since - CROUCH_S;
    const left = jump.up + Math.sqrt((2 * (top - jump.peak)) / jump.gravity) - time;
    if (left > 0) {
      const across = (to.x - x) / left;
      jump = { ...jump, from: { x: x - across * time, y: jump.from.y }, to, time: time + left };
    } else {
      // Like this he doesn't get up there any more.
      jump = arcTo(to, STARTLED_ABOVE);
      since = CROUCH_S;
    }
  }

  /** What he stands on moves away under his feet: up he goes, until something else is there. */
  function startle(floor: Floor): void {
    shots = 0;
    hops = 0;
    whim = STARTLED;
    whimLeft = 0.9;
    route = { kind: 'jump', to: floor, key: keyAt(floor, x), x };
    jumpTo({ x, y: floor.y }, STARTLED_ABOVE);
    // Nobody gets ready for that.
    since = CROUCH_S;
    startled = true;
  }

  /** In the air, on his way to where `route` says. */
  function leap(): void {
    const time = Math.max(0, since - CROUCH_S);
    const done = Math.min(1, time / jump.time);
    x = jump.from.x + (jump.to.x - jump.from.x) * done;
    pose.flip = flips ? -facing * Math.PI * 2 * smooth(done) : 0;
    y = done < 1 ? jump.peak + (jump.gravity * (time - jump.up) ** 2) / 2 : jump.to.y;
    if (time > 0) here = null;
    if (dives && time > jump.up && route && sinksIn(route.to)) return;
    if (pit && done > 0.45) pit = null;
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
    const way = along;
    const next = beyond;
    land(to);
    if (next) {
      // On he goes, as if it had never been in his way.
      begin(next.doing, next.lasts);
      ({ since, goal, route, fetching } = next);
      speed = across * 0.6;
      return;
    }
    // He runs on out of the jump, if there is room for it.
    const on = within(x + Math.sign(across) * between(14, 40) * size, to);
    goal = nextToCake(on, to) === on ? on : x;
    const room = Math.sqrt(2 * SLOW_DOWN * size * Math.abs(goal - x));
    speed = Math.sign(across) * Math.min(Math.abs(across), room);
    if (way !== 0 && doing === 'walk') {
      if (hops-- > 0) return hopAlong(to, way);
      goal = x;
      begin('look', 1.5);
      // He is still a bunny for a moment.
      along = way;
      return;
    }
    if (hops > 0 && onTheSpot) {
      hops -= 1;
      hop(to);
    }
  }

  /** He comes down on his feet. */
  function land(floor: Floor): void {
    y = floor.y;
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
    if (notices(floor)) return;
    // The letters are loose today.
    if (pranks && floor.charm > 1) world.turnOver?.(under);
    dives = false;
    pit = null;
    if (leafy) return begin('shake', SHAKE_S);
    if (proud) {
      proud = false;
      rejoice();
    } else if (hard > 2) begin('look', 0.7);
    else if (random() < WOBBLES && !cake?.held && !cakeOn(floor) && !along) trip();
    else begin('walk', between(2, 5));
  }

  /** What has happened to him? The first time that he gets big, he shows us. */
  function notices(floor: Floor): boolean {
    if (big === (floor.big === true)) return false;
    big = !big;
    whim = {
      look: 0.3 * facing,
      gaze: big ? -0.9 : 0.9,
      eyes: 1.25,
      brows: 1,
      open: 0.35,
      wide: 0.6,
    };
    whimLeft = 0.8;
    if (!big) return false;
    // So much weight throws up some dust.
    throwUpDust(12);
    begin('look', 0.7);
    if (!bragged || random() < 0.3) wanted ??= 'flex';
    bragged = true;
    return true;
  }

  /** To both sides of his feet. */
  function throwUpDust(count: number): void {
    for (let i = 0; i < count; i++) {
      const way = i % 2 === 0 ? 1 : -1;
      puffs.push({
        ...{ x: x + way * between(6, 13) * size, y: y - 2 * size },
        ...{ vx: way * between(35, 120) * size, vy: -between(4, 26) * size },
        ...{ size: between(1.4, 2.9) * size, age: 0.25 },
      });
    }
  }

  /** He is pleased with himself. */
  function rejoice(): void {
    whim = { eyes: 0.6, open: 0.6, wide: 1.15, brows: 0.7, smile: 1.2 };
    whimLeft = 1.8;
    if (here && nextToCake(x, here) !== x) {
      jigs = true;
      return begin('look', 0.2);
    }
    startPlay('dance', JIG_S);
  }

  /** His hands get hold of the top edge of something. `side` is set when he hangs beside it. */
  function catchHold(floor: Floor, at: number, side: number): void {
    hold = { x: at, side };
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
    const top = to.y + HANG * to.size;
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
    if (!notices(floor)) begin('look', between(0.3, 0.8));
  }

  /** What he comes down on from here, or gets hold of, if nothing changes. */
  function below(): { floor: Floor; at: number } | null {
    const grab = plan ? plan.grab : grabs;
    let nearest: { floor: Floor; at: number } | null = null;
    for (const floor of plan ? [plan.floor] : world.floors) {
      const at = floor.y + (grab ? HANG * floor.size : 0);
      if (at <= y || Math.abs(within(x, floor) - x) >= 8) continue;
      if (!nearest || at < nearest.at) nearest = { floor, at };
    }
    return nearest;
  }

  /** How big he is about to be, and how many seconds it takes until he is there. */
  function growsTo(seconds: number): { to: number; left: number } | null {
    if (here) return { to: here.size, left: GROWS_S * (1 - grown) };
    if (doing === 'fall') {
      const under = below();
      if (!under) return null;
      const [far, faster] = [under.at - y, FALL_GRAVITY * size];
      return {
        to: under.floor.size,
        left: (Math.sqrt(drop ** 2 + 2 * faster * far) - drop) / faster,
      };
    }
    if (!route) return null;
    const { size: to, y: top } = route.to;
    if (doing === 'climb') return { to, left: (y - top - HANG * to) / (CLIMB * 0.9 * size) };
    const lands =
      doing === 'jump'
        ? CROUCH_S + jump.time
        : doing === 'fly'
          ? IGNITE_S + flight.time
          : CROUCH_S + HOP_S + voyage.time;
    return { to, left: lands - since + seconds };
  }

  /**
   * On his way to where he is bigger or smaller he changes bit by bit, slowly at first and at
   * the end, and is done with it when he gets there.
   */
  function grow(seconds: number): void {
    const trip = growsTo(seconds);
    if (!trip || trip.to === size) {
      grown = 0;
      return;
    }
    const { to, left } = trip;
    const before = 1 - smooth(grown);
    grown = left > seconds ? grown + ((1 - grown) * seconds) / left : 1;
    size = grown < 1 ? to + ((size - to) * (1 - smooth(grown))) / before : to;
  }

  /** Nothing under him any more. */
  function tumble(): void {
    endJob();
    dropArt();
    flips = dives = leafy = false;
    pit = onHat = null;
    here = null;
    route = null;
    plan = null;
    shots = 0;
    hops = 0;
    // Quick enough, he gets hold of something on his way down.
    grabs = random() < 0.45 && !cake?.held;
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
    const met = (plan ? [plan.floor] : world.floors).find((floor) => {
      const at = floor.y + (grab ? HANG * floor.size : 0);
      return at > before && at <= y && Math.abs(within(x, floor) - x) < 8;
    });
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
    dropArt();
    flips = dives = leafy = false;
    pit = onHat = peel = null;
    pose.flip = 0;
    wanted = null;
    // He comes back with it.
    if (cake?.held) [cake, withoutCake] = [null, Infinity];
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
    if (straps) {
      // It is on his back or on its way by itself, and nothing in between.
      if (worn) board!.wear();
      pose.apart = springs.apart.set(Number(!worn));
    }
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
    if (pose.bow) {
      for (const spring of Object.values(bowSprings)) spring.set();
      Object.assign(pose.bow, restingBow());
    }
    // Coming from somewhere else isn't a movement.
    Object.assign(strap, { x: NaN, y: NaN, vx: 0, vy: 0, swing: 0, bounce: 0 });
    Object.assign(tip, { x: NaN, y: NaN, speed: 0, vy: 0, bobs: 0 });
    hat.bob = 0;
    toy.grown = flag.out = 0;
    rake.out = rake.works = lamp.out = lamp.down = 0;
    pose.buried = 0;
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
    const alone = stand !== null || (board !== null && !worn);
    pose.apart = springs.apart.set(Number(alone));
    for (const name of ['shoulder', 'sling'] as const) {
      pose[name] = springs[name].set(Number(straps || !alone));
    }
    const table = !stand && lacksCake() ? tableFor(null) : null;
    if (table) return floatDown(table);
    const corner = spots.find((floor) => floor.lean);
    if (!arrived && corner) {
      arrived = true;
      size = corner.size;
      big = corner.big === true;
      x = corner.lean!.x;
      y = corner.y;
      facing = -corner.lean!.side;
      yaw = Math.PI / 2;
      for (const name of ['fold', 'tilt'] as const) pose[name] = springs[name].set(lounging(name));
      goal = x;
      standOn(corner);
      if (board) return begin('lounge', LOUNGE_S);
      // His launcher is next to him, and at night his lantern is in between.
      slung = false;
      stand = putAt(x + (2 * BESIDE + (world.night === true ? 22 : 0)) * size, corner);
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
    big = floor.big === true;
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
    lookAfterCake();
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
      } else if (to && (doing !== 'jump' || Math.abs(within(route.x, to) - route.x) < 20 * size)) {
        const top = jump.to.y + to.y - route.to.y;
        if (doing === 'jump' && here) jump.to.y = top;
        else if (doing === 'jump' && top !== jump.to.y) landAt(top);
        route = { ...route, to };
      } else route = null;
      if (!route) {
        if (doing === 'jump' && since > CROUCH_S) {
          drop = jump.gravity * (since - CROUCH_S - jump.up);
          speed = (jump.to.x - jump.from.x) / jump.time;
          return tumble();
        }
        if (doing === 'climb') return tumble();
        if ((doing === 'fly' || doing === 'ride') && !here) {
          drop = Math.max(0, flight.vy);
          speed = flight.vx;
          return tumble();
        }
        if (['jump', 'fly', 'ride', 'call'].includes(doing) && here) begin('look', 0.3);
      }
    }
    if (!here) return;
    const floor = again(here, under);
    const at = doing === 'hang' || doing === 'hoist' ? hold.x : x;
    if (!floor || Math.abs(within(at, floor) - at) > 20 * size) return tumble();
    const isFree = isPlay(doing) || ['walk', 'look', 'wave', 'aim', 'stumble'].includes(doing);
    if (floor.chart !== undefined && Math.abs(floor.y - here.y) > JOLT && isFree) {
      // It is another chart by now, and that column isn't as high any more, or higher.
      startle(floor);
      here = null;
      return;
    }
    if (doing !== 'climb') y += floor.y - here.y;
    if (doing === 'jump') jump = arcTo(jump.to, jump.above);
    here = floor;
  }

  // ---------------------------------------------------------------- Firing

  /** Where something on him is that leans with him: `ahead` of him, and that high. */
  const onHim = ([ahead, up]: Shot['hand'], lean = pose.lean): Point => {
    const { turn } = pose;
    const [dx, dy, angle] = [ahead * turn, up - HIPS, lean * turn + pose.bend];
    const at = {
      x: pose.hips + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: dx * Math.sin(angle) + dy * Math.cos(angle) + HIPS + dropOf(pose),
    };
    return { x: x + at.x * size, y: y + at.y * size };
  };

  /** Where rockets come out, or where the middle of an arrow is when he lets go of it. */
  function muzzle(lift: number): Point {
    if (hasBow) {
      const lean = leanFor(lift);
      return onHim(arrowAt(lift + lean), lean);
    }
    const { front } = launcherAt(lift, 0, 1);
    return { x: x + facing * front.x * size, y: y + (dropOf(pose) + front.y) * size };
  }

  /** How to hold the launcher, for the rocket to leave straight along it. */
  function aimed(): number {
    if (pranks) return flag.lift;
    // Where it leaves from depends on the angle too, so close in on it.
    let [low, high] = hasBow ? [LOWEST, STEEPEST] : [0, Math.PI / 2];
    for (let i = 0; i < 18; i++) {
      const angle = (low + high) / 2;
      if (angleOfFire(muzzle(angle), target) > angle) low = angle;
      else high = angle;
    }
    return low;
  }

  function takeAim(findTarget: () => Point, next = false): void {
    const nearest = (hasBow ? BOW_NEAREST : NEAREST) * size;
    target = findTarget();
    // Several in a row mostly go the same way, or he would keep turning around. And with his
    // bow he needs some distance.
    for (let tries = 0; tries < 4; tries++) {
      const behind = next && (target.x - x) * facing < 0;
      if (!behind && !(hasBow && Math.abs(target.x - x) < nearest)) break;
      target = findTarget();
    }
    const before = facing;
    facing = target.x < x ? -1 : 1;
    again = next && facing === before;
    // Not back over his own head.
    if (Math.abs(target.x - x) < nearest) target.x = x + facing * nearest;
    // He never points the launcher down.
    target.y = Math.min(target.y, y - 90 * size);
    if (!hasBow) return begin('aim', between(0.45, 1));
    // With his bow he can't shoot straight up.
    const at = (angle: number) =>
      y - SHOULDERS * size - (Math.abs(target.x - x) * Math.tan(angle)) / steepness(true);
    target.y = Math.max(at(STEEPEST - 0.06), Math.min(at(LOWEST + 0.04), target.y));
    begin('aim', DRAWN_S + between(0.1, 0.4));
  }

  /** There is nothing to hit: it points to where there is the most room for his flag. */
  function aimForFun(): void {
    const [left, right] = [
      Math.min(...world.floors.map((floor) => floor.left)),
      Math.max(...world.floors.map((floor) => floor.right)),
    ];
    facing = x < (left + right) / 2 ? 1 : -1;
    flag.lift = between(...BANG_LIFTS);
    shots = 1;
    begin('aim', between(0.7, 1.2));
  }

  /** And that is all there is in it. */
  function bang(floor: Floor): void {
    flag.text = oneOf(BANGS)!;
    shotLift = flag.lift;
    const from = muzzle(flag.lift);
    floor.row.press(x, 4);
    pose.flash = 0.8;
    shout = 1;
    shots = 0;
    whirl += 26;
    if (hat.state === 'on') hatMoves = { ...hatMoves, vy: -115, lean: between(-0.3, 0.3) };
    for (let i = 0; i < 26; i++) {
      const paper = i % 3 !== 0;
      const angle = flag.lift + between(-0.5, 0.5);
      const fast = (paper ? between(60, 230) : between(15, 80)) * size;
      puffs.push({
        ...from,
        ...{ vx: facing * Math.cos(angle) * fast, vy: -Math.sin(angle) * fast },
        ...{ size: (paper ? between(1.3, 2.1) : between(2, 4)) * size, age: 0 },
        ...(paper && { petal: oneOf(CONFETTI)! }),
      });
    }
    begin('aim', BANG_S);
  }

  /** It jumps out, and goes back in before he puts the launcher away. */
  function stepFlag(seconds: number): void {
    const isOut = doing === 'aim' && shots === 0 && since < BANG_S - 0.4;
    if (!isOut) flag.speed = 0;
    else flag.speed += ((1 - flag.out) * 520 - flag.speed * 17) * seconds;
    flag.out = isOut
      ? Math.max(0, flag.out + flag.speed * seconds)
      : flag.out * Math.exp(-15 * seconds);
    if (!isOut && flag.out < 0.02) flag.out = 0;
  }

  /** How he holds his bow, if he is about to shoot or just has. */
  function shotNow(): Shot | null {
    // He has to be turned the right way first, with the bow in his hand.
    if (doing !== 'aim' || !pose.bow || (since === 0 && !again)) return null;
    const angle = pose.lift + pose.lean;
    return shots > 0 ? shotAt(since, angle, again) : letGoAt(since, angle);
  }

  /** Whether he is turned the right way, with the launcher on his shoulder, or his bow drawn, and pointed. */
  function ready(): boolean {
    const lift = aimed();
    const inPlace = pose.bow
      ? pose.bow.strung
      : pose.shoulder > 0.985 && pose.sling < 0.005 && pose.apart < 0.005;
    return (
      inPlace &&
      pose.turn === facing &&
      Math.abs(pose.tilt) < 0.01 &&
      Math.abs(pose.lean - (hasBow ? leanFor(lift) : 0)) < 0.01 &&
      Math.abs(pose.lift - lift) < 0.02
    );
  }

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
    // With his rake he goes backwards.
    const way = doing === 'rake' || thrown ? facing * Math.sign(next - x) : 1;
    pose.stride += (way * Math.abs(next - x)) / size / strideLength(pose.walking);
    walked += (next - x) / size;
    x = next;
    under = keyAt(floor, x);
  }

  function shoot(floor: Floor): void {
    const lift = aimed();
    springs.lift.at = lift;
    shotLift = lift;
    const from = muzzle(lift);
    const far = Math.hypot(target.x - from.x, target.y - from.y);
    fire(from, target, FLIGHT_S + far * FLIGHT_PER_PX, size);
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

  /** He lets go of the string, and the arrow leaves from where it is. */
  function letFly(floor: Floor): void {
    const { bow } = pose;
    if (!bow) return;
    const [dx, dy] = [pose.holdBX - pose.holdAX, pose.holdBY - pose.holdAY];
    const long = Math.hypot(dx, dy);
    const half = ARROW / 2 / long;
    const from = {
      x: x + (pose.holdAX + dx * half) * size,
      y: y + (pose.holdAY + dy * half) * size,
    };
    const far = Math.hypot(target.x - from.x, target.y - from.y);
    fire(from, target, ARROW_S + far * ARROW_PER_PX, size);
    floor.row.press(x, 2.5);
    Object.assign(bow, { arrow: 0, twang: 1 });
    shotLift = pose.lift;
    shout = 1;
    sinceShot = 0;
    shots -= 1;
    if (shots === 0 && random() < KISSES_AFTER) wanted = 'kiss';
    if (hat.state !== 'on') return;
    if (random() < BOW_HAT_LOST) loseHat(floor);
    else hatMoves = { ...hatMoves, vy: -between(20, 45), lean: between(-0.12, 0.12) };
  }

  /** Off it goes, backwards if there is room, to come down on this floor. Not on the cake. */
  function loseHat(floor: Floor): void {
    shots = 0;
    const far = between(35, 80) * size;
    const treat = cakeOn(floor);
    // He bends down to it, and needs room for that as well.
    const room = treat ? (baked!.wide + WITH_LAUNCHER) * size : 0;
    const isFree = (at: number) =>
      within(at, floor) === at && (!treat || Math.abs(treat.x - at) > room);
    const spots = [far, -far, 35 * size, 20 * size, 0].map((back) => x - facing * back);
    if (treat) spots.push(treat.x + room + 4, treat.x - room - 4);
    const spot = spots.find(isFree) ?? within(x + facing * far, floor);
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
    // A start upwards or a landing presses all of it down, and it springs back.
    const push = Math.max(-300, Math.min(300, vy - tip.vy));
    tip.vy = vy;
    tip.bobs += push * 0.022 - (hat.bob * 260 + tip.bobs * 11) * seconds;
    hat.bob = Math.max(-0.5, Math.min(0.5, hat.bob + tip.bobs * seconds));
  }

  /** It comes back to him. */
  function recallHat(): void {
    hat.state = 'carried';
    hatFrom = { x: hat.x, y: hat.y };
    hatMoves = { up: 0, vx: 0, vy: 0, lean: 0, time: 0 };
  }

  /** What turns the propeller on his hat: a breeze, his steps, or he flies with it. */
  function turnPropeller(seconds: number): void {
    const step = sinceSlip();
    const starts = doing === 'fly' ? (here ? smooth(Math.min(1, since / (0.8 * warms))) : 1) : 0;
    const spins = step > SPINS_AT && step < SPUN_OFF_AT + 0.35;
    const breeze = 1 + 7 * Math.abs(gust.left > 0 ? gust.wind : 0);
    const air = doing === 'jump' || doing === 'fall' ? 13 : 0;
    const pushed = Math.max(breeze, air, (4 * Math.abs(speed)) / size / PACE);
    // With a peel on it, it is stuck.
    const goal = Math.max(WHIRLS * Math.max(starts, Number(spins)), peel?.at === 'on' ? 0 : pushed);
    whirl += (goal - whirl) * ease(goal > whirl ? 5 : 1.5, seconds);
    if (peel?.at === 'on' && !spins) whirl = 0;
    propeller.angle = (propeller.angle + whirl * seconds) % (2 * Math.PI);
    propeller.blur = Math.min(1, Math.max(0, (whirl - 13) / 16));
  }

  // ---------------------------------------------------------------- The peel of a banana

  /** How long ago he has stepped on it, or less than 0 if he hasn't. */
  const sinceSlip = () => (peel && doing === 'slip' && since >= peel.trod ? since - peel.trod : -1);

  /** He throws it behind him, and has to come back that way to slip on it. */
  function roomToSlip(floor: Floor): boolean {
    const [back, ahead] = [x - facing * (PEEL_AT + SLIP_ROOM) * size, x + facing * 20 * size];
    const [low, high] = [Math.min(back, ahead), Math.max(back, ahead)];
    const isClear = !stand || stand.x < low || stand.x > high;
    return within(low, floor) === low && within(high, floor) === high && isClear;
  }

  /** Away with it, and then there it is again. Gives how fast he goes. */
  function slip(seconds: number, floor: Floor): number {
    const isNow = (at: number, time = since) => time >= at && time - seconds < at;
    if (!peel) {
      const from = { x: x + pose.holdAX * size, y: y + pose.holdAY * size };
      peel = { ...from, from, at: 'hand', angle: 0, vx: 0, vy: 0, gone: 0, trod: Infinity };
      toy.grown = 0;
    }
    if (since < 0.1 && pose.turn !== facing) {
      since = 0;
      return 0;
    }
    if (peel.at === 'hand' && since >= PEEL_FLIES_AT) {
      Object.assign(peel, { at: 'flies', from: { x: peel.x, y: peel.y }, vx: facing });
    }
    if (peel.at === 'flies' && since >= PEEL_LIES_AT) {
      Object.assign(peel, { at: 'lies', angle: 0 });
      floor.row.press(peel.x, 1.5);
    }
    const step = sinceSlip();
    if (step < 0) {
      if (since < STROLLS_AT) return 0;
      const left = (peel.x - x) / size;
      facing = -peel.vx;
      if (pose.turn * facing < 0.5) return 0;
      if (left * facing > 6 && since < STROLLS_AT + 4) return facing * PACE * 0.95 * size;
      peel.trod = since;
      Object.assign(peel, { at: 'up', from: { x: peel.x, y: peel.y } });
      return speed;
    }
    if (isNow(HITS_GROUND_AT, step)) {
      floor.row.press(x, 12);
      tip.bobs -= 10;
      throwUpDust(8);
    }
    if (isNow(CROWNED_AT, step)) {
      peel.at = 'on';
      tip.bobs -= 6;
    }
    if (isNow(SPUN_OFF_AT, step)) throwOff();
    if (step > SLIP_S) {
      [whim, whimLeft] = [GLAD, 1];
      begin('look', 0.6);
    }
    return step < HITS_GROUND_AT ? facing * PACE * 0.9 * size : 0;
  }

  /** It flies off to one side, and is gone. */
  function throwOff(): void {
    if (!peel || peel.at === 'off') return;
    if (peel.at === 'on') Object.assign(peel, { x: hat.x, y: hat.y - 14 * size });
    const flung = peel.at === 'on';
    peel.vx = flung ? -facing * 190 * size : 0;
    peel.vy = flung ? -150 * size : 0;
    peel.at = 'off';
  }

  function stepPeel(seconds: number): void {
    if (!peel) return;
    if (doing !== 'slip') throwOff();
    const { from, at } = peel;
    const over = (to: Point, part: number, high: number) => {
      peel!.x = mix(from.x, to.x, part);
      peel!.y = mix(from.y, to.y, part) - 4 * high * size * part * (1 - part);
    };
    if (at === 'hand') {
      Object.assign(peel, { x: x + pose.holdAX * size, y: y + pose.holdAY * size });
    } else if (at === 'flies') {
      const part = (since - PEEL_FLIES_AT) / (PEEL_LIES_AT - PEEL_FLIES_AT);
      const to = x - facing * PEEL_AT * size;
      over({ x: to, y: here ? here.row.heightAt(to) : y }, Math.min(1, part), 16);
      peel.angle = -facing * (1 - Math.min(1, part)) * 5;
    } else if (at === 'lies' && here) peel.y = here.row.heightAt(peel.x);
    else if (at === 'up') {
      const part = Math.min(1, sinceSlip() / CROWNED_AT);
      over({ x: hat.x, y: hat.y - 14 * size }, part, 62);
      peel.angle = facing * (1 - part) * 4 * Math.PI;
    } else if (at === 'off') {
      peel.gone += seconds;
      peel.vy += 420 * size * seconds;
      peel.x += peel.vx * seconds;
      peel.y += peel.vy * seconds;
      peel.angle += (Math.sign(peel.vx) || 0) * 11 * seconds;
      // Until he is on his feet again, it still says since when he sits there.
      if (peel.gone > 0.8 && doing !== 'slip') peel = null;
    }
  }

  function paintPeel(ctx: CanvasRenderingContext2D): void {
    if (!peel) return;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, Math.max(0, (0.8 - peel.gone) * 3));
    ctx.translate(peel.x, peel.y);
    ctx.rotate(peel.angle);
    ctx.scale(size, size);
    const hangs = { hand: 1, flies: 0.7, lies: 0, up: 0.8, on: 1, off: 0.6 }[peel.at];
    drawPeel(ctx, hangs);
    ctx.restore();
  }

  function holdPeel(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(peel!.x, peel!.y);
    ctx.scale(size, size);
    drawFist(ctx, [0, 0], { angle: -0.4 * facing, side: 1, thick: 3 }, 0, 1);
    ctx.restore();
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
    const behind = { x: x - facing * 9 * size, y: y - 38 * size };
    item = { ...behind, kind: 'hat', angle: 0, size: 0.1, logo: world.crown.hat };
    itemFrom = behind;
    begin('crown', CROWN_S);
  }

  /** Where he holds a hat: at its edge, on his side of it. */
  function rimOf({ x: atX, y: atY, angle, size: big }: Point & { angle: number; size: number }) {
    const far = -facing * 5.6 * big;
    return { x: atX + Math.cos(angle) * far, y: atY + Math.sin(angle) * far + 0.8 * big };
  }

  /** From below, with his fingers over its edge. */
  const gripOnRim = ({ angle }: { angle: number }): Grip =>
    facing < 0 ? { angle: angle + Math.PI, side: 1, thick: 2.2 } : { angle, side: -1, thick: 2.2 };

  /** How much of it is still behind his back, when he takes it out from there. */
  const comesOut = () =>
    item?.kind === 'hat' && since < 0.5 && !tossed
      ? 1 - smooth(during(((item.x - x) * facing) / size, 9, 14))
      : 0;

  function drawHeldHat(ctx: CanvasRenderingContext2D): void {
    if (item?.kind !== 'hat') return;
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.angle);
    ctx.scale(item.size, item.size);
    // Snowmen get a Santa hat, whatever he wears.
    if (item.logo) drawLogoHat(ctx, item.logo, hat.flop, 0);
    else drawHat(ctx, OUTFITS.december, item.flop ?? hat.flop);
    ctx.restore();
    // Once his hand is there.
    const rim = rimOf(item);
    const far = Math.hypot(rim.x - (x + pose.holdAX * size), rim.y - (y + pose.holdAY * size));
    ctx.save();
    ctx.translate(rim.x, rim.y);
    ctx.scale(size, size);
    drawFist(ctx, [0, 0], gripOnRim(item), 0, 1 - smooth(during(far / size, 1.5, 4.5)));
    ctx.restore();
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
    item.y = y + (dropOf(pose) - HOLDS_UP) * size;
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
    drawLogoHat(ctx, crown.hat, hat.flop, part);
    ctx.restore();
  }

  // ---------------------------------------------------------------- Painting, in MS Paint

  /** What to paint? Not the same as the last few times. `wish` is the color that someone wants. */
  function newArt({ pictures, likes: suitsDay }: Studio, wish: PaintColor | null): Art {
    const inColor = pictures.filter((one) => !wish || suits(one, wish));
    const fresh = inColor.filter(({ name }) => !paintedBefore.includes(name));
    const picture = oneOf(fresh.length > 0 ? fresh : inColor, (one) => (suitsDay(one) ? 5 : 1))!;
    paintedBefore = [...paintedBefore.slice(-5), picture.name];
    const color = wish ?? oneOf(colorsFor(picture))!;
    return {
      ...{ picture, color, asked: wish !== null, dipped: false, tries: 0 },
      ...{ strokes: strokesFor(picture, color, -1), painted: null, side: -1, from: null, done: 0 },
    };
  }

  /** He puts his brush away. What is on the wall by then stays there for a while. */
  function dropArt(): void {
    if (art?.painted) world.studio?.paper.finish(art.painted);
    art = null;
  }

  /** The next thing to do for it: get some paint, find a free spot, paint. Gives false if there is nothing. */
  function goOnPainting(floor: Floor): boolean {
    const { studio } = world;
    if (studio?.pick && !art?.painted) art = newArt(studio, studio.take());
    if (!art) return false;
    if (!studio || art.tries > 7) {
      dropArt();
      return false;
    }
    art.tries++;
    slung = true;
    let place: { floor: Floor; from: number; way: number } | null;
    if (art.dipped) place = placeToPaint(studio, art);
    else {
      // The color ahead of him, and not off the end for it.
      const { colors } = studio;
      const at = studio.whereIs(art.color);
      const far = 15 * colors.size;
      const spots = [-1, 1].filter((way) => within(at - way * far, colors) === at - way * far);
      const near = (way: number) => 1 / (30 + Math.abs(at - way * far - x));
      const way = oneOf(spots, (one) => near(one) ** 2) ?? 1;
      place = { floor: colors, from: at - way * far, way };
    }
    if (!place) {
      // He waits until there is some room for it.
      begin('look', 0.9);
      return true;
    }
    if (!isSame(place.floor, floor)) {
      const { asked } = art;
      const there = (one: Floor) => isSame(one, place.floor);
      if (cross(floor, there, { hurry: asked, rather: 'on foot' })) return true;
      if (stand) fetchStand(floor);
      else begin('look', 0.7);
      return true;
    }
    job = { kind: art.dipped ? 'paint' : 'dip', from: place.from, way: place.way };
    resume(floor);
    return true;
  }

  const isSame = (one: Floor, other: Floor) => placeOf(one) === placeOf(other);

  /** A free spot on the wall, not too far away, and with room for him next to it. */
  function placeToPaint(
    { walls, paper, corner }: Studio,
    it: Art,
  ): { floor: Floor; from: number; way: number } | null {
    const { columns, rows } = it.strokes;
    const standsAt = (floor: Floor, left: number, wide: number, side: number) =>
      side < 0 ? left - PAINTS_FROM * floor.size : left + wide + PAINTS_FROM * floor.size;
    if (it.painted) {
      // That is where he has been on his way to.
      const { left, square } = it.painted;
      const wall = walls.find(({ floor }) => placeOf(floor) === it.from);
      if (!wall) return null;
      const from = standsAt(wall.floor, corner.x + left, columns * square, it.side);
      return { floor: wall.floor, from, way: -it.side };
    }
    const spots: (Pick<Painted, 'left' | 'top' | 'square'> & {
      floor: Floor;
      from: number;
      side: number;
    })[] = [];
    for (const { floor, left, right, ...wall } of walls) {
      const square = squareOn(floor);
      const [wide, high] = [columns * square, rows * square];
      if (wall.bottom - wall.top < high) continue;
      // At the height of his shoulders, or a little lower.
      const best = Math.max(wall.top, floor.y - SHOULDERS * floor.size - high / 2);
      const top = Math.round(Math.min(best, wall.bottom - high) - corner.y);
      for (let at = Math.ceil(left); at + wide <= right; at += 9) {
        const spot = { left: Math.round(at - corner.x), top, square };
        const taken = paper.pictures.some(
          (one) =>
            spot.left < one.left + one.columns * one.square + FRAME &&
            spot.left + wide + FRAME > one.left &&
            top < one.top + one.rows * one.square + FRAME &&
            top + high + FRAME > one.top,
        );
        if (taken) continue;
        for (const side of [-1, 1]) {
          const from = standsAt(floor, at, wide, side);
          if (within(from, floor) === from) spots.push({ ...spot, floor, from, side });
        }
      }
    }
    const best = oneOf(spots, ({ floor, from }) => {
      const near = 60 / (60 + Math.abs(from - x) + 2 * Math.abs(floor.y - y));
      // Right here when someone waits for it.
      return it.asked ? near ** 3 : near;
    });
    if (!best) {
      const [oldest] = [...paper.pictures].sort((a, b) => (b.age ?? 0) - (a.age ?? 0));
      if (oldest) paper.takeOff(oldest);
      return null;
    }
    const { left, top, square, floor, from, side } = best;
    it.side = side;
    it.from = placeOf(floor);
    it.strokes = strokesFor(it.picture, it.color, side);
    it.painted = paper.start({ left, top, square }, it.strokes);
    return { floor, from, way: -side };
  }

  /** He is next to the color, or to where the picture goes: his brush comes out. */
  function startPainting(way: number): void {
    facing = way;
    if (!art || pose.turn !== facing || !handsFree()) return;
    if (!art.dipped) return begin('dip', DIP_S);
    brush.colors = [...new Set(art.strokes.dabs.map(({ color }) => color))];
    begin('paint', art.strokes.seconds + 0.45);
  }

  function dip(floor: Floor): void {
    const { studio } = world;
    if (!art || !studio || job?.kind !== 'dip') {
      endJob();
      return decide(floor);
    }
    if (since > DIPS_AT && !art.dipped) {
      art.dipped = true;
      art.tries = 0;
      brush.color = art.color;
      const at = studio.whereIs(art.color);
      floor.row.press(at, 6);
      splash(studio, at, art.color, 10);
    }
    if (since < lasts) return;
    job = null;
    decide(floor);
  }

  function paint(floor: Floor): void {
    const { studio } = world;
    if (!art?.painted || !studio || job?.kind !== 'paint') {
      endJob();
      dropArt();
      return decide(floor);
    }
    const { dabs } = art.strokes;
    for (; art.done < dabs.length && dabs[art.done]!.at <= since; art.done++) {
      const { squares, color } = dabs[art.done]!;
      for (const square of squares) art.painted.squares[square] = color;
    }
    brush.color = brushAt(art.strokes, since).color;
    if (since < lasts) return;
    // There! He has a good look at it, and then he is pleased with himself.
    dropArt();
    job = null;
    inspired = 0;
    whim = { look: facing, gaze: 0, eyes: 1.1, brows: 0.9, open: 0.3, wide: 1.1, smile: 1.2 };
    whimLeft = 1.3;
    wanted = random() < 0.55 ? 'dance' : 'wave';
    begin('look', 1.3);
  }

  /** Drops of a color fly up from there. */
  function splash({ paper, corner, colors }: Studio, at: number, color: PaintColor, count: number) {
    paper.splash({ x: at - corner.x, y: colors.y - corner.y }, color, count);
  }

  /** Where the tip of his brush has to be, if he has it in his hand. */
  function brushTip(): (Point & { loads: number }) | null {
    const { studio } = world;
    const holds = ['dip', 'paint', 'walk', 'look', 'jump'].includes(doing);
    if (!art || !studio || !holds || (!art.dipped && doing !== 'dip')) return null;
    const carried = onHim([15.5, -54]);
    const between = (from: Point, to: Point, part: number, loads = 0) => ({
      ...{ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part },
      loads,
    });
    const after = (from: number, to: number) => during(since, from, to);
    if (doing === 'dip') {
      const at = studio.whereIs(art.color);
      const into = { x: at, y: (here?.row.heightAt(at) ?? y) + 2 * size };
      return between(carried, into, after(0.3, DIPS_AT) - after(DIPS_AT + 0.08, DIP_S - 0.1));
    }
    if (doing !== 'paint' || !art.painted) return { ...carried, loads: 0 };
    const { left, top, square } = art.painted;
    const tip = brushAt(art.strokes, since);
    const { corner } = studio;
    const there = { x: corner.x + left + tip.x * square, y: corner.y + top + tip.y * square };
    const { x: atX, y: atY } = onHim(PALETTE_AT);
    // Some more paint from what he holds in his other hand.
    const now = between(there, { x: atX + 5 * facing * size, y: atY - 4 * size }, tip.loads);
    const part = after(0.05, STARTS_S) - after(lasts - 0.42, lasts - 0.1);
    return between(carried, now, part, tip.loads);
  }

  /** His hand is behind the tip: further below it when that is close to him, and above his palette. */
  function brushHand(tip: Point & { loads: number }): Point {
    const from = onHim([-3, -SHOULDERS]);
    const [ahead, up] = [((tip.x - from.x) * facing) / size, (from.y - tip.y) / size];
    const far = smooth(Math.min(1, Math.max(0, (Math.hypot(ahead, up) - 18) / 30)));
    const paints = 1.05 + (Math.atan2(up, ahead) - 1.05) * far;
    const angle = paints + (-0.75 - paints) * tip.loads;
    const [dx, dy] = [ahead - BRUSH * Math.cos(angle), up - BRUSH * Math.sin(angle)];
    // No further than his arm is long.
    const part = Math.min(1, (ARM + SHRUG - 1) / Math.hypot(dx, dy));
    return { x: from.x + dx * part * facing * size, y: from.y - dy * part * size };
  }

  /** Move his brush along with that, and take it out or put it away. */
  function moveBrush(seconds: number): void {
    const tip = brushTip();
    inspired += seconds;
    if (tip) {
      const to = { x: (tip.x - x) / size, y: (tip.y - y) / size };
      const part = brush.grown < 0.05 ? 1 : ease(55, seconds);
      brush.x += (to.x - brush.x) * part;
      brush.y += (to.y - brush.y) * part;
    }
    if (tip && !art!.dipped && brush.grown < 0.05) brush.color = null;
    // They are there once his hands are, and gone before those are.
    const ends = doing === 'paint' && since > lasts - 0.28;
    const holds = tip !== null && pose.gripA > 0.8 && !ends;
    brush.grown += (Number(holds) - brush.grown) * ease(16, seconds);
    const both = doing === 'paint' && pose.gripB > 0.8 && !ends;
    brush.palette += (Number(both) - brush.palette) * ease(16, seconds);
  }

  /** What he steps in sticks to his soles, and from there to what he steps on after that. */
  function markSteps(feet: readonly { x: number; raised: number }[], grounded: boolean): void {
    const { studio } = world;
    feet.forEach((foot, index) => {
      const sole = soles[index]!;
      const before = sole.down;
      sole.down = grounded && foot.raised < 0.6;
      if (!studio) sole.left = 0;
      if (!studio || !sole.down || !here?.big) return;
      const at = x + foot.x * size;
      if (isSame(here, studio.colors)) {
        const color = studio.colorAt(at);
        const fresh = !before || color !== sole.color;
        const count = landed < 0.05 ? 3 + Math.round(3 * hard) : 2;
        if (fresh && !(landed >= 0.05 && random() < 0.3)) splash(studio, at, color, count);
        Object.assign(sole, { color, left: PRINTS });
      } else if (!before && sole.left > 0 && sole.color) {
        const { paper, corner } = studio;
        const wide = (4 + sole.left * 0.55) * size;
        // On top of the letters when they are up again, and not across a higher one next to it.
        const under = here.row.pieces.filter(
          ({ left, right }) => left < at + wide / 2 && right > at - wide / 2,
        );
        if (under.length === 0) return;
        const top = Math.min(...under.map((piece) => piece.top));
        paper.print({ x: at - corner.x, y: top - 1 - corner.y }, wide, sole.color);
        sole.left--;
      }
    });
  }

  // ---------------------------------------------------------------- The cake, on AppWatch's birthday

  const cakeOn = (floor: Floor) => (cake?.floor && isSame(cake.floor, floor) ? cake : null);
  /** Whether it is time for another one. */
  const lacksCake = () => (!cake || cake.waits) && withoutCake > NEXT_CAKE_S;

  /** A place for it on this floor, or on any of them, with room for him next to it: he faces that `way`. */
  function tableFor(on: Floor | null): { floor: Floor; at: number; way: number } | null {
    if (!baked) return null;
    const { wide, high } = baked;
    const everywhere = () =>
      world.floors.filter(inView).map((floor): Table => ({ ...floor, floor }));
    const tables = world.findTables?.(wide, high) ?? everywhere();
    const spots = tables
      .filter(({ floor }) => !on || isSame(floor, on))
      .flatMap((table) =>
        [-1, 1].flatMap((way) => {
          const { floor, left, right } = table;
          const [away, half] = [served * floor.size, wide * floor.size];
          const least = Math.max(left + half, floor.left + (way > 0 ? away : 0));
          const most = Math.min(right - half, floor.right - (way > 0 ? 0 : away));
          if (least > most) return [];
          // Not far from where he is by now.
          const near = x + way * (served + between(25, 60)) * floor.size;
          const places = [0.12, 0.35, 0.6, 0.88].map((part) => mix(least, most, part));
          if (on) places.push(Math.min(most, Math.max(least, near)));
          return places.map((at) => {
            const room = table.roomAt?.(at - way * away) ?? 1;
            const close = on ? 1 / (1 + Math.abs(at - near) / (90 * size)) : 1;
            return { floor, at, way, worth: room ** 4 * close * (60 + most - least) };
          });
        }),
      );
    // The best place is next to a word. Cards may go somewhere else.
    const good = ({ lean, loose }: Floor) => (lean ? 8 : loose ? 0.2 : 1);
    return oneOf(spots, ({ floor, worth }) => worth * good(floor)) ?? null;
  }

  /** `age` is above 0 when he comes with it, and doesn't have to take it out first. */
  const newCake = (age: number): Cake => ({
    ...{ x, y, size, flames: createFlames(baked!), held: true, age, waits: false },
    ...{ floor: null, key: null, base: 0, tilt: 0, tips: 0, speed: 0, drop: 0 },
    ...{ blown: 0, relights: 0 },
  });

  /** He comes down from above, with his launcher for a jetpack and the cake in his hands. */
  function floatDown({ floor, at, way }: NonNullable<ReturnType<typeof tableFor>>): void {
    arrived = true;
    size = floor.size;
    big = floor.big === true;
    facing = way;
    yaw = way > 0 ? 0 : Math.PI;
    pose.turn = way;
    const to = within(at - way * (served + between(30, 80)) * size, floor);
    x = to - way * 80 * size;
    y = world.view.top - 14 * size;
    const time = Math.min(3, Math.max(1.6, (floor.y - y) / (88 * size)));
    route = { kind: 'fly', to: floor, key: keyAt(floor, to), x: to };
    cake = newCake(9);
    begin('fly');
    flight = { from: { x, y }, curve: STRAIGHT, time, vx: 0, vy: 0, floats: true };
    since = IGNITE_S;
  }

  /** Where does it go? He takes it there, and somewhere else if there is no room for it here. */
  function serve(floor: Floor): void {
    slung = true;
    const table = tableFor(floor);
    if (table) {
      const { at, way } = table;
      seeks = 0;
      job = { kind: 'serve', from: at - way * served * size, way, at };
      return resume(floor);
    }
    seeks++;
    if (cross(floor, (one) => tableFor(one) !== null)) return;
    if (seeks > 6 && cake) burst(cake);
    begin('look', 1);
  }

  /** As long as a candle burns, he wants to blow it out. Gives false if there is none, or he can't get there. */
  function blowOut(floor: Floor): boolean {
    const on = cake?.floor;
    if (!cake || !on || cake.flames.burning === 0 || !inView(on)) return false;
    if (cake.blown >= RELIGHTS_S.length) return false;
    slung = true;
    if (!isSame(on, floor)) return cross(floor, (one) => isSame(one, on), { rather: 'on foot' });
    const { x: at } = cake;
    const spots = [-1, 1]
      .map((way) => ({ way, from: at - way * blownFrom * size }))
      .filter(({ from }) => within(from, floor) === from)
      .sort((a, b) => Math.abs(a.from - x) - Math.abs(b.from - x));
    if (!spots[0]) return false;
    job = { kind: 'blow', ...spots[0] };
    resume(floor);
    return true;
  }

  /** He is where he needs to be for it. */
  function startWithCake({ kind, way }: { kind: 'serve' | 'blow'; way: number }): void {
    facing = way;
    if (pose.turn !== facing || !handsFree()) return;
    if (kind === 'blow') {
      if (cake?.blown === 0 && breaths === 0) begin('wish', WISH_S);
      else takeBreath();
    } else if (!cake || cake.waits) cake = newCake(0);
    // He had that one behind his back.
    else if (cake.age > 0.7) begin('serve', SERVE_S);
  }

  function takeBreath(): void {
    const many = Math.ceil((cake?.flames.burning ?? 0) / PER_BREATH);
    breaths = 0;
    begin('blow', BREATH_S * Math.min(MOST_BREATHS, Math.max(1, many)));
  }

  /** Where its foot is while he has it: from behind him to right in front of him, and down. */
  function cakeInHands(): Point {
    const out = smooth(Math.min(1, (cake?.age ?? 0) / 0.6));
    const ahead = mix(-6, carried, out) * pose.turn;
    // Lower while he turns to us with it, or its flames would be in his face.
    const up = mix(36, CAKE_UP - 9 * (1 - Math.abs(pose.turn)), out);
    const held = { x: x + (pose.hips + ahead) * size, y: y + (dropOf(pose) - up) * size };
    if (doing !== 'serve' || job?.kind !== 'serve' || !here) return held;
    const down = during(since, 0.1, SERVED_AT);
    return { x: mix(held.x, job.at, down), y: mix(held.y, here.row.heightAt(job.at), down) };
  }

  /** Both of his hands are under the plate. */
  function cakeHands(one: Cake): [Point, Point] {
    const under = one.y - (STAND - 2.4) * one.size;
    // On both sides of it when he is turned to us.
    const aside = 9 * (1 - Math.abs(pose.turn)) * one.size;
    // A big one slips out of them a bit on its way down, so that his face stays clear of the flames.
    const slips = doing === 'serve' ? 0.8 * bulk * during(since, 0.1, SERVED_AT) : 0;
    const at = (ahead: number) => one.x + pose.turn * (ahead - slips - carried) * one.size;
    return [
      { x: at(24.5) - aside, y: under },
      { x: at(13) + aside, y: under },
    ];
  }

  /** From below, with his fingers around the edge of the plate. */
  function gripsOnCake(): [Grip, Grip] {
    const left = pose.turn < 0;
    const grip = { angle: left ? Math.PI : 0, side: left ? 1 : -1, thick: 2.4 };
    return [grip, grip];
  }

  /** On the edge that he hangs from, on the wall that he climbs, or a fist as he flies up. */
  function gripsOnTheWay(): readonly [Grip | null, Grip | null] | null {
    const onEdge = { angle: 0, side: -1, thick: 1.6 };
    const onWall = { angle: -Math.PI / 2, side: facing, thick: 1.6 };
    if (doing === 'hang' || doing === 'hoist') return [onEdge, onEdge];
    if (doing === 'climb') return [onWall, onWall];
    if (doing !== 'fly' || here || flight.vy >= -20) return null;
    return [null, { angle: facing > 0 ? 0.35 : Math.PI - 0.35, side: facing, thick: 0.4 }];
  }

  /** One hand on the end of what he has on his back, to swing it off or on. */
  function gripsOnPack(): readonly [Grip, null] {
    const { lean } = mountAt(pose, sits ? 'broom' : 'carrot');
    return [{ angle: lean - Math.PI / 2, side: -facing, thick: sits ? 2 : 6 }, null];
  }

  /** On its edge, on both sides. */
  function gripsOnBasket(): [Grip, Grip] {
    const grip = { angle: facing > 0 ? 0 : Math.PI, side: facing, thick: 2 };
    return [grip, grip];
  }

  /** From his side of the launcher, with his fingers around it. */
  function gripsOnTube(): [Grip, Grip] {
    const { lift } = launcherAt(pose.lift, 0, pose.shoulder, pose.sling);
    const angle = mix(lift, Math.PI / 2, pose.apart);
    const grip = {
      ...{ angle: Math.atan2(-Math.sin(angle), Math.cos(angle) * facing), side: facing },
      thick: 6,
    };
    return [grip, grip];
  }

  /** How far down he is while he puts it there: 0 when he stands. */
  const bows = () => during(since, 0, SERVED_AT) - during(since, SERVED_AT, SERVE_S);

  function paintCake(ctx: CanvasRenderingContext2D, one: Cake): void {
    ctx.save();
    ctx.translate(one.x, one.y);
    ctx.scale(one.size, one.size);
    ctx.rotate(one.tilt);
    drawCake(ctx, baked!, one.flames, pose.clock);
    ctx.restore();
  }

  /** There it stands. */
  function putCake(floor: Floor): void {
    if (job?.kind !== 'serve' || !cake) {
      endJob();
      return decide(floor);
    }
    if (cake.held && since > SERVED_AT) standCake(cake, floor, 3);
    if (since < lasts) return;
    job = null;
    whim = { look: 0, eyes: 1.1, brows: 0.8, open: 0.5, wide: 1.2, smile: 1.2 };
    whimLeft = 1;
    begin('look', 0.9);
  }

  function standCake(one: Cake, floor: Floor, weight: number): void {
    const { x: at } = one;
    Object.assign(one, { held: false, floor, key: keyAt(floor, at), base: floor.y, drop: 0 });
    one.y = floor.row.heightAt(at);
    floor.row.press(at, weight);
  }

  /** With a deep breath, and more of them if there are a lot of candles. */
  function blowCandles(floor: Floor): void {
    if (job?.kind !== 'blow' || !cake?.floor) {
      endJob();
      return decide(floor);
    }
    const { flames } = cake;
    if (since - breaths * BREATH_S > BLOWS_AT) {
      const left = Math.max(1, Math.round(lasts / BREATH_S) - breaths);
      flames.blow(-job.way, Math.ceil(flames.burning / left), BLOWS_S);
      breaths++;
    }
    if (since < lasts) return;
    job = null;
    cake.relights = RELIGHTS_S[cake.blown] ?? 0;
    cake.blown++;
    if (cake.blown > 1) {
      // Was that all of them now?
      whim = { quirk: 1, look: facing, gaze: -0.6, eyes: 0.8, brows: 0.4, smile: 0.3 };
      whimLeft = 1.6;
      return begin('look', 1.8);
    }
    const from = { x: cake.x, y: cake.y - baked!.high * cake.size };
    if (world.findTarget) fire(from, { x: from.x, y: from.y - 230 * size }, 1, size);
    jigs = true;
    startPlay('cheer');
  }

  /** The page has changed, or was scrolled. With nothing under it any more, it falls. */
  function lookAfterCake(): void {
    if (!cake || cake.held || cake.drop > 0) return;
    const { waits } = cake;
    cake.floor = stillUnder(cake);
    cake.waits = !cake.floor && !isSeen(cake);
    if (cake.floor) cake.base = cake.floor.y;
    // It isn't the same page any more.
    else if (waits && !cake.waits) loseCake();
  }

  function loseCake(): void {
    cake = null;
    withoutCake = 0;
  }

  /** There is no room for it: all that is left of it is confetti. */
  function burst(one: Cake): void {
    const from = { x: one.x, y: one.y - 26 * one.size };
    for (const side of [-1, 1]) {
      fire(from, { x: from.x + side * 110 * size, y: from.y - 150 * size }, 1, size);
    }
    loseCake();
  }

  function dropCake(one: Cake, seconds: number): void {
    const before = one.y;
    one.drop = Math.min(FASTEST_FALL * one.size, one.drop + FALL_GRAVITY * one.size * seconds);
    one.y += one.drop * seconds;
    const met = world.floors.find(
      (floor) => floor.y > before && floor.y <= one.y && Math.abs(within(one.x, floor) - one.x) < 8,
    );
    if (!met) {
      if (one.y - 90 * one.size > world.view.bottom) loseCake();
      return;
    }
    const { wide, high } = baked!;
    const tables = world.findTables?.(wide, high);
    const isTable = ({ floor, left, right }: Table) =>
      isSame(floor, met) && left <= one.x - wide * met.size && right >= one.x + wide * met.size;
    if (tables && !tables.some(isTable)) return burst(one);
    one.size = met.size;
    standCake(one, met, 8);
  }

  /** What the cake and its flames do. */
  function stepCake(seconds: number): void {
    withoutCake += seconds;
    if (!cake || seconds === 0) return;
    const before = cake.age === 0 || cake.age === 9 ? null : cake.x;
    cake.age += seconds;
    if (cake.held) {
      cake.size = size * Math.min(1, 0.1 + cake.age * 3);
      Object.assign(cake, cakeInHands());
    } else if (cake.floor) {
      cake.y = cake.floor.row.heightAt(cake.x);
      cake.floor.row.press(cake.x, 0.4);
    } else if (!cake.waits) dropCake(cake, seconds);
    // It may be gone by now.
    const one = cake as Cake | null;
    if (!one) return;
    if (!one.waits) withoutCake = 0;
    const moved = before === null ? 0 : (one.x - before) / one.size / seconds;
    const speeds = Math.max(-320, Math.min(320, moved));
    // It tips back a little when it is moved, and wobbles when that stops.
    one.tips += (one.speed - speeds) * 0.011 - (one.tilt * 210 + one.tips * 13) * seconds;
    one.tilt = Math.max(-0.14, Math.min(0.14, one.tilt + one.tips * seconds));
    one.speed = speeds;
    const breeze = gust.left > 0 ? 0.16 * gust.wind * Math.sin(pose.clock * 5) : 0;
    one.flames.step(seconds, Math.max(-0.8, Math.min(0.8, breeze - speeds * 0.0065)));
    if (one.held || one.relights <= 0 || one.flames.burning > 0) return;
    one.relights -= seconds;
    if (one.relights <= 0) relight(one);
  }

  /** Not again! */
  function relight(one: Cake): void {
    one.flames.light(0.5);
    one.relights = 0;
    if (!here || !cakeOn(here) || !mayInterrupt()) return;
    facing = one.x < x ? -1 : 1;
    whim = STARTLED;
    whimLeft = 0.9;
    begin('look', 1.1);
  }

  /** What he wishes for, in a cloud above his head: an update, of course. */
  function drawWish(ctx: CanvasRenderingContext2D): void {
    if (doing !== 'wish') return;
    const gone = during(since, lasts - 0.25, lasts);
    const grown = (from: number) => {
      const part = during(since, from, from + 0.3);
      // It gets a bit too big first.
      return (part + 0.35 * Math.sin(part * Math.PI)) * (1 - gone);
    };
    ctx.save();
    ctx.translate(x - facing * 5 * size, y - 84 * size);
    ctx.scale(size, size);
    const cloud = (far: number, part: number) => {
      for (const [at, up, wide] of [
        [-11, -1, 8.5],
        [-3.5, -7, 9.5],
        [7, -5, 8.8],
        [12, 1.5, 7],
        [3, 5, 8.6],
        [-6.5, 5, 8],
      ] as const) {
        circle(ctx, at, up, (wide + far) * part);
      }
    };
    for (const [color, far] of [
      ['#aebccd', 1.1],
      ['#ffffff', 0],
    ] as const) {
      ctx.fillStyle = color;
      circle(ctx, -facing * 8, -9, Math.max(0, 1.7 + far) * grown(0.25));
      circle(ctx, -facing * 13, -16, Math.max(0, 3 + far) * grown(0.4));
      ctx.save();
      ctx.translate(-facing * 21, -34);
      ctx.scale(grown(0.55), grown(0.55));
      cloud(far, 1);
      ctx.restore();
    }
    ctx.translate(-facing * 20.5, -35 - 1.2 * Math.sin(since * 5));
    ctx.scale(grown(0.7), grown(0.7));
    ctx.fillStyle = '#3b7df0';
    ctx.beginPath();
    ctx.roundRect(-7.5, -7.5, 15, 15, 4);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.3;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -4);
    ctx.moveTo(-3.6, -0.6);
    ctx.lineTo(0, -4.2);
    ctx.lineTo(3.6, -0.6);
    ctx.stroke();
    ctx.restore();
  }

  /** What he blows at the candles. */
  function drawBreath(ctx: CanvasRenderingContext2D): void {
    if (doing !== 'blow' || !cake) return;
    const time = (since % BREATH_S) - BLOWS_AT;
    if (time < 0 || time > BLOWS_S + 0.15) return;
    const from = onHim([7, -58]);
    const to = { x: cake.x, y: cake.y - (baked!.high - 5) * cake.size };
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const [ahead, down] = [(to.x - from.x) / long, (to.y - from.y) / long];
    ctx.strokeStyle = SMOKE;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.2 * size;
    [0, 1, -1, 0.4, -0.6].forEach((side, index) => {
      const part = (time - index * 0.13) / 0.4;
      if (part <= 0 || part >= 1) return;
      const [start, end] = [part * long * 0.75, Math.min(long, part * long * 0.75 + 9 * size)];
      const spread = (far: number) => side * (1.2 * size + far * 0.16);
      ctx.globalAlpha = 0.9 * Math.sin(part * Math.PI);
      ctx.beginPath();
      ctx.moveTo(
        from.x + ahead * start - down * spread(start),
        from.y + down * start + ahead * spread(start),
      );
      ctx.lineTo(
        from.x + ahead * end - down * spread(end),
        from.y + down * end + ahead * spread(end),
      );
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- Eggs, at Easter

  /** Whether he still has one, and there is a place for it. */
  const mayHide = () =>
    !!world.garden?.next && world.garden.nests.some(({ free, floor }) => free && inView(floor));

  /** The ones that lie there. */
  const eggsOn = (floor: Floor) =>
    (world.garden?.nests ?? []).filter((nest) => !nest.free && isSame(nest.floor, floor));

  /** Whether he paints the next one before he hides it. When someone waits for that, he doesn't. */
  const paintsNext = () =>
    mayHide() && sinceHid > NEXT_EGG_S && dyed !== world.garden!.next && !world.garden!.waits;

  /** Take one to some grass, or go to where there is some. */
  function hideEgg(floor: Floor): void {
    const { next, nests } = world.garden!;
    slung = true;
    const spots = nests
      .filter((nest) => nest.free && isSame(nest.floor, floor))
      .flatMap((nest) =>
        [-1, 1].map((way) => ({ nest, way, from: nest.x - way * HIDES_FROM * size })),
      )
      .filter(({ from }) => within(from, floor) === from);
    const spot = oneOf(spots, ({ from }) => 1 / (1 + Math.abs(from - x) / (120 * size)));
    if (spot) {
      const { nest, way, from } = spot;
      job = { kind: 'hide', from, way, place: nest.place };
      egg = { ...{ x, y, angle: 0, age: 0, hidden: 0 }, look: next!, nest };
      return resume(floor);
    }
    const grows = (one: Floor) => nests.some((nest) => nest.free && isSame(nest.floor, one));
    if (cross(floor, grows)) wanted = 'hide';
    // He needs his launcher to get there.
    else if (stand) fetchStand(floor);
    else begin('look', 0.8);
  }

  /** He is next to the grass with it. */
  function startHiding(way: number): void {
    facing = way;
    if (pose.turn === facing && egg && egg.age > 0.7) begin('hide', HIDE_S);
  }

  /** There it lies. */
  function putEgg(floor: Floor): void {
    if (job?.kind !== 'hide' || !egg) {
      endJob();
      return decide(floor);
    }
    if (since > HIDDEN_AT && egg.hidden === 0) {
      egg.hidden = 0.001;
      sinceHid = 0;
      world.garden?.hide(egg.nest.place);
      floor.row.press(egg.nest.x, 2);
    }
    if (since < lasts) return;
    job = null;
    egg = null;
    begin('hush', HUSH_S);
  }

  const groundUnder = ({ floor, x: at }: Nest) => floor.row.heightAt(at);

  /** Where it is while he has it: from behind him into his arms, and down into the grass. */
  function moveEgg(seconds: number): void {
    sinceHid += seconds;
    if (!egg) return;
    if (egg.hidden > 0) egg.hidden += seconds;
    // Someone may have changed the page.
    const nest = world.garden?.nests.find(({ place }) => place === egg!.nest.place);
    if (nest?.free || (nest && egg.hidden > 0)) egg.nest = nest;
    else if (egg.hidden === 0) {
      endJob();
      return begin('look', 0.5);
    }
    if (handsFree()) egg.age += seconds;
    const out = smooth(Math.min(1, egg.age / 0.55));
    const held = {
      x: x + (pose.hips + mix(-5, HUGS.ahead, out)) * pose.turn * size,
      y: y + (dropOf(pose) - mix(40, HUGS.up, out)) * size,
    };
    const down = doing === 'hide' ? during(since, 0.12, HIDDEN_AT - 0.05) : 0;
    const { x: toX, deep, angle } = egg.nest;
    const ground = groundUnder(egg.nest);
    // It wobbles in his arms at every step.
    const wobble = 0.09 * Math.sin(pose.stride) * pose.walking;
    egg.x = mix(held.x, toX, down);
    egg.y = mix(held.y, ground + deep - EGG_MIDDLE * EGG_PX, down);
    egg.angle = mix(0.12 * pose.turn + wobble, angle, down);
  }

  /** His arms are around it, or he holds it by its sides to put it down. */
  function eggHands({ x: atX, y: atY, age }: Gift): [Point, Point] | [null, null] {
    if (age === 0 || (doing === 'hide' && since > HIDDEN_AT + 0.12)) return [null, null];
    const down = doing === 'hide' ? during(since, 0.1, HIDDEN_AT - 0.1) : 0;
    const at = (ahead: number, up: number) => ({ x: atX + pose.turn * ahead, y: atY - up });
    const wide = 6.4 * EGG_PX;
    return [
      at(mix(wide + 1, wide, down), mix(-2, 5, down)),
      at(mix(-1, -wide, down), mix(-8, 4, down)),
    ];
  }

  /** One hand is under it at first, and both are at its sides when he puts it down. */
  function gripsOnEgg(): [Grip, Grip] {
    const down = doing === 'hide' ? during(since, 0.1, HIDDEN_AT - 0.1) : 0;
    const under = Math.PI * (1 + 0.5 * down);
    return [
      { angle: -Math.PI / 2, side: -facing, thick: 2 },
      { angle: facing > 0 ? under : Math.PI - under, side: facing, thick: 2 },
    ];
  }

  /** How far down he is while he puts it there: 0 when he stands. */
  const stoops = () =>
    during(since, 0.05, HIDDEN_AT - 0.1) - during(since, HIDDEN_AT + 0.15, HIDE_S);

  /** His finger is on his lips. */
  const hushes = () => doing === 'hush' && since > 0.1 && since < lasts - 0.25;

  /** Whether he can stop with what he is doing right now, for something that is about to happen. */
  const isFree = () =>
    here !== null &&
    inView(here) &&
    hat.state === 'on' &&
    !egg &&
    !art &&
    !cake?.held &&
    (isPlay(doing) || ['walk', 'look', 'wave', 'point', 'lounge', 'hush'].includes(doing));

  /** He stands still, and turns to what is over there. Not for what is right at his feet. */
  function turnTo(at: Point, next: Doing, seconds: number): void {
    endJob();
    route = null;
    tour = null;
    hops = 0;
    glides = false;
    fetching = false;
    slung = true;
    if (Math.abs(at.x - x) > 14 * size) facing = at.x < x ? -1 : 1;
    begin(next, seconds);
  }

  /** Where he will have come to a stop. */
  const stopsAt = (floor: Floor) =>
    within(x + (speed * Math.abs(speed)) / (2 * SPEED_UP * size), floor);

  /** He holds out his basket until all of them are in it, and is pleased with them. */
  function holdBasket(floor: Floor): void {
    const count = world.garden?.basket.length ?? 0;
    if (count > basket.count) {
      basket.awaits = Math.max(0, basket.awaits - (count - basket.count));
      basket.fell = 0;
      if (basket.awaits === 0) lasts = since + ADMIRES_S;
    }
    basket.count = count;
    if (since > lasts) decide(floor);
  }

  /** It comes out from behind his back and goes back there, and gives way when something falls into it. */
  function stepBasket(seconds: number): void {
    const holds = doing === 'catch' && since > 0.08 && since < lasts - BASKET_S - 0.05;
    const step = (seconds / BASKET_S) * (holds ? 1 : -1);
    basket.out = Math.min(1, Math.max(0, basket.out + step));
    if (basket.fell < FALLS_S && basket.fell + seconds >= FALLS_S) basket.dips += 52;
    basket.fell += seconds;
    basket.dips -= (basket.dip * 330 + basket.dips * 15) * seconds;
    basket.dip += basket.dips * seconds;
  }

  /** The middle of its foot. He has it further ahead of him than what he carries. */
  function basketAt(): Point {
    const out = smooth(basket.out);
    return {
      x: x + pose.turn * mix(-11, HOLDS.ahead, out) * size,
      y: y - (mix(HOLDS.up - 8, HOLDS.up, out) - basket.dip) * size,
    };
  }

  function paintBasket(ctx: CanvasRenderingContext2D): void {
    const at = basketAt();
    const count = world.garden?.basket.length ?? 0;
    const { falls } = aboveHeap(count - 1);
    ctx.save();
    ctx.translate(at.x, at.y);
    const grown = size * mix(0.35, 1, smooth(Math.min(1, basket.out * 1.4)));
    ctx.scale(grown, grown);
    const above = falls * Math.max(0, 1 - (basket.fell / FALLS_S) ** 2);
    drawBasket(ctx, world.garden?.basket ?? [], above);
    ctx.restore();
  }

  /** What he sees of an egg on its way to him: how far to the side, and up. */
  function towardsEgg(): { look: number; gaze: number } {
    const part = during(since, basket.since + 0.45, basket.lands);
    const to = basketAt();
    const over = 130 * part * (1 - part);
    const at = {
      x: mix(basket.from.x, to.x, part),
      y: mix(basket.from.y - 30, to.y - 14 * size, part) - over,
    };
    return towardsSpot(at);
  }

  /** From his eyes to something. */
  function towardsSpot(at: Point): { look: number; gaze: number } {
    const [dx, dy] = [at.x - x, y - 64 * size - at.y];
    const far = Math.max(12 * size, Math.hypot(dx, dy));
    return { look: dx / far, gaze: dy / far };
  }

  /** He can't take his eyes off it, until it sits on his head. */
  function lookAtChick(floor: Floor): void {
    if (marvel && since < lasts) {
      if (Math.abs(marvel.x - x) > 14 * size) facing = marvel.x < x ? -1 : 1;
      return;
    }
    marvel = null;
    if (since > lasts) decide(floor);
  }

  /** Is it...? On his head! */
  function gasp(): void {
    // His ears feel it.
    tip.bobs -= 7;
    if (!world.garden?.chicks || !(doing === 'marvel' || isFree())) return;
    endJob();
    route = null;
    if (!world.errand?.prompt) wanted = 'dance';
    begin('marvel', GASPS_S);
  }

  // ---------------------------------------------------------------- Pumpkins, on Halloween

  /** Whether there is a dark one for him. */
  const mayKindle = () => !!world.patch?.pumpkins.some(({ lit, floor }) => !lit && inView(floor));

  /** Go to one that is dark, or to where there is one. */
  function lightPumpkin(floor: Floor): void {
    slung = true;
    const dark = world.patch!.pumpkins.filter((one) => !one.lit);
    const spots = dark
      .filter((one) => isSame(one.floor, floor))
      .flatMap((one) =>
        [-1, 1].map((way) => ({ one, way, from: one.x - way * (12 * one.size + 14 * size) })),
      )
      .filter(({ from }) => within(from, floor) === from);
    const spot = oneOf(spots, ({ from }) => 1 / (1 + Math.abs(from - x) / (120 * size)));
    if (spot) {
      const { one, way, from } = spot;
      job = { kind: 'kindle', from, way, id: one.id, done: false };
      return resume(floor);
    }
    if (cross(floor, (to) => dark.some((one) => isSame(one.floor, to)))) wanted = 'kindle';
    else begin('look', 0.8);
  }

  const jobsPumpkin = () => {
    const { id } = job?.kind === 'kindle' ? job : { id: null };
    return world.patch?.pumpkins.find((one) => one.id === id) ?? null;
  };

  /** He is next to it with his match. */
  function startKindling(way: number): void {
    facing = way;
    if (pose.turn === facing && handsFree()) begin('kindle', KINDLE_S);
  }

  /** It goes on, and what lives in it comes out. */
  function kindle(): void {
    const one = jobsPumpkin();
    if (job?.kind !== 'kindle' || !one || (one.lit && !job.done)) {
      // Someone was faster than he is. That's fine with him.
      endJob();
      whim = GLAD;
      whimLeft = 0.9;
      return begin('look', 1);
    }
    if (since >= LIT_AT && !job.done) {
      job.done = true;
      sinceLit = 0;
      world.patch!.light(job.id);
      if (hat.state === 'on') hatMoves = { ...hatMoves, vy: -90, lean: -0.2 * facing };
    }
    if (since < lasts) return;
    job = null;
    whim = GLAD;
    whimLeft = 1.2;
    begin('look', 1.3);
  }

  /** The match goes in through its face, on his side of it. */
  function kindling(): [Point | null, Point | null] {
    const one = jobsPumpkin();
    if (!one) return [null, null];
    const ahead = ((one.x - x) * facing - 4.5 * one.size) / size;
    const up = (one.floor.row.heightAt(one.x) - y - 7.5 * one.size) / size;
    const drop = dropOf(pose);
    const down = holdsMatch(since);
    const onPage = (spot: Point | null, falls: number) =>
      spot && { x: x + facing * spot.x * size, y: y + (spot.y + drop * falls) * size };
    const [far, near] = kindlingHands(since, ahead, up);
    return [onPage(far, 1 - down), onPage(near, 1)];
  }

  // ---------------------------------------------------------------- The turkey, on Thanksgiving

  const onSameFloor = (bird: Bird, floor: Floor) =>
    bird.floor !== null && isSame(bird.floor, floor);
  const roomAhead = (floor: Floor, way: number) =>
    (way > 0 ? floor.right - x : x - floor.left) / size;
  /** As fast as that, but not off the end. He turns around first. */
  function runs(way: number, times: number, floor: Floor): number {
    facing = way;
    const turned = Math.max(0, pose.turn * way);
    const stops = Math.sqrt(2 * SLOW_DOWN * size * Math.max(0, roomAhead(floor, way) * size));
    return way * Math.min(times * PACE * size * turned, stops);
  }

  function mayHunt(idea: string, floor: Floor): boolean {
    const { turkey: bird } = world;
    if (!feast || !bird?.floor || idea === 'flee' || !inView(bird.floor)) return false;
    // Once he has missed it, he knows that it takes something else.
    const knows = bird.tame || hunt.misses > 0;
    if (idea === 'chase') {
      return hunt.sinceChase > NEXT_CHASE_S && lastIdea !== 'corn' && (hunt.fed || !knows);
    }
    if (idea === 'corn') {
      return knows && bird.corn === 0 && hunt.sinceFed > FEEDS_AGAIN_S && cornSpot(floor) !== null;
    }
    const near = onSameFloor(bird, floor) && Math.abs(bird.x - x) < 90 * size;
    return bird.tame && near && lastIdea !== 'cuddle';
  }

  /** After it, wherever it is. */
  function startChase(floor: Floor): void {
    const { turkey: bird } = world;
    slung = hunt.begun = true;
    if (!bird?.floor) return begin('look', 0.5);
    if (hunt.left <= 0) Object.assign(hunt, { left: between(...CHASES_S), pounces: 0 });
    if (onSameFloor(bird, floor)) return begin('chase');
    const there = bird.floor;
    if (cross(floor, (one) => isSame(one, there), { hurry: true })) wanted = 'chase';
    else giveUpChase({ frown: 0.8, brows: -0.6, eyes: 0.8, smile: -0.7, wide: 0.7 });
  }

  function giveUpChase(look: Partial<Face>): void {
    Object.assign(hunt, { left: 0, sinceChase: 0 });
    whim = look;
    whimLeft = 1.2;
    begin('look', 1.3);
  }

  /** Gives how fast he runs. When he is close, he jumps at it. */
  function chase(seconds: number, floor: Floor): number {
    const { turkey: bird } = world;
    if (!bird?.floor || hat.state !== 'on') {
      hunt.left = 0;
      decide(floor);
      return 0;
    }
    if (hunt.left <= 0) {
      hunt.sinceChase = 0;
      begin('pant', PANT_S);
      return 0;
    }
    if (!onSameFloor(bird, floor)) {
      if (since > 0.2) startChase(floor);
      return speed * Math.exp(-4 * seconds);
    }
    const [off, flies] = [(bird.x - x) / size, bird.doing === 'flap'];
    const way = Math.abs(off) < 6 ? facing : Math.sign(off);
    const far = Math.abs(off);
    const [least, most] = POUNCES_AT;
    if (
      !flies &&
      far > least &&
      far < most &&
      pose.turn === way &&
      hunt.pounces < MOST_POUNCES &&
      hunt.sincePounce > POUNCE_AGAIN_S &&
      roomAhead(floor, way) > POUNCE_ROOM &&
      random() < 7 * seconds
    ) {
      hunt.pounces++;
      begin('pounce', POUNCE_S);
      return speed;
    }
    return far < 16 ? 0 : runs(way, CHASING, floor);
  }

  /** Got it! Or not. Gives how fast he slides along. */
  function pounce(seconds: number, floor: Floor): number {
    const { turkey: bird } = world;
    const isNow = (at: number) => since >= at && since - seconds < at;
    hunt.sincePounce = 0;
    if (isNow(MISSES_AT)) bird?.dodge();
    if (isNow(FLOPS_AT)) {
      floor.row.press(x + facing * 18 * size, 13);
      if (hat.state === 'on') hatMoves = { ...hatMoves, vy: -70, lean: 0.15 * facing };
      for (let i = 0; i < 9; i++) {
        const ahead = between(-34, 40) * facing;
        puffs.push({
          ...{ x: x + ahead * size, y: y - 2 * size, vx: ahead * between(0.6, 2.2) * size },
          ...{ vy: -between(4, 24) * size, size: between(1.4, 2.8) * size, age: 0.3 },
        });
      }
    }
    if (isNow(SPITS_AT)) {
      const from = onHim([MOUTH.x + 6, MOUTH.y]);
      const flown = { vx: facing * 95 * size, vy: -26 * size };
      puffs.push({ ...from, ...flown, size: 3.4 * size, age: 0, petal: MOUTHFUL });
    }
    if (since > lasts) {
      hunt.misses++;
      // It has had enough of that.
      if (bird?.floor && !bird.tame && random() < 0.72) {
        hunt.scared = between(...CHASED_S);
        hunt.left = 0;
        bird.attack(hunt.scared);
        begin('flee');
      } else if (hunt.left > 2 && bird?.floor) startChase(floor);
      else {
        Object.assign(hunt, { left: 0, sinceChase: 0 });
        begin('pant', PANT_S);
      }
      return 0;
    }
    const room = Math.max(0, roomAhead(floor, facing) - 48) * size;
    const fast = pounceAt(since).speed * size;
    // That is how fast he goes, whatever he did before.
    speed = facing * Math.min(fast, Math.sqrt(2 * SLOW_DOWN * size * room));
    return speed;
  }

  /** Now it is after him. */
  function flee(floor: Floor): number {
    const { turkey: bird } = world;
    if (hunt.scared <= 0 || !bird?.floor || hat.state !== 'on') {
      Object.assign(hunt, { scared: 0, sinceChase: 0 });
      begin('pant', PANT_S);
      return 0;
    }
    const near = onSameFloor(bird, floor);
    const way = Math.sign(x - bird.x) || facing;
    if (bird.bites && near && Math.abs(bird.x - x) < 44 * size) {
      wanted = 'flee';
      startle(floor);
      return 0;
    }
    if (!near || since < 0.45) {
      // Is it coming over here?
      facing = -way;
      return 0;
    }
    if (roomAhead(floor, way) < 30) {
      const to = bird.x - way * between(80, 125) * size;
      const over = within(to, floor) === to && Math.abs(bird.x - x) < 95 * size;
      if (over && random() < 0.6) {
        route = { kind: 'jump', to: floor, key: keyAt(floor, to), x: to };
        jumpTo({ x: to, y: floor.y }, 46);
        wanted = 'flee';
      } else if (cross(floor, () => true, { hurry: true })) wanted = 'flee';
    }
    return runs(way, FLEEING, floor);
  }

  /** Where he can throw some corn from, and to which side of him. */
  function cornSpot(floor: Floor): { from: number; way: number } | null {
    const room = (CORN_AT + 26) * floor.size;
    if (floor.right - floor.left < room) return null;
    const way = roomAhead(floor, facing) * size > room ? facing : -facing;
    const from = way > 0 ? Math.min(x, floor.right - room) : Math.max(x, floor.left + room);
    return { from, way };
  }

  function scatterCorn(floor: Floor): void {
    slung = true;
    job = { kind: 'corn', ...cornSpot(floor)! };
    resume(floor);
  }

  function feed(seconds: number, floor: Floor): void {
    const { turkey: bird } = world;
    const isNow = (at: number) => since >= at && since - seconds < at;
    HANDFULS_AT.forEach((at, i) => {
      if (isNow(at)) bird?.feed(onHim([22, -57]), x + facing * HANDFULS_TO[i]! * size, floor);
    });
    if (isNow(BAG_FLIES_AT)) {
      bird?.catchBag(onHim([25, -52]), x + facing * CORN_AT * size, floor);
      Object.assign(hunt, { sinceFed: 0, fed: true });
    }
    if (since > lasts) begin('sneak', WAITS_FOR_IT_S);
  }

  /** He waits for it, and then he tiptoes up to it, as long as it doesn't look. */
  function sneak(floor: Floor): number {
    const { turkey: bird } = world;
    const comes = bird?.floor && onSameFloor(bird, floor) && bird.doing !== 'flap';
    const far = bird ? Math.abs(bird.x - x) / size : Infinity;
    if (!bird || since > lasts || (bird.corn === 0 && far > 60)) {
      job = null;
      if (comes) return startWatching();
      giveUpChase({ quirk: 0.6, brows: 0.5, smile: -0.2, look: 0 });
      return 0;
    }
    if (!comes || far > 1.4 * CORN_AT) return 0;
    facing = bird.x < x ? -1 : 1;
    if (bird.tame) return bird.corn === 0 ? startWatching() : 0;
    // Now or never.
    if (far <= HOLDS_AT + 2 && pose.turn === facing) {
      begin('hug', HUG_S);
      return 0;
    }
    lasts = Math.max(lasts, since + 2);
    return facing * SNEAKING * size * (bird.corn === 0 ? 3 : 1);
  }

  /** It likes that. */
  function startWatching(): number {
    whim = { eyes: 0.6, brows: 0.6, open: 0.2, wide: 1.1, smile: 1.25, gaze: -0.5 };
    whimLeft = 1.6;
    begin('look', 1.6);
    return 0;
  }

  function cuddle(floor: Floor): void {
    const bird = world.turkey!;
    const way = bird.x < x ? -1 : 1;
    slung = true;
    job = { kind: 'cuddle', way, from: within(bird.x - way * HOLDS_AT * size, floor) };
    resume(floor);
  }

  /** It is right in front of him, if it is still there. */
  function pickUpBird(floor: Floor): void {
    const { turkey: bird } = world;
    const far = bird && onSameFloor(bird, floor) ? Math.abs(bird.x - x) / size : Infinity;
    if (!bird || far > HOLDS_AT + 14 || bird.doing === 'flap') {
      job = null;
      return begin('look', 0.6);
    }
    facing = bird.x < x ? -1 : 1;
    if (pose.turn === facing) begin('hug', HUG_S);
  }

  /** In his arms it calms down. The first time, it gets a ribbon from him. */
  function hug(seconds: number): void {
    const { turkey: bird } = world;
    job = null;
    if (!bird) return begin('look', 0.5);
    const { x: ahead, y: up } = heldAt(since, lasts);
    const at = {
      x: x + pose.turn * ahead * size,
      y: y + (up + dropOf(pose) * (up < -8 ? 1 : 0)) * size,
    };
    bird.hold({ ...at, size, facing });
    if (since >= PARDONS_AT && since - seconds < PARDONS_AT && !bird.tame) {
      hunt.pardoned = true;
      bird.pardon();
    }
    if (since < lasts) return;
    bird.hold(null);
    lastIdea = 'cuddle';
    hunt.sinceChase = 0;
    if (!hunt.pardoned) return void startWatching();
    hunt.pardoned = false;
    bird.cheer();
    rejoice();
  }

  /** What it knows about him, and what it does to his hat. */
  function mindTurkey(seconds: number): void {
    const { turkey: bird } = world;
    if (!bird) return;
    const on = doing === 'chase' || doing === 'pounce' || wanted === 'chase';
    if (on !== hunt.on) bird.chase(on);
    hunt.on = on;
    // Getting to where it is takes a while, too.
    if (on) hunt.left -= seconds * (doing === 'chase' ? 1 : 0.25);
    if (doing === 'flee' || wanted === 'flee') hunt.scared -= seconds;
    for (const name of ['sinceChase', 'sincePounce', 'sinceFed'] as const) hunt[name] += seconds;
    if (bird.doing === 'held' && doing !== 'hug') bird.hold(null);
    // It knows that one!
    if (doing === 'gobble' && since >= GOBBLED_AT && since - seconds < GOBBLED_AT) bird.cheer();
    // Right over his head!
    const beside = Math.sign(bird.x - x);
    const over = bird.doing === 'flap' && beside !== hunt.beside && hunt.beside !== 0;
    const up = (y - bird.y) / size;
    hunt.beside = beside;
    if (!over || !here || hat.state !== 'on' || up < TALL - 8 || up > TALL + 42) return;
    if (['chase', 'flee', 'walk', 'look'].includes(doing) && random() < 0.4) loseHat(here);
  }

  // ---------------------------------------------------------------- Something to tell

  /** Go to what it is about. Or say it from here, when that is out of view. */
  function tell(errand: Errand, floor: Floor): void {
    const { at, spot } = errand;
    dropArt();
    slung = true;
    if (spot && spot.floor !== floor) {
      if (cross(floor, (one) => one === spot.floor, { hurry: errand.prompt })) return;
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

  /** He says what it is, and points at it with one finger. Or he dances. */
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
    // He has said that he is hiding them, so that is what he does next.
    if (mayHide() && sinceHid > NEXT_EGG_S) wanted ??= 'hide';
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

  // ---------------------------------------------------------------- At night

  /** Whether he has a hand for his lantern right now. */
  const holdsLamp = () =>
    world.night === true &&
    !hasBow &&
    WITH_LAMP.includes(doing) &&
    !(flips || dives || startled || thrown || pit || leafy) &&
    rake.out === 0 &&
    basket.out === 0 &&
    along === 0 &&
    handsFree() &&
    busyHands()[1] === null;

  /** Ahead of him or behind him, where there is room for it. */
  function besideHim({ left, right }: Floor): number | null {
    const isFree = (at: number) =>
      Math.min(at - left, right - at) > 10 * size && !(stand && Math.abs(stand.x - at) < 22 * size);
    // Not under his hand while he points at something, nor behind his bucket.
    const side = doing === 'point' ? -facing : doing === 'treat' ? 1 : facing;
    const both = [side, -side].map((way) => x + way * LAMP_BESIDE * size);
    return both.find(isFree) ?? null;
  }

  /** He takes it along, and puts it down where he needs his hands. */
  function stepLamp(seconds: number): void {
    const night = world.night === true && !hasBow;
    const stops = doing !== 'swing' && (isPlay(doing) || LAMP_WAITS.includes(doing));
    const stays = night && here !== null && stops;
    const moved = x - lamp.before;
    lamp.before = x;
    if (lamp.down === 0 && stays && handsFree()) {
      const at = besideHim(here!);
      if (at !== null) {
        // Without it in his hand it is just there.
        lamp.down = lamp.out < 0.5 ? 1 : 0.01;
        if (lamp.down === 1) hangs.lies = 1;
        lamp.x = at;
        lampPlace = placeOf(here!);
      }
    }
    let shows = night;
    if (lamp.down === 0) shows = holdsLamp();
    else {
      const isHome = here !== null && placeOf(here) === lampPlace;
      if (isHome) lamp.y = here!.row.heightAt(lamp.x);
      const near = Math.abs(lamp.x - x) < (LAMP_BESIDE + 6) * size;
      if (stays && isHome && near) lamp.down = Math.min(1, lamp.down + 2.3 * seconds);
      else if (!stays && holdsLamp() && (lamp.down < 1 || (isHome && near))) {
        // Once he has it in his hand it comes along, into the air too.
        lamp.down = Math.max(0, lamp.down - 2.8 * seconds);
        if (!isHome) Object.assign(lamp, { x: lamp.x + moved, y });
      } else {
        // It waits until he has a hand for it, unless he had to go.
        const waits = WITH_LAMP.includes(doing) && lamp.down === 1;
        shows &&= waits && near && (isHome || here === null);
      }
    }
    lamp.out = Math.min(1, Math.max(0, lamp.out + (shows ? 4 : -5.5) * seconds));
    if (lamp.out === 0) lamp.down = 0;
    lamp.floor = Math.min(1, Math.max(0, lamp.floor + (here ? 7 : -7) * seconds));
    swingLamp(seconds);
  }

  /** It swings along with his steps, and back and forth while he stands there. */
  function swingLamp(seconds: number): void {
    const plays = doing === 'look' && lamp.down === 0 && Math.sin(pose.clock * 0.7) > -0.5;
    hangs.plays += (Number(plays) - hangs.plays) * Math.min(1, 3.2 * seconds);
    const steps = 4.2 * Math.sin(pose.stride) * Math.min(1, pose.walking);
    hangs.far = (steps + 6 * hangs.plays * Math.sin(pose.clock * SWINGS)) * (1 - lamp.down);
    // The harder his hand pulls it to one side, the more it stays behind.
    if (doing === 'swing') hangs.hand = swinging(since).hand;
    hangs.shows = Math.min(1, Math.max(0, hangs.shows + (doing === 'swing' ? 4 : -4) * seconds));
    const at = x / size + lampAt().x;
    const pace = seconds > 0 ? (at - hangs.at) / seconds : 0;
    const pull = Math.max(-300, Math.min(300, (pace - hangs.pace) * 14));
    hangs.at = at;
    hangs.pace += (pace - hangs.pace) * Math.min(1, 14 * seconds);
    const [stands, free] = [lamp.down > 0.9, 1 - lamp.down];
    const [heavy, stops] = stands ? [160, 16] : [SWINGS ** 2 * 1.1, 1.9];
    hangs.speed += ((free * pull) / 23 - heavy * hangs.swing - stops * hangs.speed) * seconds;
    hangs.swing = Math.max(-0.95, Math.min(0.95, hangs.swing + hangs.speed * seconds));
    const follows = stands ? 0 : 0.5 * hangs.swing;
    hangs.turns += ((follows - hangs.tilt) * 90 - hangs.turns * 5.5) * seconds;
    hangs.tilt += hangs.turns * seconds;
    // Its handle falls over when he lets go of it, away from him.
    const falls = lamp.down === 1 ? 5.5 : -9;
    hangs.lies = Math.min(1, Math.max(0, hangs.lies + falls * seconds));
  }

  /** Where its handle is, from his feet and in his units, and how it hangs there. */
  function lampNow(): Lamp {
    const { swing, tilt, lies } = hangs;
    // It bounces a bit.
    const fallen = lies ** 2 * (1 - 0.13 * Math.sin(Math.min(1, lies) * Math.PI * 3) * lies);
    const side = lamp.x < x ? -1 : 1;
    return { ...lampAt(), swing, tilt, lies: side * fallen };
  }

  /** His fingers go around it from above. */
  const gripOnLamp = (): Grip => ({
    angle: hangs.swing + (pose.turn < 0 ? Math.PI : 0),
    side: pose.turn < 0 ? -1 : 1,
    firm: lamp.out,
  });

  function lampAt(): Point {
    const hand = onHim([LAMP_IN_HAND[0] + hangs.far, LAMP_IN_HAND[1]]);
    const bobs = 0.9 * Math.sin(2 * pose.stride) * Math.min(1, pose.walking);
    const lifts = 0.055 * hangs.far ** 2;
    const held = { x: (hand.x - x) / size, y: (hand.y - y) / size + bobs - lifts };
    if (hangs.shows > 0) {
      const part = smooth(hangs.shows);
      held.x = mix(held.x, hangs.hand.x, part);
      held.y = mix(held.y, hangs.hand.y, part);
    }
    if (lamp.down === 0) return held;
    const part = smooth(lamp.down);
    return {
      x: mix(held.x, (lamp.x - x) / size, part),
      y: mix(held.y, (lamp.y - y) / size - LAMP_HIGH, part),
    };
  }

  const hasLeaves = () => world.floors.some(({ bed }) => bed);

  /** How many of them he can reach from where he stands. */
  function leavesAround({ bed }: Floor): number {
    if (!bed) return 0;
    const [at, reach] = [x - bed.x, 25 * size];
    return bed.leaves.count(at - reach, at + reach);
  }

  /** Whether there is something to rake up, and room for that. */
  function mayRake({ bed }: Floor): boolean {
    if (!bed || bed.width < 230 * size) return false;
    const { lying, pile } = bed.leaves;
    return lying.length > ENOUGH_LEAVES && (pile?.leaves.length ?? 0) < BIG_PILE;
  }

  /** From where he can run and jump into a pile there. */
  function runUpTo(spot: number, floor: Floor): { way: number; from: number } | null {
    const near = x < spot ? 1 : -1;
    for (const part of [1, 0]) {
      for (const way of [near, -near]) {
        const from = spot - way * mix(...RUN_UP, part) * size;
        if (within(from, floor) === from) return { way, from };
      }
    }
    return null;
  }

  function mayDive(floor: Floor): boolean {
    const { bed } = floor;
    const { pile } = bed?.leaves ?? {};
    if (!bed || !pile || pile.leaves.length < SOFT_PILE) return false;
    return runUpTo(bed.x + pile.x, floor) !== null;
  }

  /** Where he starts to rake to one side of that spot, if it is worth it. */
  function sideOf(spot: number, way: number, floor: Floor) {
    const bed = floor.bed!;
    const end = way < 0 ? bed.x + 12 : bed.x + bed.width - 12;
    const wide = Math.min(RAKES_WIDE * size, (end - spot) * way);
    const all = bed.leaves.lying.map((leaf) => (bed.x + leaf.x - spot) * way);
    const near = all.filter((far) => far > 0 && far < wide);
    const from = spot + way * (Math.min(wide, Math.max(...near) + 7) - RAKES_FROM * size);
    const fits = near.length >= ENOUGH_TO_SIDE && within(from, floor) === from;
    return fits ? { way, from, count: near.length } : null;
  }

  /** Find the best place for a pile, or go on with the one that is there. */
  function startRaking(floor: Floor): void {
    const bed = floor.bed!;
    const { pile } = bed.leaves;
    const edge = 38 * size;
    const room = bed.open.filter(({ left, right }) => right - left > 2 * edge);
    const spots = pile
      ? [bed.x + pile.x]
      : Array.from({ length: room.length > 0 ? 10 : 0 }, () => {
          const { left, right } = oneOf(room, (one) => one.right - one.left)!;
          return between(left + edge, right - edge);
        });
    const plans = spots.flatMap((spot) => {
      const sides = [-1, 1].flatMap((way) => sideOf(spot, way, floor) ?? []);
      const count = sides.reduce((sum, side) => sum + side.count, 0);
      if (count < (pile ? 6 : 10) || !runUpTo(spot, floor)) return [];
      return [{ spot, sides, count }];
    });
    const best = plans.sort((one, other) => other.count - one.count)[0];
    if (!best) return begin('look', 0.5);
    const { spot } = best;
    const sides = best.sides.sort((a, b) => Math.abs(a.from - x) - Math.abs(b.from - x));
    // Its place is next to what he rakes.
    const parks = [-1, 1]
      .map((way) => {
        const side = sides.find((one) => one.way === way);
        const end = side ? side.from + way * RAKES_FROM * size : spot + way * edge;
        return { at: end - way * 4 * size, beside: end + way * (BESIDE - 4) * size };
      })
      .filter(({ beside }) => within(beside, floor) === beside)
      .map(({ at }) => at)
      .sort((a, b) => Math.abs(a - x) - Math.abs(b - x));
    slung = true;
    const park = (!stand && !board && parks[0]) || null;
    job = { kind: 'rake', ...sides[0]!, spot, sides, park };
    resume(floor);
  }

  /** He is where he can put his launcher down, or where he starts to rake. */
  function takeUpRake(at: Extract<Job, { kind: 'rake' }>, floor: Floor): void {
    if (at.park !== null) {
      facing = x < at.spot ? -1 : 1;
      if (pose.turn !== facing) return;
      at.park = null;
      if (!mayPark(floor)) return resume(floor);
      slung = false;
      return begin('putdown', PUT_DOWN_S);
    }
    facing = at.way;
    if (pose.turn !== facing) return;
    if (at.sides.length === 0) return begin('admire', 1.5);
    if (!handsFree() || rake.out < 0.95) return;
    Object.assign(rake, { time: 0, strokes: 0, done: false });
    begin('rake');
  }

  /** Out over the leaves, down, and back with all of them. Gives how fast he goes backwards. */
  function rakeOn(seconds: number, floor: Floor): number {
    const { bed } = floor;
    if (job?.kind !== 'rake' || !bed) {
      giveUp();
      return 0;
    }
    const { leaves } = bed;
    const spot = job.spot - bed.x;
    leaves.tend();
    rake.time += seconds;
    const { tips, pulls, back } = strokeAt(rake.time);
    if (pulls && !rake.done) {
      leaves.rake(x + job.way * tips * size - bed.x, -job.way);
      if (leaves.reaches(spot)) {
        leaves.heapUp(spot);
        rake.done = true;
      }
    }
    // Once all of it is there he is done, wherever he is.
    if (!rake.done && rake.time < STROKE_S) return -job.way * back * size;
    if (!rake.done) rake.time = 0;
    rake.strokes++;
    // Or he has gone past it without a single leaf.
    const past = (job.spot - x) * job.way > -14 * size;
    if (!rake.done && !past && rake.strokes < 9) return 0;
    if (leaves.bunch) leaves.heapUp(spot);
    job.sides.shift();
    // Then he steps aside, to have a look at it.
    const { spot: middle } = job;
    const far = Math.max(leaves.pile?.wide ?? 0, 42 * size) + 24 * size;
    const ends = [Math.sign(x - job.spot) || 1, Math.sign(job.spot - x) || -1]
      .map((way) => ({ way: -way, from: middle + way * far }))
      .filter(({ from }) => within(from, floor) === from);
    Object.assign(job, job.sides[0] ?? ends[0]);
    resume(floor);
    return 0;
  }

  /** Look at that! And now... */
  function admire(floor: Floor): void {
    if (since < lasts) return;
    job = null;
    const way = -facing;
    const end = x + way * (THROWN_TO + 75) * size;
    if (random() < 0.4 && within(end, floor) === end) {
      facing = way;
      return begin('clonk', 9);
    }
    enjoyPile(floor);
  }

  function enjoyPile(floor: Floor): void {
    if (mayDive(floor)) startDive(floor);
    else decide(floor);
  }

  /** How long ago he has stepped on the rake, or less than 0 if he hasn't. */
  const sinceStep = () => (thrown && since >= thrown.from ? since - thrown.from : -1);

  /** He doesn't need it any more, so down with it. Where was it again? Gives how fast he goes. */
  function clonk(seconds: number, floor: Floor): number {
    if (!thrown) {
      since = 0;
      if (pose.turn !== facing || rake.works > 0) return 0;
      thrown = { x: x + facing * THROWN_TO * size, way: facing, from: Infinity };
    }
    const { way } = thrown;
    if (isTimeFor([LIES_AT], since, seconds)) floor.row.press(thrown.x + way * 30 * size, 5);
    if (since < GOES_ON_AT) return 0;
    if (thrown.from === Infinity) {
      if ((thrown.x - x) * way > STEPS_ON * size) return way * PACE * 0.85 * size;
      thrown.from = since;
    }
    const time = since - thrown.from;
    if (isTimeFor([HITS_AT], time, seconds)) {
      tip.bobs += 9;
      floor.row.press(x, 9);
    }
    if (time > CLONK_S) {
      thrown = null;
      enjoyPile(floor);
      return 0;
    }
    // It knocks him back.
    const back = 24 * during(time, HITS_AT, 0.3) * (1 - during(time, 0.42, 0.62));
    return back > 1 ? -way * back * size : 0;
  }

  function startDive(floor: Floor): void {
    const bed = floor.bed!;
    const spot = bed.x + bed.leaves.pile!.x;
    const start = runUpTo(spot, floor);
    if (!start) return begin('look', 0.5);
    slung = true;
    job = { kind: 'dive', spot, ...start };
    resume(floor);
  }

  /** The faster, the better. Gives how fast that is. */
  function dash(floor: Floor): number {
    const { pile } = floor.bed?.leaves ?? {};
    if (job?.kind !== 'dive' || !pile) {
      giveUp();
      return 0;
    }
    floor.bed!.leaves.tend();
    const { spot, way } = job;
    if ((spot - x) * way < DIVES_FROM * size) {
      route = { kind: 'jump', to: floor, key: keyAt(floor, spot), x: spot };
      hops = 0;
      dives = true;
      jumpTo({ x: spot, y: floor.y }, DIVES_ABOVE);
      since = CROUCH_S - 0.05;
      return 0;
    }
    return way * PACE * DASHES * size;
  }

  /** Whether he has got to the leaves on his way down. They fly all over the place then. */
  function sinksIn(floor: Floor): boolean {
    const { bed } = floor;
    const { pile } = bed?.leaves ?? {};
    if (!bed || !pile || y < floor.y - pile.high * 0.8) return false;
    dives = false;
    pit = { y: floor.y };
    // From here on he goes down in there.
    pose.buried = (y - floor.y) / size;
    y = floor.y;
    leafy = true;
    route = null;
    job = null;
    standOn(floor);
    speed = 0;
    drop = 0;
    goal = x;
    bed.leaves.dug = true;
    bed.leaves.splash(x - bed.x, 0.34, 1.05);
    for (let i = 0; i < 6; i++) {
      bed.leaves.shed(x - bed.x, -pile.high, between(-150, 150), -between(150, 300));
    }
    floor.row.press(x, 14);
    begin('buried', IN_PILE_S);
    return true;
  }

  /** Nobody can see him in there, until his head comes out. */
  function wallow(seconds: number, floor: Floor): void {
    const { bed } = floor;
    const { pile } = bed?.leaves ?? {};
    pit = { y: floor.y };
    if (!bed || !pile) return hopOut(floor);
    const { leaves } = bed;
    const at = x - bed.x;
    leaves.tend();
    if (isTimeFor(RUSTLES_AT, since, seconds)) {
      leaves.splash(at + between(-0.4, 0.4) * pile.wide, 0.07, 0.55);
      floor.row.press(x, 4);
    }
    if (isTimeFor([PEEKS_AT], since, seconds)) {
      leaves.splash(at, 0.12, 0.7);
      onHat = makeLeaf(0.8, random);
    }
    if (isTimeFor(TOSSES_AT, since, seconds)) {
      leaves.splash(at, 0.12, 0.95);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const [vx, vy] = [side * between(-20, 95), -between(190, 350)];
          leaves.shed(at + side * 16 * size, (pose.buried - 62) * size, vx, vy);
        }
      }
    }
    if (since > lasts) hopOut(floor);
  }

  /** Out of there, to a side where there is some room. */
  function hopOut(floor: Floor): void {
    const { bed } = floor;
    const { pile } = bed?.leaves ?? {};
    const far = (pile?.wide ?? 0) + 24 * size;
    const free = [1, -1].filter((way) => within(x + way * far, floor) === x + way * far);
    const to = within(x + (oneOf(free) ?? 1) * far, floor);
    if (bed) bed.leaves.splash(x - bed.x, 0.16, 0.8);
    route = { kind: 'jump', to: floor, key: keyAt(floor, to), x: to };
    hops = 0;
    jumpTo({ x: to, y: floor.y }, 26);
    since = CROUCH_S - 0.06;
  }

  /** All of them come off. */
  function shakeOff(seconds: number, floor: Floor): void {
    const { bed } = floor;
    const shakes = Math.abs(shaken(since)) > 0.1;
    if (bed && shakes && random() < seconds * 17) {
      const side = random() < 0.5 ? -1 : 1;
      const [atX, atY] = [x - bed.x + side * 7 * size, -between(18, 72) * size];
      bed.leaves.shed(atX, atY, side * between(60, 190), -between(40, 150));
    }
    if (shakes && random() < seconds * 9) tip.bobs += between(-3, 3);
    if (onHat && since > 0.62) {
      const { angle } = hat;
      const [atX, atY] = [hat.x + Math.sin(angle) * 9 * size, hat.y - 9 * size];
      bed?.leaves.shed(atX - bed.x, atY - bed.y, facing * 70, -95);
      onHat = null;
    }
    if (since < lasts) return;
    leafy = false;
    whim = { look: 0, eyes: 0.55, open: 0.7, wide: 1.2, brows: 0.8, smile: 1.25 };
    whimLeft = 1.5;
    begin('look', 1.5);
  }

  /** An armful of them, and up into the air. */
  function tossLeaves(seconds: number, floor: Floor): void {
    if (since < 0.1 && !(handsFree() && Math.abs(pose.turn) < 0.35)) since = 0;
    const { bed } = floor;
    if (!bed) return begin('look', 0.4);
    const at = x - bed.x;
    if (isTimeFor([PICKS_UP_AT], since, seconds)) {
      if (bed.leaves.grab(at, 27 * size, 15) === 0) return begin('look', 0.4);
    }
    if (since > PICKS_UP_AT && since < LETS_GO_AT) {
      const middle = (pose.holdAX + pose.holdBX) / 2;
      const high = (pose.holdAY + pose.holdBY) / 2;
      bed.leaves.hold(at + middle * size, y - bed.y + high * size);
    }
    if (isTimeFor([LETS_GO_AT], since, seconds)) bed.leaves.toss(facing * 20, -355);
    if (since > lasts) decide(floor);
  }

  /** Whatever happens, he doesn't leave a mess: nothing stays in the air, or open. */
  function tidyUp(): void {
    if (thrown && doing !== 'clonk') {
      thrown = null;
      rake.out = 0;
    }
    for (const { bed } of world.floors) {
      if (!bed) continue;
      bed.leaves.dug = pit !== null;
      if (doing !== 'toss' && bed.leaves.held.length > 0) bed.leaves.toss(0, -40);
    }
  }

  /** He takes it out for that, and has it over his shoulder in between. */
  function stepRake(seconds: number): void {
    const parks = job?.kind === 'rake' && (job.park !== null || doing === 'putdown');
    const uses = (job?.kind === 'rake' && !parks && handsFree()) || doing === 'clonk';
    rake.out = Math.min(1, Math.max(0, rake.out + (uses ? 3.6 : -4.5) * seconds));
    const works = Number(doing === 'rake');
    rake.works = Math.min(1, Math.max(0, rake.works + (works ? 1 : -1) * 2.7 * seconds));
  }

  /** His hands come from above it when he rakes, and from below when it is over his shoulder. */
  function gripsOnRake(): [Grip | null, Grip | null] {
    const { angle, turn } = rakeNow();
    const grip = {
      angle: Math.atan2(-Math.cos(angle), Math.sin(angle) * turn),
      side: turn < 0 ? -1 : 1,
      firm: rake.out,
    };
    if (!thrown) return [grip, grip];
    const [far, near] = clonkedHands(since, sinceStep());
    return [far === 'rake' ? grip : null, near === 'rake' ? grip : null];
  }

  /** The same on his broom. */
  function gripsOnBroom(): [Grip, Grip] {
    const { lean, turn } = board!.at;
    const grip = { angle: lean - Math.PI / 2, side: turn < 0 ? -1 : 1, firm: pose.astride };
    return [grip, grip];
  }

  /** Where it is, from his feet and in his units. */
  function rakeNow(): RakeAt & { turn: number } {
    const { turn } = pose;
    const hand = onHim([CARRIED_RAKE.x, CARRIED_RAKE.y]);
    const sways = 0.05 * Math.sin(2 * pose.stride) * Math.min(1, pose.walking);
    const carried = {
      ...CARRIED_RAKE,
      ...{ x: (hand.x - x) / size, y: (hand.y - y) / size },
      angle: CARRIED_RAKE.angle + pose.lean + sways,
    };
    if (thrown) {
      const { way, x: tines } = thrown;
      const seen = { ...carried, x: carried.x * way };
      const at = thrownRake(seen, ((tines - x) * way) / size, since, sinceStep());
      return { ...at, x: at.x * way, turn: way };
    }
    if (rake.works === 0) return { ...carried, turn };
    const { rake: at, tips } = strokeAt(rake.time);
    const under = here ? (here.row.heightAt(x + facing * tips * size) - y) / size : 0;
    const working = { ...at, x: at.x * turn, y: at.y + under };
    return { ...betweenRakes(carried, working, smooth(rake.works), 9 * turn), turn };
  }

  // ---------------------------------------------------------------- In the snow

  /** Where a ball is on the page. */
  const spotOf = (yard: Yard, { x: ballX, y: ballY }: Point): Point => ({
    x: yard.x + ballX,
    y: yard.y + ballY,
  });

  /** Where a snowman has room for his arms. */
  const roomIn = (yard: Yard): Stretch[] =>
    yard.open
      .map(({ left, right }) => ({ left: left + ELBOWS * size, right: right - ELBOWS * size }))
      .filter(({ left, right }) => right > left);

  /** The place nearest to `from` where he gets a handful of snow, if there is one. */
  function snowNear(yard: Yard, floor: Floor, from: number, way: number): number | null {
    const rim = 10 * size;
    const box = { left: yard.x + rim, right: yard.x + yard.width - rim };
    for (let away = 0; away < yard.width + Math.abs(from - yard.x); away += 6) {
      for (const at of [from - away * way, from + away * way]) {
        const hand = at + way * GRABS_AT * size;
        if (within(at, floor) !== at || within(hand, box) !== hand) continue;
        if (yard.depthAt(hand) >= HANDFUL) return at;
      }
    }
    return null;
  }

  /** Whether there is enough snow for a ball on the way from one spot to another. */
  function isSnowy(yard: Yard, from: number, to: number): boolean {
    const depths = Array.from({ length: 9 }, (_, i) => yard.depthAt(mix(from, to, i / 8)));
    return depths[0]! >= HANDFUL && depths.reduce((sum, one) => sum + one, 0) / 9 > ENOUGH_SNOW;
  }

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
    // Someone may have swept it off there, and there is none next to the box that it lies on.
    const near = snowNear(yard, floor, from, way);
    const ahead = at ? [yard.x + at.x] : [];
    const past = (other: number) => (other - near!) * way < 60 * size;
    if (near === null || ahead.some(past) || (!at && !spotted.every(past))) {
      return begin('look', 0.5);
    }
    from = near;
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
      const room = roomIn(yard);
      if (room.length === 0) return begin('look', 0.5);
      const elbows = ELBOWS * size;
      const space = { left: yard.x + elbows, right: yard.x + yard.width - elbows };
      const far = Math.min(between(100, 190) * size, (space.right - space.left) * 0.6);
      const way = random() < 0.5 ? -1 : 1;
      const spots = Array.from({ length: 12 }, () => {
        const { left, right } = oneOf(room, (one) => one.right - one.left)!;
        return between(left, right);
      });
      const isClear = (other: number, at: number) =>
        (other - at) * (other - at + way * (far + elbows)) > 0 && Math.abs(other - at) > 45;
      const spot = spots.find((at) => {
        const start = at - way * (far + elbows);
        const free = taken.every((other) => isClear(other, at));
        const fits = within(start, space) === start && within(start, floor) === start;
        return fits && free && isSnowy(yard, at - way * (far + 12 * size), at);
      });
      if (spot === undefined) return begin('look', 0.5);
      job = { kind: 'build', way, spot, far, base: null, ball: null };
      const reach = [spot, spot - way * (far + elbows)].map((at) => Math.abs(at - x));
      const near = Math.max(...reach) < 250 * size;
      // His hands are full enough without it.
      if (
        near &&
        !stand &&
        random() < 0.7 &&
        mayPark(floor) &&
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
    egg = null;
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
    pace = PACE * (art?.asked ? 1.7 : 1.25);
    route = null;
    if (job?.kind === 'rake' || job?.kind === 'dive') {
      if (!floor.bed) return giveUp();
      pace = PACE * (job.kind === 'dive' ? 1.6 : 1.2);
      goal = within((job.kind === 'rake' && job.park) || job.from, floor);
      return begin('walk', 20);
    }
    if (job && 'from' in job && job.kind !== 'tell' && job.kind !== 'throw') {
      // He is careful with the cake, and nobody has to hear him with an egg.
      if (job.kind === 'serve') pace = PACE * 0.8;
      if (job.kind === 'hide') {
        pace = PACE * (0.68 + 0.8 * Math.min(1, Math.abs(job.from - x) / (700 * size)));
      }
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
    whim = STARTLED;
    whimLeft = 0.9;
    begin('look', 1.1);
  }

  const handsFree = () => (pose.bow ? pose.bow.stow > 0.97 : pose.sling > 0.9 || pose.apart > 0.99);

  /** He is where the work is. */
  function work(floor: Floor): void {
    const { yard } = floor;
    if (job?.kind === 'crown') return takeOutHat();
    if (job?.kind === 'dip' || job?.kind === 'paint') return startPainting(job.way);
    if (job?.kind === 'serve' || job?.kind === 'blow') return startWithCake(job);
    if (job?.kind === 'hide') return startHiding(job.way);
    if (job?.kind === 'kindle') return startKindling(job.way);
    if (job?.kind === 'rake') return takeUpRake(job, floor);
    if (job?.kind === 'cuddle') return pickUpBird(floor);
    if (job?.kind === 'corn') {
      facing = job.way;
      if (pose.turn === facing && handsFree()) begin('feed', FEED_S);
      return;
    }
    if (job?.kind === 'dive') {
      // Without his launcher, if there is some room for that behind him.
      const parks = !job.ready && mayPark(floor, -job.way);
      facing = parks ? -job.way : job.way;
      if (pose.turn !== facing) return;
      job.ready = true;
      if (!parks) return begin('ready', READY_S);
      slung = false;
      return begin('putdown', PUT_DOWN_S);
    }
    if (job?.kind === 'tell') {
      const { errand } = job;
      if (errand !== world.errand) return resume(floor);
      if (errand.glad) return startPlay('dance', jigOf(errand.seconds));
      facing = errand.at.x < x ? -1 : 1;
      // One hand is enough for that.
      if (pose.turn === facing && (hasBow || handsFree())) begin('point', errand.seconds);
      return;
    }
    if (!job || !yard) return decide(floor);
    if (job.kind === 'build') {
      facing = job.way;
      if (pose.turn !== facing || !handsFree()) return;
      const at = x + job.way * 14 * size;
      if (yard.depthAt(at) < 1) return giveUp();
      job.ball = yard.balls.start(at - yard.x);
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

  /** Where the hand is that throws: from the snow up to him, and around his shoulder. */
  function throwingArm(): { hand: Point; ball: Point } {
    const part = since / lasts;
    const { ahead, up, holds } = doing === 'scoop' ? scoopedAt(part) : swungAt(part);
    const at = (aside: number, above: number): Point => {
      const atX = x + facing * aside * size;
      // Down there, it is on the snow, and further up on him.
      const snow = here?.row.heightAt(atX) ?? y;
      const high = Math.min(1, Math.max(0, above / 30));
      return { x: atX, y: snow + (y - snow + dropOf(pose) * 0.5 * size) * high - above * size };
    };
    // It is on the tips of his fingers, further away from his shoulder.
    const out = (FINGERTIPS * holds) / Math.hypot(ahead, up - 50);
    return { hand: at(ahead, up), ball: at(ahead * (1 + out), up + (up - 50) * out) };
  }

  /** Pick up a handful of snow. */
  function scoop(floor: Floor): void {
    const { yard } = floor;
    if (job?.kind !== 'throw' || !yard || (job.ball && !job.ball.kept)) return giveUp();
    const { ball: at } = throwingArm();
    if (since > BEND_S) {
      if (!job.ball) {
        // It was still there when he came for it.
        if (yard.depthAt(at.x) < 1) return giveUp();
        floor.row.press(at.x, 4);
      }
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
      const held = throwingArm().ball;
      yard.balls.carry(ball, held.x - yard.x, held.y - yard.y);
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
    if (random() < 0.5) startPlay('dance', JIG_S);
    else begin('wave', 1.6);
  }

  // ---------------------------------------------------------------- How he looks

  /** What his face should look like, with whatever he is doing. */
  function face(): Face {
    const { clock } = pose;
    const talk = Math.max(0, Math.sin(clock * 13) * 0.6 + Math.sin(clock * 7.3) * 0.4);
    const calm: Face = {
      ...{
        look: 0.6 * facing,
        gaze: 0,
        eyes: world.night ? 0.86 : 1,
        wink: 0,
        brows: 0,
        frown: 0,
        quirk: 0,
      },
      ...{ open: 0, wide: 1, smile: 1, puff: 0, teeth: 0 },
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
        ...GAMES[doing].face(since, today()),
        ...(doing === 'sit' && whim),
      };
    if (doing === 'rake') {
      const { pulls } = strokeAt(rake.time);
      const effort = pulls ? { open: 0.2, wide: 0.7, frown: 0.25, eyes: 0.8 } : { eyes: 0.95 };
      return { ...calm, look: facing, gaze: -0.6, brows: 0.1, smile: 0.9, ...effort };
    }
    if (thrown) {
      const step = sinceStep();
      if (step < HITS_AT - 0.04 || since < GOES_ON_AT) {
        // Pleased with himself, and with his nose in the air.
        const whistles = since > LIES_AT ? { open: 0.3, wide: 0.35, smile: 0 } : {};
        return { ...calm, look: facing, gaze: 0.3, eyes: 0.8, brows: 0.7, ...whistles };
      }
      if (step < 0.6) {
        const hurts = { eyes: 0, brows: -0.4, frown: 1, open: 0.9, wide: 0.8, smile: -0.7 };
        return { ...calm, look: 0.5 * facing, gaze: 0.5, ...hurts };
      }
      const dizzy = 1 - during(step, 1.9, 2.2);
      const seesStars = {
        ...{ look: Math.cos(step * 6), gaze: Math.sin(step * 6), eyes: 0.8 },
        ...{ smile: -0.35, frown: -0.5, brows: 0.4 },
      };
      const cross = { look: facing, gaze: -0.7, eyes: 0.7, brows: -0.7, frown: 1, smile: -0.7 };
      return { ...calm, wide: 0.7, open: 0.12, ...(dizzy > 0.5 ? seesStars : cross), quirk: 0 };
    }
    if (doing === 'admire') {
      const joy = { eyes: 0.75, brows: 0.8, open: 0.45, wide: 1.15, smile: 1.25 };
      return { ...calm, look: facing, gaze: -0.3, ...joy };
    }
    if (doing === 'ready') {
      const aims = { eyes: 0.6, brows: -0.5, frown: 0.6, wide: 1.1, smile: 1.25 };
      return { ...calm, look: facing, gaze: -0.2, ...aims };
    }
    if (doing === 'dash' || dives || (doing === 'buried' && since < 0.4)) {
      const joy = { eyes: 1.2, brows: 1, open: dives ? 1 : 0.6, wide: 1.15, smile: 1.3 };
      return { ...calm, look: facing, ...joy };
    }
    if (doing === 'buried') {
      const { look, gaze, laughs } = looksInPile(since);
      const joy = {
        eyes: 1.15 - 0.5 * laughs,
        open: 0.2 + 0.6 * laughs,
        wide: 0.7 + 0.45 * laughs,
      };
      return { ...calm, look, gaze, brows: 0.8, smile: 0.7 + 0.6 * laughs, ...joy };
    }
    if (doing === 'shake') return { ...calm, eyes: 0, brows: 0.2, wide: 0.8, smile: 0.9 };
    if (doing === 'toss') {
      const up = during(since, 0.95, 1.15);
      const joy = {
        eyes: 1 + 0.1 * up,
        brows: 0.3 + 0.6 * up,
        open: 0.75 * up,
        wide: 1 + 0.15 * up,
      };
      return { ...calm, look: 0, gaze: 1.7 * up - 0.7, smile: 1 + 0.3 * up, ...joy };
    }
    if (doing === 'wish') return { ...calm, eyes: 0, brows: 0.6, wide: 0.9, smile: 1.1 };
    if (doing === 'slip') return { ...calm, ...slipFace(since, sinceSlip(), facing) };
    if (pranks && doing === 'aim' && shots === 0 && since > 0.22) {
      return { ...calm, ...bangFace(since, facing) };
    }
    if (doing === 'blow') {
      const now = since % BREATH_S;
      const at = { look: facing, gaze: -0.4 };
      if (now < BLOWS_AT) {
        // A deep breath, until his cheeks are full.
        const full = during(now, 0.1, BLOWS_AT - 0.08);
        return {
          ...calm,
          ...at,
          eyes: 1.1,
          brows: 0.9,
          open: 0.4 - 0.4 * full,
          wide: 0.5,
          puff: full,
        };
      }
      const left = 1 - during(now, BLOWS_AT, BLOWS_AT + BLOWS_S);
      if (left > 0) {
        const lips = { open: 0.3, wide: 0.3, smile: 0, puff: 0.35 + 0.5 * left };
        return { ...calm, ...at, eyes: 0, brows: -0.1, frown: 0.7, ...lips };
      }
      return { ...calm, ...at, brows: 0.5, open: 0.3, smile: 0.9 };
    }
    if (doing === 'hide') {
      // It is a bit heavy.
      const down = stoops();
      const lips = { open: 0.12, wide: 0.6, smile: 0.7 };
      return { ...calm, look: facing, gaze: -0.9 * down, eyes: 0.9, brows: 0.4, ...lips };
    }
    if (doing === 'kindle') {
      // Careful, careful... Whoa! Bats!
      const starts = during(since, LIT_AT + 0.06, LIT_AT + 0.16) - during(since, 1.95, 2.15);
      if (since > LIT_AT + 0.06) {
        const glad = { eyes: 0.9, brows: 0.8, open: 0.55, wide: 1.15, smile: 1.25 };
        return { ...calm, ...(starts > 0.5 ? STARTLED : glad), look: facing, gaze: 0.5 };
      }
      const tongue = { open: 0.12, wide: 0.55, smile: 0.7 };
      return { ...calm, look: facing, gaze: -0.75 * holdsMatch(since), eyes: 0.85, ...tongue };
    }
    if (doing === 'chase') {
      const eager = { eyes: 0.9, brows: -0.35, frown: 0.6, open: 0.5, wide: 1.2, smile: 1.1 };
      return { ...calm, look: facing, gaze: -0.4, ...eager };
    }
    if (doing === 'pounce') return { ...calm, ...pouncingFace(since, facing) };
    if (doing === 'flee') {
      // He looks back at it all the time.
      return { ...calm, ...shocked, look: since < 0.45 ? facing : -facing, open: 1, gaze: -0.2 };
    }
    if (doing === 'pant') {
      const tired = { eyes: 0.55, brows: 0.4, frown: -0.5, wide: 0.75, smile: -0.1 };
      return { ...calm, look: 0.3 * facing, gaze: -0.5, ...tired, open: pantingAt(since, 1).open };
    }
    if (doing === 'feed') {
      // Look what I have for you!
      return { ...calm, look: facing, eyes: 0.95, wide: 0.9, smile: 1.15, ...feedingLook(since) };
    }
    if (doing === 'sneak') {
      const fond = { eyes: 0.8, brows: 0.6, open: 0.1, smile: 1.25 };
      const sneaks = { eyes: 1.1, brows: 0.3, frown: 0.35, wide: 0.75, smile: 1 };
      return { ...calm, look: facing, gaze: -0.5, ...(world.turkey?.tame ? fond : sneaks) };
    }
    if (doing === 'hug') {
      // Whoa, those wings! And then it isn't that bad at all.
      const flaps = during(since, 0.4, 0.6) - during(since, 1.1, 1.4);
      const holds = { eyes: 0.2, frown: 0.5, brows: -0.3, open: 0.45, wide: 0.9, smile: 0.2 };
      const fond = { eyes: 0.5, brows: 0.6, open: 0.2, wide: 1.1, smile: 1.3 };
      return { ...calm, look: facing, gaze: -0.3, ...(flaps > 0.5 ? holds : fond) };
    }
    if (doing === 'hush') {
      // Don't tell anyone!
      const knows = during(since, 0.7, 0.85) - during(since, 1.2, 1.35);
      return { ...calm, look: 0, eyes: 1.05, brows: 0.7, wink: knows, wide: 0.8, smile: 0.8 };
    }
    if (egg) {
      // Is anyone looking?
      const sneaks = { eyes: 1.12, brows: 0.6, wide: 0.7, smile: 0.7 };
      return { ...calm, ...sneaks, look: Math.tanh(3 * Math.sin(clock * 2.6)), gaze: 0.1 };
    }
    if (doing === 'catch') {
      if (basket.awaits > 0) {
        const near = during(since, basket.lands - 0.5, basket.lands);
        return {
          ...calm,
          ...towardsEgg(),
          eyes: 1.2,
          brows: 0.9,
          open: 0.3 + 0.4 * near,
          wide: 0.8,
        };
      }
      // Into his basket, and at whoever has found it.
      const atUs = since > lasts - 0.7;
      const glad = { eyes: atUs ? 0.6 : 1.1, brows: 0.8, open: 0.55, wide: 1.15, smile: 1.25 };
      return { ...calm, ...glad, look: atUs ? 0 : facing, gaze: atUs ? 0 : -0.7 };
    }
    if (doing === 'marvel') {
      const at = marvel ? towardsSpot(marvel) : { look: 0, gaze: 1 };
      return { ...calm, ...at, eyes: 1.25, brows: 1, open: 0.45, wide: 0.75, smile: 0.8 };
    }
    if (cake?.held || doing === 'serve') {
      // He is proud of it, and doesn't let it out of his sight.
      const coming = doing === 'fly' ? { open: 0.55, wide: 1.15, smile: 1.25 } : { open: 0.15 };
      return { ...calm, look: facing, gaze: -0.7, eyes: 1.05, brows: 0.7, smile: 1.15, ...coming };
    }
    if (doing === 'ride') {
      const up = here || flight.vy < 30 ? 0.3 : -0.7;
      return { ...calm, eyes: 1.15, brows: 0.8, gaze: up, open: 0.6, wide: 1.15, smile: 1.25 };
    }
    if (doing === 'fly') {
      const up = since < warms || flight.vy < 0;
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
    if (doing === 'dip') {
      return { ...calm, look: facing, gaze: -0.9, brows: 0.5, open: 0.2, wide: 0.8, smile: 1.1 };
    }
    if (doing === 'paint') {
      // His eyes are on the tip of his brush, and now and then he squints at what he has done.
      const squints = Math.max(0, Math.sin(since * 1.9 - 1)) ** 4;
      return {
        ...{ ...calm, look: facing, gaze: Math.max(-1, Math.min(1, (-52 - brush.y) / 18)) },
        ...{ eyes: 0.95 - 0.45 * squints, brows: 0.35 - 0.5 * squints, frown: 0.25 },
        ...{ open: 0.12, wide: 0.6, smile: 0.9 },
      };
    }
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
      if (since < WHISTLE_S) {
        return { ...calm, eyes: 0.8, brows: 0.5, open: 0.35, wide: 0.3, smile: 0 };
      }
      const one = stand ?? board?.at;
      const [dx, dy] = one ? [one.x - x, y - 60 * size - one.y] : [facing, 1];
      const far = Math.hypot(dx, dy) || 1;
      const at = { look: dx / far, gaze: stand ? 0.5 : dy / far };
      return { ...calm, ...at, eyes: 1.15, brows: 0.8, open: 0.2 };
    }
    if (doing === 'strap' || doing === 'unstrap') {
      const look = doing === 'strap' ? 0.6 * berth : 0.6 * facing;
      return { ...calm, look, gaze: -0.4, eyes: 0.9, brows: 0.4, quirk: 0.4, open: 0.15 };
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
    // The bang makes him squint, and then he is delighted. A bow doesn't make one.
    if (shout > 0.6 && !hasBow) {
      return { ...calm, eyes: 0.25, frown: 0.7, open: 0.9, wide: 0.9, gaze: 1 };
    }
    if (shout > 0.25) return { ...calm, eyes: 1.25, brows: 1, open: 0.8, wide: 0.85, gaze: 1 };
    if (doing === 'aim' && shots > 0 && hasBow) {
      // He feels for an arrow, watches it on its way to the string, and aims.
      if (since < GRABS_S) return { ...calm, look: -0.4 * facing, gaze: 0.2, brows: 0.4 };
      if (since < OUT_S) return { ...calm, look: facing, gaze: 0.5, eyes: 0.9 };
      if (since < NOCKS_S + 0.1) return { ...calm, look: facing, gaze: -0.6, smile: 0.7 };
      const eyes = { eyes: 0.75, wink: 1, brows: -0.4, frown: 0.9 };
      return { ...calm, ...eyes, look: facing, gaze: 0.6, wide: 0.6, smile: 0.2 };
    }
    if (doing === 'aim' && shots > 0) {
      // One eye shut, to aim with the other.
      const aiming = pose.shoulder > 0.5;
      const eyes = { eyes: aiming ? 0.7 : 1, wink: Number(aiming), brows: -0.4, frown: 0.9 };
      return { ...calm, ...eyes, gaze: 0.8, wide: 0.6, smile: 0.1 };
    }
    if (doing === 'wave') {
      // Hello! And then a smile.
      const hello = Math.sin(Math.min(1, Math.max(0, (since - 0.25) / 0.65)) * Math.PI);
      const happy = { open: 0.3 + 0.5 * hello, wide: 1.1, smile: 1.15 };
      return { ...calm, look: 0, eyes: 1 + 0.15 * hello, brows: 0.5 + 0.5 * hello, ...happy };
    }
    if (startled) return { ...calm, ...STARTLED };
    if (along !== 0) {
      // He sniffs, and then he has a look at us.
      const looks = doing === 'look' && since > 0.25 ? { look: 0, eyes: 1.15, brows: 0.8 } : {};
      const bunny = { wide: 0.75, smile: 1.1, teeth: 1 };
      return { ...calm, eyes: 1.05, brows: 0.5, ...bunny, ...looks };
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
      if (world.night && random() < 0.28) whim = YAWNS;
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
    const [far, near] = busyHands();
    const puts = lamp.down > 0 && lamp.down < 1;
    if (!puts && (near || lamp.down > 0 || lamp.out < 0.05 || !holdsLamp())) return [far, near];
    const at = lampAt();
    return [far, { x: x + at.x * size, y: y + at.y * size }];
  }

  function busyHands(): [Point | null, Point | null] {
    const onPage = (spot: Point) => ({ x: x + spot.x * size, y: y + spot.y * size });
    if (thrown) {
      const now = rakeNow();
      const [far, near] = clonkedHands(since, sinceStep()).map(
        (spot) => spot && (spot === 'rake' ? onPage(now) : onHim([spot.x, spot.y])),
      );
      return [far!, near!];
    }
    if (rake.out > 0.02) {
      const now = rakeNow();
      return [
        onPage(now),
        rake.works > 0.5 && doing === 'rake' ? onPage(higherHand(now, pose.turn)) : null,
      ];
    }
    if (dives && since > CROUCH_S) {
      const high = -75 + dropOf(pose);
      return [onPage({ x: -18.5, y: high }), onPage({ x: 18.5, y: high })];
    }
    if (doing === 'buried' || doing === 'toss') {
      const spots = doing === 'buried' ? handsInPile(since) : since > 0 && tossAt(since).hands;
      if (!spots) return [null, null];
      // Never into the ground.
      const lower = ({ x: aside, y: up }: Point) =>
        onPage({ x: aside, y: Math.min(-5, up + dropOf(pose)) });
      return [lower(spots[0]), lower(spots[1])];
    }
    if (cake?.held) return cakeHands(cake);
    if (egg) return eggHands(egg);
    if (doing === 'wish') return [onHim([8.6, -45.6]), onHim([6.4, -45])];
    if (doing === 'slip') {
      const throwing = throwingHand(since);
      if (throwing) return [onHim([throwing.x, throwing.y]), null];
      const [far, near] = slippedHands(sinceSlip()).map(
        (spot) => spot && onPage({ x: spot.x * pose.turn, y: spot.y }),
      );
      return [far!, near!];
    }
    // With both of them at the brim of his hat.
    if (doing === 'fly' && pranks) {
      if (since < 0.12) return [null, null];
      const holds = (side: number) => ({ x: hat.x + side * BRIM * size, y: hat.y + 0.6 * size });
      return [holds(-1), holds(1)];
    }
    if (hushes()) return [onHim([0.7, -52.3]), null];
    if (doing === 'kindle') return kindling();
    const both = (spots: readonly [Point, Point]): [Point, Point] => [
      onHim([spots[0].x, spots[0].y]),
      onHim([spots[1].x, spots[1].y]),
    ];
    if (doing === 'chase' && since > 0.12) return both(chasingHands(since));
    if (doing === 'pounce') {
      const spots = pouncingHands(since);
      return spots ? both(spots) : [null, null];
    }
    const onKnees = ([far, near]: readonly [Point, Point]): [Point, Point] => {
      const knee = ({ x: ahead, y: up }: Point) =>
        onPage({ x: ahead * pose.turn, y: up + 0.45 * dropOf(pose) });
      return [knee(far), knee(near)];
    };
    if (doing === 'blow') return onKnees(BLOWS_WITH);
    if (doing === 'pant' && since < lasts - 0.35) return onKnees(pantingHands);
    if (doing === 'feed') {
      const [far, near] = feedingHands(since) ?? [null, null];
      return [far && onHim([far.x, far.y]), near && onHim([near.x, near.y])];
    }
    if (doing === 'sneak' && !world.turkey?.tame) return both(sneakingHands(since));
    if (doing === 'hug') {
      const [far, near] = huggingHands(since, lasts, world.turkey?.tame === true && !hunt.pardoned);
      const drop = dropOf(pose);
      return [
        onPage({ x: far.x * pose.turn, y: far.y + drop }),
        onPage({ x: near.x * pose.turn, y: near.y + drop }),
      ];
    }
    // Like paws.
    if (along !== 0) return [onHim([10.6, -46.8]), onHim([7.4, -45.2])];
    if (doing === 'catch') {
      if (basket.out < 0.06) return [null, null];
      const { x: atX, y: atY } = basketAt();
      const at = (ahead: number) => ({ x: atX + pose.turn * ahead * size, y: atY - 1.4 * size });
      // One hand takes it around his hip.
      return [basket.out > 0.75 ? at(6) : null, at(-7.5 * smooth(basket.out))];
    }
    // Isn't that sweet?
    if (doing === 'marvel') return [onHim([9.4, -47.4]), onHim([6.8, -46.6])];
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
      const spots = GAMES[doing].hands(since, lasts - since, today());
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
    const tip = brushTip();
    if (tip) return [brushHand(tip), doing === 'paint' ? onHim(PALETTE_AT) : null];
    const shot = shotNow();
    if (shot) return [onHim(shot.hand), onHim(shot.bow)];
    if (isAstride()) return HOLDS_BROOM.map(onBroom) as [Point, Point];
    // Both out to keep his balance.
    if (doing === 'ride' && !here && !sits) {
      const sway = 3.5 * Math.sin(since * 3.1);
      const out = (ahead: number, up: number) => ({
        x: x + facing * ahead * size,
        y: y + (up + dropOf(pose)) * size,
      });
      return [out(-24, -51 - sway), out(26, -46 + sway)];
    }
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
      // On the side that is closer to him.
      const along = (far: number) => ({
        x: from.x + (Math.cos(angle) * far - Math.sin(angle) * 3.6) * facing * size,
        y: from.y - (Math.sin(angle) * far + Math.cos(angle) * 3.6) * size,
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
    if (doing === 'unstrap' || doing === 'strap') {
      if (since === 0) return [null, null];
      // He lets go once it is in the air, or on his back.
      const lets = doing === 'unstrap' ? pose.apart > 0.86 : worn && pose.apart < 0.06;
      if (lets) return [null, null];
      const along = doing === 'strap' && berth !== facing ? BY_TIP : BY_LEAVES;
      const { x: atX, y: atY, lean, long } = mountAt(pose, sits ? 'broom' : 'carrot');
      const at = { x: atX + Math.sin(lean) * along * long, y: atY - Math.cos(lean) * along * long };
      return [{ x: x + at.x * size, y: y + at.y * size }, null];
    }
    // Two fingers in his mouth.
    if (doing === 'call' && since < WHISTLE_S) {
      return [{ x: x + facing * 8 * size, y: y + (dropOf(pose) - 55.5) * size }, null];
    }
    if (doing === 'stoop' && yard) {
      if (item) return [handOn(item), null];
      return [yard.balls.loose ? spotOf(yard, yard.balls.loose) : null, null];
    }
    // With the arm that is closer to us, which is in front of what is on his back.
    if (doing === 'scoop' || (doing === 'throw' && since < lasts * SWUNG)) {
      return [null, throwingArm().hand];
    }
    if (item) return [handOn(item), null];
    return [null, null];
  }

  /** From his elbow, out first. When he has more time for it, he does it above his head. */
  function waving(): { swings: number; high: number } | null {
    if (doing !== 'wave') return null;
    const high = Number(lasts > WAVES_HIGH_S);
    const [starts, stops] = [Math.min(1, since / 0.45), Math.min(1, (lasts - since) / 0.35)];
    const much = smooth(starts) * smooth(Math.max(0, stops));
    return { swings: much * Math.sin(((since - 0.16) / (high ? 0.56 : 0.48)) * Math.PI * 2), high };
  }

  /** His hips swing when he dances. Just standing there, he shifts his weight now and then. */
  function sway(): { hips: number; bend: number } {
    if (doing === 'wave') {
      // Away from his arm, and along with it.
      const { swings, wave, high } = pose;
      const along = 1 + high;
      return { hips: (1.6 - 0.5 * swings) * along * wave, bend: (0.05 - 0.025 * swings) * wave };
    }
    if (doing === 'ready') return { hips: 3.4 * wiggles(since), bend: -0.05 * wiggles(since) };
    if (doing === 'shake') return { hips: 2.4 * shaken(since), bend: 0.1 * shaken(since - 0.04) };
    if (doing === 'dance' && since > 0) {
      // They are a bit behind his hands otherwise.
      const { hips, bend } = danced(since + 0.06, lasts - since);
      return { hips, bend };
    }
    const stands = doing === 'look' || (isPlay(doing) && doing !== 'jacks');
    if (!stands || seated || pose.walking > 0.06) return { hips: 0, bend: 0 };
    const over = Math.sin(pose.clock * 1.1) * 1.4;
    return { hips: over, bend: -0.022 * over };
  }

  /**
   * How far he can turn his back to the cake as he walks away from it: with what he has on it he
   * would sweep it off its plate. 1 is all the way.
   */
  function roomBehind(): number {
    const treat = doing === 'walk' && here && baked ? cakeOn(here) : null;
    if (!treat || (x - treat.x) * facing <= 0) return 1;
    const gap = Math.abs(x - treat.x) / size - baked!.wide;
    return Math.min(1, Math.max(0.3, gap / SWINGS_BACK));
  }

  /** Bring how he looks closer to what he is doing. */
  function adjust(seconds: number): void {
    // Towards us when he leans on something, or hangs in front of it. Half, when he rides.
    const inFront =
      isPlay(doing) ||
      doing === 'lounge' ||
      doing === 'wave' ||
      doing === 'hush' ||
      doing === 'toss' ||
      doing === 'shake' ||
      (doing === 'fly' && pranks) ||
      (doing === 'buried' && since > 0.4) ||
      (dives && since > CROUCH_S) ||
      ((doing === 'hang' || doing === 'hoist') && !hold.side);
    const riding = sits ? SITS_TURNED : RIDES_TURNED;
    const aside = inFront ? 0.25 : doing === 'ride' && since > CROUCH_S ? riding : 0;
    const side = aside > 0 ? Math.PI / 2 - aside * facing : Math.acos(facing * roomBehind());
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
    // Whatever happens to the ears of that bunny, his own feel it, too.
    const flinches =
      doing === 'nibble' && FLINCHES.some((at) => since >= at && since - seconds < at);
    if (flinches) tip.bobs -= 6;
    if (isPlay(doing) && (spooks || pranks)) startsAt(doing, seconds);
    pose.flash *= Math.exp(-9 * seconds);
    shout *= Math.exp(-3.5 * seconds);
    const falling = doing === 'fall';
    const dangling = doing === 'hang' && !hold.side;
    const whirring = pranks && doing === 'fly' && !here;
    const going = falling
      ? 1.1
      : dangling || whirring
        ? 0.55
        : doing === 'slide'
          ? 0
          : Math.abs(speed) / size / PACE;
    if (falling || dangling || whirring) pose.stride += (falling ? 15 : 8) * seconds;
    landed += seconds;
    // He keeps the launcher up for a moment after the last shot.
    const firing = shots > 0 ? aimed() : shotLift;
    let [lifted, bent, tuck] = [CARRY, 0, 0];
    if (doing === 'aim') lifted = firing;
    else if (['pick', 'stoop', 'scoop'].includes(doing) && since < BEND_S) bent = 1.9;
    else if (doing === 'putdown') bent = 1.1 * Math.sin(Math.min(1, since / lasts) * Math.PI);
    else if (doing === 'takeup')
      bent = 1.1 * Math.max(0, Math.sin((since / lasts) * 1.4 * Math.PI));
    // It is close to the ground, wherever he takes it from or puts it.
    else if (doing === 'unstrap') bent = 1.5 * pose.apart * (1 - during(pose.apart, 0.86, 1));
    else if (doing === 'strap' && since > 0) bent = worn ? 1.7 * pose.apart : 1.7;
    else if (doing === 'dance' && since > 0) bent = danced(since, lasts - since).bent;
    else if (doing === 'flex' && since > 0) bent = flexed(since).bent;
    else if (doing === 'cheer' && since > 0) bent = cheered(since).bent;
    else if (doing === 'roll') bent = 1.5;
    else if (doing === 'lift') bent = 1.9 * (1 - smooth(Math.min(1, since / (lasts * 0.6))));
    let fling = 0;
    const airborne = Math.min(1, (since - CROUCH_S) / jump.time);
    if (doing === 'jump') {
      // He swings his arms back, and up as he pushes off. His legs stretch before they come up
      // under him, and again to land on.
      if (since < CROUCH_S) [bent, fling] = [route?.kind === 'leap' ? 1.9 : 1, -0.9];
      else {
        tuck =
          airborne < 0.14 || airborne > 0.86
            ? -0.2
            : Math.sin(((airborne - 0.14) / 0.72) * Math.PI);
        fling = flips && airborne > 0.2 ? 0 : 1 - 0.45 * airborne;
        // Bottom first.
        if (dives) tuck = 1.15 * smooth(Math.min(1, airborne / 0.35));
      }
    } else if (doing === 'hoist') {
      const part = Math.min(1, since / HOIST_S);
      tuck = Math.sin(part * Math.PI) * 1.1;
      bent = 2 * Math.sin(Math.max(0, part - 0.4) * (Math.PI / 0.75));
    } else if (doing === 'fly') {
      if (since < warms) bent = (pranks ? 0.5 : 1.3) * smooth(since / warms);
      else if (pranks) tuck = -0.25;
      else tuck = flight.vy < 0 ? 0.15 : 0.5;
    } else if (doing === 'slip') ({ bent, tuck } = slipPose(sinceSlip()));
    else if (doing === 'slide') bent = 0.8;
    else if (doing === 'rake') bent = strokeAt(rake.time).bent;
    else if (thrown) ({ bent } = clonkedPose(since, sinceStep()));
    if (lamp.down > 0 && lamp.down < 1) bent = 1.7 * Math.sin(lamp.down * Math.PI);
    else if (doing === 'ready') [bent, fling] = [0.4 + during(since, 0, 0.35), -0.7];
    else if (doing === 'toss' && since > 0) bent = tossAt(since).bent;
    else if (doing === 'shake') bent = 0.55 * during(since, 0, 0.15);
    else if (doing === 'ride') {
      // Down for the jump, and in the knees while he is on it.
      const on = CROUCH_S + HOP_S;
      const off = since - on - voyage.time;
      bent = since < CROUCH_S ? 1.3 : since < on || off > 0 || sits ? 0 : 0.95;
      const hop = off > 0 ? off : since - CROUCH_S;
      if (bent === 0) tuck = (sits ? 0.3 : 0.8) * Math.sin(Math.min(1, hop / HOP_S) * Math.PI);
    } else if (doing === 'point') bent = 0.25;
    else if (doing === 'dip') bent = 1.7 * Math.sin(Math.min(1, since / DIP_S) * Math.PI);
    else if (doing === 'serve') bent = (2.2 + 0.03 * bulk) * bows();
    else if (doing === 'blow') bent = 0.35;
    else if (doing === 'hide') bent = 2.25 * stoops();
    else if (doing === 'kindle') bent = 1.9 * bowsToLight(since);
    else if (doing === 'pounce') ({ bent, fling } = pounceAt(since));
    else if (doing === 'pant') ({ bent } = pantingAt(since, lasts - since));
    else if (doing === 'sneak') bent = world.turkey?.tame ? 0.2 : 0.75;
    else if (doing === 'hug') bent = hugBends(since, lasts);
    else if (spooks && isPlay(doing)) ({ bent } = spookedPose(doing, since));
    else if (feast && isPlay(doing)) ({ bent } = feastingPose(doing, since));
    else if (pranks && isPlay(doing)) ({ bent } = prankPose(doing, since));
    else if (doing === 'catch') bent = 0.2 + 0.1 * Math.max(0, basket.dip);
    // On tiptoe, more or less.
    else if (egg) bent = 0.4;
    // Down to the lower end of his picture, too.
    else if (doing === 'paint') bent = 0.3 + 0.5 * Math.min(1, Math.max(0, (brush.y + 46) / 22));
    // Shivering.
    else if (doing === 'warm') bent = 0.35 + 0.13 * Math.sin(since * 23);
    if (landed < 0.1 + 0.1 * (hard - 1)) [bent, fling] = [Math.max(bent, 0.9 * hard), -0.35];
    // He leans into a run and against a stop. When he trips he goes far forward, then back,
    // then settles.
    let lean = Math.max(0, Math.abs(speed) / size / PACE - 0.9) * 0.16;
    if (doing === 'walk' && seconds > 0) {
      const push = ((speed - spedAt) * facing) / size / seconds / SPEED_UP;
      lean += 0.08 * Math.max(-1, Math.min(1, push));
    }
    spedAt = speed;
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
      lean = since < lasts * 0.44 ? -0.2 : since < lasts * 0.86 ? 0.34 : 0;
    else if (doing === 'lift') lean = 0.62 * (1 - smooth(Math.min(1, since / (lasts * 0.6))));
    else if (doing === 'dress') lean = item?.kind === 'hat' ? 0.22 : 0.4;
    else if (falling) lean = 0.25;
    else if (doing === 'rake') lean = strokeAt(rake.time).lean;
    else if (thrown) ({ lean } = clonkedPose(since, sinceStep()));
    else if (doing === 'slip') ({ lean } = slipPose(sinceSlip()));
    else if (doing === 'admire') lean = -0.09;
    else if (doing === 'ready') lean = 0.34 * during(since, 0, 0.35);
    else if (dives && since > CROUCH_S) lean = -0.3 * smooth(airborne);
    else if (doing === 'jump' && !flips) lean = since < CROUCH_S ? 0.16 : 0.1 - 0.16 * airborne;
    else if (doing === 'slide') lean = -0.2;
    else if (doing === 'point') lean = 0.12;
    else if (doing === 'dip') lean = 0.6 * Math.sin(Math.min(1, since / DIP_S) * Math.PI);
    else if (doing === 'serve') lean = (0.44 - 0.035 * bulk) * bows();
    else if (doing === 'blow') {
      // Back, and then over the cake with all of the air he has.
      const now = since % BREATH_S;
      lean = now < BLOWS_AT ? -0.2 * during(now, 0, 0.4) : now < BLOWS_AT + BLOWS_S ? 0.42 : 0.1;
    }
    // Back a little, against the weight of the cake.
    else if (cake?.held && doing !== 'fly') lean -= 0.07;
    else if (doing === 'hide') lean = 0.5 * stoops();
    else if (doing === 'kindle') {
      // Back from it, when it goes on.
      const starts = during(since, LIT_AT + 0.06, LIT_AT + 0.2) - during(since, 1.95, KINDLE_S);
      lean = 0.5 * bowsToLight(since) - 0.22 * starts;
    } else if (doing === 'pounce') lean = 0;
    else if (doing === 'chase') lean = Math.max(lean, 0.2);
    // Back from what is after him.
    else if (doing === 'flee') lean = since < 0.45 ? -0.2 : lean;
    else if (doing === 'pant') ({ lean } = pantingAt(since, lasts - since));
    else if (doing === 'feed') lean = feedingLean(since);
    else if (doing === 'sneak') lean = world.turkey?.tame ? 0.1 : 0.2;
    else if (doing === 'hug') lean = 0.42 * (hugBends(since, lasts) / 1.5) - 0.06;
    else if (egg) lean = 0.05;
    else if (doing === 'marvel') lean = 0.08;
    else if (doing === 'paint') {
      lean = 0.04 + 0.32 * Math.min(1, Math.max(0, (brush.x * facing - 24) / 26));
    } else if (doing === 'nap') lean = 0.7 + 0.12 * Math.sin(since * 1.9);
    else if (doing === 'fly' && !pranks) {
      lean = Math.min(0.4, Math.max(-0.2, (flight.vx * facing) / size / 420));
    } else if (isAstride()) lean = 0.5 - 0.42 * voyage.pitch;
    else if (doing === 'ride' && !here && !sits) lean = 0.14 + 0.25 * voyage.pitch;
    else if (doing === 'aim' && hasBow) {
      // Back, to shoot up. In between he straightens up again.
      lean = shots === 0 || since > NOCKS_S - 0.12 ? leanFor(firing) : 0;
    }
    let tilt = 0;
    if (doing === 'lounge') tilt = lounging('tilt');
    else if (dangling) {
      const part = Math.min(1, since / lasts);
      tilt = 0.24 * Math.min(1.4, hard) * Math.sin(since * 6.4) * (1 - part) * facing;
    }
    // He hangs from his hat, and is a bit behind that.
    else if (whirring) {
      const pulls = Math.max(-0.42, Math.min(0.42, flight.vx / size / 420));
      tilt = pulls + 0.05 * Math.sin(since * 5.2);
    }
    const up = doing === 'aim' && pose.turn === facing && !hasBow;
    // The carrot is never in his hands for long.
    const busy =
      straps ||
      (!stand &&
        !board &&
        (HANDS_FULL.includes(doing) ||
          isPlay(doing) ||
          job !== null ||
          cake?.held ||
          (world.quiet && doing !== 'aim') ||
          (route !== null && route.kind !== 'jump') ||
          (slung && ['walk', 'look', 'jump', 'stumble', 'throw'].includes(doing))));
    // On his shoulder first, and from there onto his back.
    const onBack = (busy || (pose.sling > 0.5 && pose.turn !== facing)) && pose.shoulder > 0.9;
    wonder(seconds);
    const holds = hands();
    const waves = waving();
    const goals = {
      walking: doing === 'pounce' && since > JUMPS_AT ? 0 : Math.min(1.45, going),
      lift: lifted,
      shoulder: Number(up || busy || pose.sling > 0.04),
      sling: Number(onBack),
      apart: Number(
        (!!board && !worn) || (stand !== null && !(doing === 'takeup' && turnedToMe())),
      ),
      fold: Number(doing === 'lounge'),
      tilt,
      sit: Number(seated && since > 0),
      astride: Number(isAstride()),
      spread:
        doing === 'jacks'
          ? jackAt(since).out
          : doing === 'ride' && !here && !sits
            ? 0.85
            : pranks
              ? prankPose(doing, since).spread
              : Number(doing === 'slide') * 0.6,
      hop:
        doing === 'jacks'
          ? jackAt(since).hop
          : doing === 'pounce'
            ? pounceAt(since).hop
            : spooks
              ? spookedPose(doing, since).hop
              : feast
                ? feastingPose(doing, since).hop
                : pranks
                  ? hopsForFun()
                  : 0,
      flat: doing === 'pounce' ? pounceAt(since).flat : 0,
      floored: doing === 'slip' ? slipPose(sinceSlip()).floored : 0,
      jet: doing === 'fly' && !pranks ? (here ? 0.45 : flight.vy < 0 ? 1 : 0.65) : 0,
      gripA: Number(holds[0] !== null),
      gripB: Number(holds[1] !== null),
      finger:
        doing === 'dance' && since > 0
          ? danced(since, lasts - since).finger
          : Number(doing === 'point' || hushes()),
      hushed: Number(hushes()),
      perch: Number(doing === 'climb'),
      tuck,
      recoil: pose.flash,
      wave: Number(waves !== null && since > 0 && since < lasts - 0.2),
      swings: waves?.swings ?? 0,
      wrist: waves?.swings ?? 0,
      // It comes down from there as it went up.
      high: waves?.high ?? pose.high,
      reach: Number(doing === 'pick' && hat.state !== 'on'),
      crouch: bent,
      lean,
      ...sway(),
      fling,
      flail: Number(
        falling ||
          startled ||
          (doing === 'stumble' && since < lasts * 0.75) ||
          (doing === 'slip' && slipPose(sinceSlip()).flails) ||
          (doing === 'flee' && since > 0.3),
      ),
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
    // It is there once his hands are.
    const around = GAMES[toy.play].around === true;
    const { gripA, gripB } = goals;
    const reaches = gripA + gripB > 0 && pose.gripA >= 0.8 * gripA && pose.gripB >= 0.8 * gripB;
    const held = around || toy.grown > 0 || reaches;
    // He still needs the peel of his banana.
    const wanted = playing && held && (since < lasts - 0.25 || doing === 'banana');
    toy.grown += (Number(wanted) - toy.grown) * ease(13, seconds);
    if ((stand || straps) && pose.apart > (straps ? 0.992 : 0.999) && goals.apart === 1) {
      pose.apart = springs.apart.set(1);
    }
    if (worn && pose.apart < 0.008 && pose.apart > 0) {
      pose.apart = springs.apart.set(0);
      board!.wear();
    }
    const other = stand ?? (straps ? board!.at : null);
    if (other) {
      pose.standX = (other.x - x) / size;
      pose.standY = (other.y - y) / size;
      pose.standLean = other.lean;
      pose.standPower = other.power;
    }
    // Until his hands are back at his sides.
    if (holds[0] || holds[1]) {
      bare = bareHands();
    }
    folded += (Number(FOLDED.includes(doing) && pose.gripB > 0.8) - folded) * ease(16, seconds);
    holds.forEach((spot, index) => moveHand(index as 0 | 1, spot, seconds));
    moveBrush(seconds);
    stepBasket(seconds);
    stepBow(seconds);
  }

  /** He slips, or he laughs so much that all of him shakes. */
  function hopsForFun(): number {
    if (doing === 'slip') return slipPose(sinceSlip()).hop;
    const laughs = doing === 'aim' && shots === 0 && since > 1.8 && since < BANG_S - 0.5;
    return laughs ? 1.1 * Math.abs(Math.sin(since * 8.5)) : prankPose(doing, since).hop;
  }

  /** Which of them have nothing in them, although he keeps them somewhere. */
  function bareHands(): readonly [Bare, Bare] {
    if (thrown) {
      const [far, near] = clonkedHands(since, sinceStep());
      return [far === 'rake' ? null : 'along', near === 'rake' ? null : 'along'];
    }
    if (cake?.held || egg || rake.out > 0.02) return [null, null];
    if (dives) return ['along', 'along'];
    if (along !== 0 && !isPlay(doing)) return PAWS;
    return BARE_HANDS[doing]?.(since, pose.turn) ?? [null, null];
  }

  /** His hat jumps, or he has another costume on when the smoke is gone. */
  function startsAt(play: Play, seconds: number): void {
    const isNow = (at: number) => since >= at && since - seconds < at;
    const { at, hard: up } = pranks ? prankJumps(play) : hatJumps(play);
    if (at.some(isNow) && hat.state === 'on') {
      hatMoves = { ...hatMoves, vy: -up, lean: 0 };
      whirl += 0.2 * up;
    }
    if (play === 'creampie' && isNow(THROWS_AT)) {
      world.splat?.({ x: x + pose.holdBX * size, y: y + pose.holdBY * size }, size);
    }
    if (play !== 'disguise' || !isNow(CHANGED_AT)) return;
    costume = (costume + 1 + Math.floor(random() * (COSTUMES.length - 1))) % COSTUMES.length;
  }

  /** He needs both of his hands for this, so his bow goes onto his back. */
  const needsHands = () =>
    // He catches himself before he takes it from his back.
    (pose.flail > 0.2 && pose.bow!.stow > 0.9) ||
    isPlay(doing) ||
    art !== null ||
    ['away', 'lounge', 'climb', 'hang', 'hoist', 'fall'].includes(doing) ||
    route?.kind === 'climb' ||
    route?.kind === 'leap';

  /** What his bow does, and the arrows. */
  function stepBow(seconds: number): void {
    const { bow } = pose;
    if (!bow) return;
    const shot = shotNow();
    bow.stow = bowSprings.stow.step(Number(needsHands()), seconds);
    bow.over = bowSprings.over.step(shot?.over ?? 0, seconds);
    bow.firm += ((shot?.firm ?? 0) - bow.firm) * ease(40, seconds);
    if (shot) bow.hooks = shot.hooks;
    bow.back = bowSprings.back.step(shot?.back ?? 0, seconds);
    bow.strung = shot?.strung ?? false;
    if (bow.strung) {
      // Where it points and how far it is bent comes from his hands, and stays so when he lets go.
      const [dx, dy] = [(pose.holdBX - pose.holdAX) * facing, pose.holdBY - pose.holdAY];
      bow.tilt = bowSprings.tilt.set(Math.atan2(-dy, dx) + pose.lean);
      bow.pull = pullOf(Math.hypot(dx, dy));
    } else {
      bow.tilt = bowSprings.tilt.step(shot?.tilt ?? CARRIED, seconds);
      bow.pull *= Math.exp(-45 * seconds);
    }
    bow.twang *= Math.exp(-6 * seconds);
    // His hand goes behind his head, and comes back from there if someone interrupts him.
    bow.behind = shot ? shot.behind : bow.behind && pose.gripA > 0.4;
    bow.inside = shot?.inside ?? false;
    if (shot?.holds) {
      bow.arrowTilt = shot.arrowTilt;
      bow.arrow = SHORTER + (1 - SHORTER) * smooth(Math.min(1, Math.max(0, since - 0.5) / 0.5));
    } else bow.arrow = bow.arrow < 0.05 ? 0 : bow.arrow * Math.exp(-14 * seconds);
    // The next one comes up once that one is out.
    if (shot?.holds && shot.inside) bow.next = 0;
    else bow.next += (1 - bow.next) * ease(5, seconds);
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
    const flies = !here && (doing === 'fly' || (sits && doing === 'ride'));
    const [flownX, flownY] = flies ? [flight.vx, flight.vy] : [0, 0];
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
    const lift = liftOf(stride, walking);
    const goalY = moved(y, strap.y) - lift * 1.8 * walking;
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
    const down = -lift * (1.6 + 2 * running) * walking + goalY * 0.3;
    strap.bounce += ((down - pose.bounce) * 190 - strap.bounce * 10) * seconds;
    pose.bounce = Math.min(6, Math.max(-6, pose.bounce + strap.bounce * seconds));
    [strap.x, strap.y] = [x, y];
  }

  /** Down into the leaves, and up again. */
  function stepBuried(seconds: number): void {
    const { pile } = here?.bed?.leaves ?? {};
    const high = pile ? (pile.high * (1 - 0.6 * pile.dent)) / size : 0;
    const deep = doing === 'buried' ? sunkAt(since, high) : 0;
    const rate = doing !== 'buried' ? 13 : since < 0.5 ? 15 : 22;
    pose.buried += (deep - pose.buried) * ease(rate, seconds);
    if (deep === 0 && pose.buried < 0.05) pose.buried = 0;
  }

  /** Put his feet on what he walks on, and his weight on it. */
  function putFeetDown(seconds: number): void {
    const row = here?.row;
    const onFeet = row && !['jump', 'climb', 'hang', 'hoist', 'fall'].includes(doing);
    const crouching = row && doing === 'jump' && since < CROUCH_S;
    const grounded = onFeet || crouching;
    const stands =
      grounded &&
      doing !== 'slide' &&
      Math.max(pose.sit, pose.perch, pose.hop, pose.tuck, pose.flat, pose.floored) < 0.1;
    const still = pose.walking < 0.06;
    // From there he starts with a whole step.
    if (still && speed === 0) pose.stride = Math.round(pose.stride / Math.PI) * Math.PI;
    plant(feet, stands ? [stanceOf(pose, true), stanceOf(pose, false)] : null, {
      walked,
      still,
      seconds,
    });
    walked = 0;
    // Turning around, he lifts one and then the other.
    const pivot = still ? 2.4 * Math.min(1, Math.abs(spin) / 6) * Math.sin(2 * yaw) : 0;
    pose.frontSlip = feet[0].slip;
    pose.backSlip = feet[1].slip;
    pose.frontLift = feet[0].lift + Math.max(0, pivot);
    pose.backLift = feet[1].lift + Math.max(0, -pivot);
    const [front, back] = [footOf(pose, true), footOf(pose, false)];
    markSteps([front, back], !!grounded);
    // On his launcher, one is higher when its nose is up.
    const slope = doing === 'ride' && !here && !sits ? -Math.tan(voyage.pitch) * facing : 0;
    const lower = (foot: { x: number }) =>
      grounded ? (row.heightAt(x + foot.x * size) - y) / size : slope * foot.x;
    const [frontAt, backAt] = [lower(front), lower(back)];
    pose.frontFoot = springs.frontFoot.step(frontAt, seconds);
    pose.backFoot = springs.backFoot.step(backAt, seconds);
    pose.sink = springs.sink.step((frontAt + backAt) / 2, seconds);
    stepBuried(seconds);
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
    if (doing === 'ride') {
      ride(seconds);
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
    else if (doing === 'call' && board) {
      if (!(route || fetching) || since > lasts) decide(floor);
      else if (board.ready) {
        if (route) getOn(route.to);
        else sling(facing);
      } else if (since > WHISTLE_S) board.come(facing, boarding(), world.view);
    } else if (doing === 'unstrap') takeOff();
    else if (doing === 'strap') putOn(floor);
    else if (doing === 'call') {
      if (stand && !stand.flight && !isOn(floor) && since > WHISTLE_S) sendBack(stand);
      if (since > lasts || isOn(floor) || !stand) decide(floor);
    } else if (doing === 'slide') return slide(seconds, floor);
    else if (doing === 'walk') {
      // On his feet first, and with the egg in his arms.
      if (pose.sit > 0.12 || (egg && egg.age < 0.6)) return 0;
      const speedy = hurdle(goal, floor) ?? towards(goal);
      if (doing !== 'walk') return 0;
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
      else if (
        Math.abs(speed) > TOO_FAST * size &&
        !route &&
        !cakeOn(floor) &&
        random() < TRIPS * seconds
      ) {
        trip();
      } else return speedy;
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
        const spot = within(hat.x - side * 13 * size, floor);
        const speedy = hurdle(spot, floor) ?? towards(spot);
        if (doing !== 'fetch') return 0;
        if (speedy !== null) return speedy;
        facing = side;
        if (pose.turn === facing) begin('pick');
      }
    } else if (doing === 'pick') {
      if (hat.state === 'lying' && since >= BEND_S) recallHat();
      else if (since > BEND_S + PUT_ON_S + 0.25) decide(floor);
    } else if (doing === 'roll') return roll(floor);
    else if (doing === 'lift') return lift(floor);
    else if (doing === 'rake') return rakeOn(seconds, floor);
    else if (doing === 'dash') return dash(floor);
    else if (doing === 'clonk') return clonk(seconds, floor);
    else if (doing === 'slip') return slip(seconds, floor);
    else if (doing === 'admire') admire(floor);
    else if (doing === 'ready') {
      if (since > lasts) begin('dash', 4);
    } else if (doing === 'buried') wallow(seconds, floor);
    else if (doing === 'shake') shakeOff(seconds, floor);
    else if (doing === 'toss') tossLeaves(seconds, floor);
    else if (doing === 'dress') dress(floor);
    else if (doing === 'dip') dip(floor);
    else if (doing === 'paint') paint(floor);
    else if (doing === 'serve') putCake(floor);
    else if (doing === 'hide') putEgg(floor);
    else if (doing === 'kindle') kindle();
    else if (doing === 'chase') return chase(seconds, floor);
    else if (doing === 'pounce') return pounce(seconds, floor);
    else if (doing === 'flee') return flee(floor);
    else if (doing === 'feed') feed(seconds, floor);
    else if (doing === 'sneak') return sneak(floor);
    else if (doing === 'hug') hug(seconds);
    else if (doing === 'catch') holdBasket(floor);
    else if (doing === 'marvel') lookAtChick(floor);
    else if (doing === 'blow') blowCandles(floor);
    else if (doing === 'wish') {
      if (since > lasts) takeBreath();
    } else if (doing === 'crown') holdUp(floor);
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
    } else if (doing === 'aim' && shots > 0 && pranks) {
      if (since > lasts && ready()) bang(floor);
    } else if (doing === 'aim' && shots > 0 && world.findTarget) {
      // He turns around first, and takes his bow.
      const waits = pose.bow && !again && (pose.turn !== facing || pose.bow.stow > 0.03);
      if (waits) since = 0;
      else if (since > lasts && ready()) {
        if (hasBow) letFly(floor);
        else shoot(floor);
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
        sinceShot = RESTLESS;
        wanted = 'wave';
        if (stand) fetchStand(floor);
        else begin('wave', WAVE_S);
      }
    } else {
      // He turns to us first, with his launcher on his back.
      if ((doing === 'wave' || doing === 'hush') && Math.abs(pose.turn) > 0.6) since = 0;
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
    const calls = kind === 'fly' && board !== null;
    if (kind !== 'jump' && !calls && !handsFree()) return 0;
    if (kind === 'fly') {
      if (Math.abs(landing - x) > 3) facing = landing < x ? -1 : 1;
      if (pose.turn !== facing) return 0;
      speed = 0;
      if (calls && worn) begin('unstrap');
      else if (calls) begin('call', 7);
      else begin('fly');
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

  /** Where he holds it: a hat by its rim, a nose or a twig so that most of it sticks out. */
  function handOn(what: NonNullable<typeof item>): Point {
    if (what.kind === 'hat') return rimOf(what);
    if (what.kind === 'arm') return { x: what.x + 0.1 * what.tipX, y: what.y + 0.1 * what.tipY };
    // An eye is between the tips of his fingers.
    return { x: what.x - facing * (what.kind === 'eye' ? 5.8 : 1.5) * size, y: what.y };
  }

  /** With his thumb along it, and the back of his hand toward him around a twig. */
  function gripOnItem(): readonly [Grip, null] | null {
    if (!item) return null;
    if (item.kind === 'hat') return [gripOnRim(item), null];
    const { kind, tipX, tipY, thick } = item;
    const ahead = facing > 0 ? 0 : Math.PI;
    const angle = kind === 'arm' ? Math.atan2(tipY, tipX) : ahead;
    const side = kind === 'arm' ? Math.max(-1, Math.min(1, -3 * Math.cos(angle))) : facing;
    return [{ angle, side, thick: (thick * (kind === 'arm' ? 1 : 2)) / size }, null];
  }

  /** Whatever he holds in his hand moves along with him. */
  function carryItem(seconds: number): void {
    if (!item || item.kind === 'hat' || doing === 'dress') return;
    const lifted = doing === 'stoop' ? Math.min(1, Math.max(0, since - BEND_S) / 0.25) : 1;
    item.x += (x + pose.turn * 15 * size - item.x) * smooth(lifted);
    item.y += (y + (dropOf(pose) - 40) * size - item.y) * smooth(lifted);
    // A nose points ahead, and a twig up and a bit back, which is how it goes into the snowman.
    const angle = item.kind === 'arm' ? 1.9 : 0.1;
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
      ['walk', 'look', 'wave', 'lounge', 'aim', 'fetch', 'slide', 'call', 'point'].includes(
        doing,
      ) ||
      ['rake', 'admire', 'clonk', 'ready', 'toss', 'shake'].includes(doing) ||
      ['chase', 'flee', 'pant', 'feed', 'sneak'].includes(doing);
    lost = inView(floor) ? 0 : lost + seconds;
    // It takes him too long to get back on foot. Falling is quicker.
    const handles = ['putdown', 'takeup', 'strap', 'unstrap'].includes(doing);
    if (lost > LOST_S && (idle || handles)) {
      lost = 0;
      if (hat.state === 'lying') recallHat();
      return tumble();
    }
    const leaves = (doing === 'walk' || doing === 'call') && route && inView(route.to);
    if (!idle || leaves) return;
    if (hidden > 0.25 && pose.flash < 0.05) {
      if (hat.state === 'lying') recallHat();
      endJob();
      shots = 0;
      hops = 0;
      slung = true;
      if (cross(floor, () => true, { hurry: true })) hidden = -4;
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
    if (poked < 0.3 || job || ['lounge', 'chase', 'flee'].includes(doing) || hat.state !== 'on')
      return;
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
    !cake?.held &&
    !route &&
    !fetching &&
    hat.state === 'on' &&
    doing !== 'cheer' &&
    (isPlay(doing) || ['walk', 'look', 'wave', 'aim'].includes(doing));

  /** What he rides on waits on its shelf, or does what it was told. */
  function stepBoard(seconds: number): void {
    if (!board) return;
    const needed = worn || ['call', 'ride', 'strap', 'unstrap'].includes(doing);
    if (!needed) board.leave();
    const on = world.floors.find(({ shelf }) => shelf !== undefined);
    const spot = on?.shelf ?? 0;
    const home = on && {
      ...{ x: spot, y: on.row.heightAt(spot), size: on.size },
      press: (weight: number) => on.row.press(spot, weight),
    };
    board.step(seconds, home ?? null, boarding(), world.view);
    const { power } = board.at;
    if (straps) shed(board, seconds);
    else if (power > 0) blow(trail, board.at, seconds, power, 0, board.blows);
  }

  /** A carrot has no flames. It leaves petals behind, and a broom stars. */
  function shed({ at, blows }: Board, seconds: number): void {
    for (let left = (sits ? 42 : 30) * at.power * seconds; left > random(); left--) {
      const [fast, aside] = [between(15, 90) * at.size, between(-26, 26) * at.size];
      trail.push({
        x: at.x + between(-6, 6) * at.size,
        y: at.y + between(-6, 6) * at.size,
        vx: blows.x * fast + blows.y * aside,
        vy: blows.y * fast + blows.x * aside,
        size: between(1.9, 3) * at.size,
        age: 0,
        ...(sits ? { star: oneOf(STARDUST)! } : { petal: oneOf(PETALS)! }),
      });
    }
  }

  /** What is in the ground isn't there to see, nor is any of it once the one on the page is there. */
  function paintEgg(ctx: CanvasRenderingContext2D, one: Gift): void {
    if (one.hidden > 0.1) return;
    ctx.save();
    if (doing === 'hide') {
      ctx.beginPath();
      ctx.rect(one.x - 60, groundUnder(one.nest) - 300, 120, 300);
      ctx.clip();
    }
    const grown = Math.min(1, 0.15 + one.age * 3.4);
    drawEgg(ctx, one.look, { x: one.x, y: one.y, size: EGG_PX * grown, angle: one.angle });
    ctx.restore();
  }

  /** Two bits of a circle that spread from his mouth, once he blows. */
  function drawWhistle(ctx: CanvasRenderingContext2D): void {
    if (doing !== 'call' || since < WHISTLE_S * 0.45 || since > WHISTLE_S * 1.5) return;
    const mouth = { x: x + facing * 8 * size, y: y + (dropOf(pose) - 61) * size };
    const ahead = facing > 0 ? -0.35 : Math.PI + 0.35;
    ctx.lineCap = 'round';
    ctx.strokeStyle = SMOKE;
    ctx.lineWidth = 1.7 * size;
    for (const late of [0, 0.14]) {
      const part = (since - WHISTLE_S * 0.45 - late) / 0.38;
      if (part < 0 || part > 1) continue;
      ctx.globalAlpha = Math.sin(part * Math.PI);
      ctx.beginPath();
      ctx.arc(mouth.x, mouth.y, (9 + 15 * part) * size, ahead - 0.42, ahead + 0.42);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** His brush, and what he has in his other hand while he paints, with his fingers around them. */
  function drawTools(ctx: CanvasRenderingContext2D): void {
    const { gripA, gripB, holdAX, holdAY, holdBX, holdBY } = pose;
    if (brush.palette > 0.03) {
      const at = { x: holdBX + 5 * facing, y: holdBY - 2 };
      drawPalette(ctx, at, brush.colors, brush.palette);
      const edge = { angle: -Math.PI / 2, side: facing, thick: 2.4 };
      drawFist(ctx, [holdBX, holdBY], edge, 0, smooth(during(gripB, 0.7, 0.95)) * brush.palette);
    }
    if (brush.grown < 0.03) return;
    drawBrush(ctx, { x: holdAX, y: holdAY }, brush, brush.color, brush.grown);
    const handle = {
      angle: Math.atan2(brush.y - holdAY, brush.x - holdAX),
      side: Math.max(-1, Math.min(1, 3 * pose.turn)),
    };
    drawFist(ctx, [holdAX, holdAY], handle, 0, smooth(during(gripA, 0.7, 0.95)) * brush.grown);
  }

  function stepPuffs(seconds: number): void {
    for (const puff of [...puffs, ...trail]) {
      puff.age += seconds;
      puff.vx *= Math.exp(-3 * seconds);
      // Smoke goes up, and petals come down.
      const falls = puff.petal ? 95 : puff.star ? 48 : -12;
      puff.vy = puff.vy * Math.exp(-3 * seconds) + falls * seconds;
      puff.x += puff.vx * seconds;
      puff.y += puff.vy * seconds;
      if (!puff.spark && !puff.petal && !puff.star) puff.size += 7 * size * seconds;
    }
    // Its smoke stays when he takes it, and so do its petals.
    const his = straps ? pose.apart < 1 : !board && (!stand || pose.apart < 1);
    if (his) [puffs, trail] = [[...puffs, ...trail], []];
    puffs = puffs.filter((puff) => puff.age < 1.1);
    trail = trail.filter((puff) => puff.age < 1.1);
  }

  /** They are gone before they get to the edge of the canvas around that spot. */
  function drawPuffs(ctx: CanvasRenderingContext2D, list: readonly Puff[], at: Point): void {
    for (const puff of list) {
      const [aside, below] = [Math.abs(puff.x - at.x), puff.y - at.y];
      const room = Math.min((310 - aside) / 90, (108 - below) / 45, (275 + below) / 90);
      const near = Math.min(1, Math.max(0, room));
      if (puff.petal) {
        // They tumble, so we see them from the side now and then.
        const turned = puff.age * 5 + puff.size * 9;
        ctx.globalAlpha = near * Math.min(1, (1.1 - puff.age) * 2.5);
        ctx.fillStyle = puff.petal;
        ctx.beginPath();
        const thin = puff.size * (0.3 + 0.4 * Math.abs(Math.sin(turned * 1.3)));
        ctx.ellipse(puff.x, puff.y, puff.size, thin, turned, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      if (puff.star) {
        // One twinkles faster than another.
        const twinkles = 0.72 + 0.4 * Math.sin(puff.age * (15 + puff.size * 3) + puff.size * 20);
        ctx.globalAlpha = near * Math.min(1, (1.1 - puff.age) * 3);
        ctx.fillStyle = puff.star;
        traceSparkle(ctx, puff.x, puff.y, puff.size * 1.75 * twinkles);
        ctx.fill();
        continue;
      }
      ctx.globalAlpha = (puff.spark ? 0.95 : 0.45) * near * (1 - puff.age / 1.1);
      ctx.fillStyle = puff.spark ? '#ffb53a' : SMOKE;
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
    get floor() {
      return here;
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
      if (job?.kind !== 'tell') return null;
      return doing === 'point' || (doing === 'dance' && since > 0) ? job.errand : null;
    },
    get busy() {
      if (art) return true;
      // Until he has blown out the candles, as long as he can get there.
      const burns = !!cake?.floor && !cake.blown && cake.age < PATIENT_S;
      return !!cake?.held || job?.kind === 'blow' || burns;
    },
    get cake() {
      if (!cake || cake.held || cake.waits) return null;
      const { x, y, size, floor, flames } = cake;
      const [wide, high] = [baked!.wide * size, baked!.high * size];
      return { ...{ x, y, size, floor, wide, high }, burning: flames.burning };
    },
    lightCake() {
      if (!cake || cake.held) return;
      // He has another go at them, even if he had given up.
      cake.blown = Math.min(cake.blown, RELIGHTS_S.length - 1);
      if (cake.flames.burning === 0) relight(cake);
    },
    get costume() {
      return costume;
    },
    get reachesUp() {
      return (item?.kind === 'hat' && !!item.logo) || !!tossed || (doing === 'jump' && proud);
    },
    get scattered() {
      const between = pose.apart > 0 && pose.apart < 1;
      const flies = hat.state !== 'on' || !!item || !!tossed || !!peel || puffs.length > 0;
      // The cloud with his wish is high above him.
      const inLeaves = dives || pit !== null || leafy || doing === 'toss';
      // A spider comes down from up there, and the smoke is all around him.
      const spooky = doing === 'spider' || doing === 'disguise';
      const lies = doing === 'pounce' || pose.flat > 0.01;
      // What is in his can gets further than that.
      const jumps = doing === 'nuts' || flag.out > 0;
      return flies || between || inLeaves || doing === 'wish' || spooky || lies || jumps;
    },
    get holdsOn() {
      if (doing === 'away') return null;
      if (route && !here) return { key: route.key, x: route.wall?.x ?? route.x };
      if (here) return { key: under, x };
      return plan && { key: plan.key, x };
    },
    leave() {
      if (doing !== 'away') leave();
    },
    catchEgg(from) {
      const { garden } = world;
      if (!garden || !here || (doing !== 'catch' && !isFree())) return null;
      if (doing !== 'catch') {
        turnTo(from, 'catch', 0);
        Object.assign(basket, { count: garden.basket.length, awaits: 0 });
      }
      const spot = aboveHeap(basket.count + basket.awaits);
      const to = {
        x: stopsAt(here) + (facing * HOLDS.ahead + spot.x) * size,
        y: here.y + (spot.y - HOLDS.up) * size,
      };
      const far = Math.hypot(to.x - from.x, to.y - from.y);
      const seconds = CATCHES_S + Math.min(0.8, far * CATCH_PER_PX);
      basket.awaits++;
      Object.assign(basket, { from, since, lands: since + seconds });
      // It may be a bit late.
      lasts = since + seconds + 1;
      return { ...to, seconds, size: IN_BASKET * size, angle: spot.angle };
    },
    watch(at) {
      const landed = marvel !== null && at === null;
      marvel = at;
      if (landed) gasp();
      if (at && doing !== 'marvel' && doing !== 'catch' && isFree()) turnTo(at, 'marvel', 20);
      if (doing === 'away' || !world.garden || y < world.view.top || y > world.view.bottom + 20) {
        return null;
      }
      const before = Math.min(MOST_CHICKS - 1, world.garden.chicks);
      const up = (CHICK_UP + before * CHICK_HIGH * CHICK_SIZE) * size;
      const { angle } = hat;
      return {
        x: hat.x + Math.sin(angle) * up,
        y: hat.y - Math.cos(angle) * up,
        ...{ size: CHICK_SIZE * size, angle },
      };
    },
    get left() {
      const his = (straps || !board) && pose.apart < 1;
      const one = !his && (board ? board.out && board.at : stand);
      return one ? { x: one.x, y: one.y, size: one.size, smokes: trail.length > 0 } : null;
    },

    drawLeft(ctx, outfit) {
      const one = board?.at ?? stand;
      if (!one) return;
      drawPuffs(ctx, trail, one);
      ctx.save();
      if (board && board.ground !== null) {
        ctx.beginPath();
        ctx.rect(one.x - 200, board.ground - 300, 400, 300);
        ctx.clip();
      }
      ctx.translate(one.x, one.y);
      ctx.scale(one.size, one.size);
      drawLeft(ctx, outfit, { ...one, clock: pose.clock });
      ctx.restore();
    },

    drawCake(ctx) {
      if (cake && !cake.held) paintCake(ctx, cake);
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
      sinceLit += seconds;
      without = stand || (straps && !worn) ? without + seconds : 0;
      stepPuffs(seconds);
      stepBoard(seconds);
      if (doing === 'away') {
        const waits = settled < SETTLES_S || (arrived ? since < 0.3 : world.waits);
        if (!waits) enter();
        if (doing === 'away') {
          if (changed) lookAfterCake();
          return stepCake(seconds);
        }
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
        if (world.studio?.pick && here) {
          if (job?.kind === 'tell' && !world.errand && doing === 'walk') endJob();
          if (mayInterrupt()) decide(here);
        }
        if (world.shuffling && !shuffled && here?.loose && mayInterrupt()) startle(here);
      }
      shuffled = world.shuffling ?? false;
      grow(seconds);
      stepRake(seconds);
      stepLamp(seconds);
      const going = act(seconds, here);
      tidyUp();
      mindTurkey(seconds);
      // It may have changed since.
      const now = doing as Doing;
      const off = ['jump', 'climb', 'hang', 'hoist', 'fall', 'fly', 'ride', 'away'].includes(now);
      if (here && !off) move(going, seconds, here);
      stepCake(seconds);
      moveEgg(seconds);
      adjust(seconds);
      carryItem(seconds);
      blowScarf(seconds);
      swingStrap(seconds);
      putFeetDown(seconds);
      stepHat(seconds, here);
      swingTip(seconds);
      if (pranks) {
        turnPropeller(seconds);
        stepPeel(seconds);
        stepFlag(seconds);
      }
      flyHat(seconds);
    },

    draw(ctx, outfit, sprays) {
      if (doing === 'away') return;
      drawPuffs(ctx, puffs, { x, y });
      if (peel?.at === 'lies') paintPeel(ctx);
      if (comesOut() > 0) drawHeldHat(ctx);
      const at = { x: x - pose.turn * pose.recoil * 3 * size, y };
      ctx.save();
      if (pit && pose.buried > 0) {
        // The rest of him is in there somewhere.
        ctx.beginPath();
        ctx.rect(x - 200, pit.y - 300, 400, 300);
        ctx.clip();
      }
      ctx.translate(at.x, at.y);
      ctx.scale(size, size);
      const { angle, flop, bob, state } = hat;
      const where = { x: (hat.x - at.x) / size, y: (hat.y - at.y) / size };
      const [front, back] = soles.map(({ color, left }) => (left > 0 ? color : null));
      const one = cake?.held ? cake : egg;
      const drawIt = () => {
        ctx.save();
        ctx.scale(1 / size, 1 / size);
        ctx.translate(-at.x, -at.y);
        if (cake?.held) paintCake(ctx, cake);
        else if (egg) paintEgg(ctx, egg);
        else if (hugs) world.turkey!.draw(ctx);
        else paintBasket(ctx);
        ctx.restore();
      };
      const sack = doing === 'feed' ? bagAt(since) : null;
      const sackHidden = since < 0.13;
      /** One of his hands goes into it, between its inside and its front. */
      const drawSack = (part: 'inside' | 'front' | 'all') => {
        const { x: ahead, y: up, angle: turned, grown } = sack!;
        const spot = onHim([ahead, up]);
        const near = [pose.holdBX, pose.holdBY] as const;
        if (part === 'front' && hasHandful(since)) {
          drawHandful(ctx, { x: near[0], y: near[1] });
          const cupped = { angle: facing > 0 ? 0 : Math.PI, side: -facing, thick: 1.2 };
          drawFist(ctx, near, cupped, 0, 1);
        }
        ctx.save();
        ctx.translate((spot.x - at.x) / size, (spot.y - at.y) / size);
        ctx.rotate((turned + pose.lean) * pose.turn + pose.bend);
        ctx.scale(facing * grown, grown);
        if (part !== 'front') drawBagInside(ctx, 1);
        if (part !== 'inside') drawBagFront(ctx);
        ctx.restore();
        if (part !== 'front') return;
        const tilts = (turned + pose.lean) * pose.turn;
        const rim = { angle: tilts, side: 1 };
        ctx.fillStyle = SKIN;
        circle(ctx, pose.holdAX, pose.holdAY, 2.8);
        drawFist(ctx, [pose.holdAX, pose.holdAY], rim, 0, smooth(during(since, 0.2, 0.45)));
        // And on its side, to throw it.
        const edge = { angle: tilts - Math.PI / 2, side: facing, thick: 2 };
        drawFist(ctx, near, edge, 0, smooth(during(since, 2.68, 2.9)));
      };
      if (sack && sackHidden) drawSack('all');
      const chicks = Math.min(MOST_CHICKS, world.garden?.chicks ?? 0);
      const hugs = doing === 'hug' && world.turkey?.doing === 'held';
      const has = one !== null || basket.out > 0 || hugs;
      // He takes it out from behind his back, and the cake stays there until all of it is past him.
      const hidden =
        one && one === cake
          ? cake.age < 0.6 && Math.abs(cake.x - at.x) < (baked!.wide + 6.5) * cake.size
          : one
            ? one.age < 0.22
            : !hugs && basket.out < 0.42;
      if (has && hidden) drawIt();
      const carries = has && !hidden;
      const bit = item && item.kind !== 'hat' ? item : null;
      const drawBit = () => {
        ctx.save();
        ctx.scale(1 / size, 1 / size);
        ctx.translate(-at.x, -at.y);
        drawShape(ctx, bit!);
        ctx.restore();
      };
      const holdsRake = rake.out > 0.02;
      const lit = lamp.out > 0.02;
      const putLamp = () => drawLantern(ctx, lampNow(), pose.clock, smooth(lamp.out), spooks);
      if (lit && sprays) sprayLight(ctx, lampNow(), smooth(lamp.out));
      if (lit && lamp.down > 0.6) putLamp();
      /** It is on the canvas behind him, too, but one of his legs is on its other side. */
      const broom = () => {
        const one = board!.at;
        ctx.save();
        ctx.scale(1 / size, 1 / size);
        ctx.translate(one.x - at.x, one.y - at.y);
        ctx.scale(one.size, one.size);
        drawLeft(ctx, outfit, { ...one, clock: pose.clock });
        ctx.restore();
      };
      const leaf = onHat;
      const onTheWay = gripsOnTheWay();
      const stars = thrown ? starsAt(sinceStep()) : slipStars(sinceSlip());
      const circling = (front: boolean) => {
        if (stars < 0.03) return;
        const head = onHim([0, -80]);
        ctx.save();
        ctx.translate((head.x - at.x) / size, (head.y - at.y) / size);
        drawStars(ctx, since, stars, front);
        ctx.restore();
      };
      circling(false);
      drawMan(
        ctx,
        outfit,
        pose,
        { ...where, angle, flop, bob, spin: propeller, worn: state === 'on' },
        {
          soles: [front ?? null, back ?? null],
          ...(carries && { carries: drawIt }),
          ...(sack && !sackHidden && { carries: () => drawSack('inside') }),
          ...(holdsRake && {
            // Over his shoulder it is behind him, and in front of him once all of it is.
            [rake.works > 0.55 ? 'carries' : 'behind']: () => {
              const now = rakeNow();
              drawRake(ctx, now, now.turn, smooth(rake.out));
            },
            grips: gripsOnRake(),
          }),
          ...(cake?.held && { grips: gripsOnCake(), under: true }),
          ...(!cake?.held && egg && { grips: gripsOnEgg() }),
          ...(doing === 'catch' && { grips: gripsOnBasket() }),
          ...((doing === 'putdown' || doing === 'takeup') && { grips: gripsOnTube() }),
          ...((doing === 'strap' || doing === 'unstrap') && { grips: gripsOnPack() }),
          ...{ clasped: smooth(during(folded, 0.3, 1)), bare },
          ...(onTheWay && { grips: onTheWay }),
          ...(bit && { carries: drawBit }),
          ...(item && { grips: gripOnItem()! }),
          past: comesOut(),
          ...(doing === 'greet' && { grips: [{ angle: hat.angle, side: -1, thick: 2.2 }, null] }),
          ...(pose.astride > 0.02 && { between: broom, grips: gripsOnBroom() }),
          ...(lit && lamp.down <= 0.6 && { hangs: putLamp }),
          ...(lit && lamp.down < 1 && { grips: [null, gripOnLamp()] as const }),
          ...(doing === 'pounce' && {
            mouth: () => drawMouthful(ctx, since, facing),
          }),
          ...(flag.out > 0 && {
            barrel: (angle: number) =>
              drawBang(ctx, { text: flag.text, out: flag.out, time: pose.clock }, angle),
          }),
          ...(doing === 'fly' && pranks && { grips: ON_BRIM }),
          ...(doing === 'cushion' &&
            isBehindHim(since) && { behind: () => drawCushion(ctx, since) }),
          ...(doing === 'disguised' && {
            mouth: () => drawWornGlasses(ctx, since, pose.turn),
          }),
          ...(peel?.at === 'on' && {
            rider: () => {
              ctx.translate(0, -13.4 - 5 * bob);
              // It goes round with the propeller.
              ctx.scale(1 - 0.4 * Math.abs(Math.sin(propeller.angle)) * propeller.blur, 1);
              drawPeel(ctx, 1);
            },
          }),
          ...(leaf && {
            rider: () => {
              ctx.translate(3.5, -8.6 - 3 * bob);
              ctx.rotate(0.5);
              ctx.scale(6.4, 5.2);
              drawLeaf(ctx, leaf.kind, leaf.tint);
            },
          }),
          ...(chicks > 0 && {
            rider: () => {
              ctx.translate(0, -CHICK_UP - 4.6 * bob);
              ctx.scale(CHICK_SIZE * (1 - 0.3 * bob), CHICK_SIZE * (1 + 0.5 * bob));
              for (let i = 0; i < chicks; i++) {
                drawChick(ctx, pose.clock + 1.3 * i, Math.min(1, Math.abs(bob) * 3.2));
                ctx.translate(0, -CHICK_HIGH);
              }
            },
          }),
        },
      );
      circling(true);
      if (sack && !sackHidden) drawSack('front');
      const { draw } = GAMES[toy.play];
      if (draw && toy.grown > 0.03) {
        const drop = dropOf(pose);
        ctx.save();
        ctx.translate(0, drop);
        const held = [
          { x: pose.holdAX, y: pose.holdAY - drop },
          { x: pose.holdBX, y: pose.holdBY - drop },
        ] as const;
        draw(ctx, toy.time, held, toy.grown, { winter: outfit.scarf !== null, egg: dyes });
        ctx.restore();
        if (toy.play === 'haunt') {
          ctx.save();
          ctx.translate(0, drop);
          drawHatOnSheet(ctx, toy.time, () => {
            ctx.translate(where.x, where.y - drop);
            ctx.rotate(angle);
            drawHat(ctx, outfit, flop, pose.turn, bob);
          });
          ctx.restore();
        }
      }
      drawTools(ctx);
      if (doing === 'kindle' && pose.gripA > 0.6 && since < LIT_AT + 0.1) {
        const hand = { x: pose.holdAX, y: pose.holdAY };
        drawMatch(ctx, hand, facing, since);
        const closed = smooth(during(pose.gripA, 0.6, 0.9));
        drawFist(ctx, [hand.x, hand.y], gripOnMatch(facing, since), 0, closed);
      }
      if (lit && !sprays) {
        const around = { room: REACH.side - 1, below: REACH.down - 1, ground: lamp.floor };
        drawLight(ctx, lampNow(), pose.clock, smooth(lamp.out), around);
      }
      ctx.restore();
      drawWish(ctx);
      drawBreath(ctx);
      drawWhistle(ctx);
      drawTossed(ctx);
      if (peel && peel.at !== 'lies' && peel.at !== 'on') {
        paintPeel(ctx);
        if (peel.at === 'hand') holdPeel(ctx);
      }
      if (item?.kind === 'hat' && comesOut() === 0) drawHeldHat(ctx);
    },
  };
}
