/**
 * The man with the fireworks: on New Year's Day and the Fourth of July he is at
 * the very bottom of the page with a launcher, and waves when he comes into
 * view. After that he makes up his own mind, differently for everyone: he
 * wanders, runs until he trips, jumps on and off the words there, dances, looks
 * around, and fires real rockets, which go off anywhere on the visible page (see
 * fireworks.ts). The words give way under his feet (see letters.ts).
 * Now and then a shot knocks his hat off, and he has to go and get it.
 *
 * Positions are relative to the lower left corner of where he can go, so
 * everything above the bottom of the page has a negative y.
 */

import type { FireworksScene, Occasion, Point } from './fireworks.ts';
import { angleOfFire } from './fireworks.ts';
import type { Outfit, Pose } from './showmanLooks.ts';
import type { Ground, Letter } from './letters.ts';
import { createLetters } from './letters.ts';
import {
  circle,
  drawMan,
  dropOf,
  footOf,
  HAT_Y,
  headTop,
  launcherAt,
  OUTFITS,
} from './showmanLooks.ts';

export type Doing =
  'wave' | 'walk' | 'stumble' | 'jump' | 'aim' | 'look' | 'dance' | 'fetch' | 'pick';

/** Something he can walk on. */
export interface Floor {
  left: number;
  right: number;
  y: number;
  /** What it is made of, if it isn't flat and solid. */
  ground?: Ground;
}

interface Puff extends Point {
  vx: number;
  vy: number;
  size: number;
  age: number;
}

interface Hat extends Point {
  angle: number;
  /** On his head, on its way down, on the floor, or in his hand on its way back. */
  state: 'on' | 'falling' | 'lying' | 'carried';
}

export interface Showman {
  readonly x: number;
  readonly y: number;
  readonly doing: Doing;
  /** Which way he faces: 1 is right. */
  readonly facing: number;
  readonly pose: Readonly<Pose>;
  readonly hat: Readonly<Hat>;
  /** Someone has just scrolled down to him. */
  greet(): void;
  /** Go on with it, on these floors. He may fire if there is something to aim at. */
  step(seconds: number, floors: readonly Floor[], findTarget: (() => Point) | null): void;
  draw(ctx: CanvasRenderingContext2D, outfit: Outfit): void;
}

/** How fast he walks at most, and from when he may trip. */
const PACE = 72;
const TOO_FAST = 118;
/** How often he trips, per second at that speed, and when he lands on something wobbly. */
const TRIPS = 0.55;
const WOBBLES = 0.25;
/** How fast he gets up to his pace, and slows down again, per second. */
const SPEED_UP = 300;
const SLOW_DOWN = 170;
const TURN_S = 0.38;
const WAVE_S = 2.6;
/** He never goes longer than this without firing. */
const RESTLESS_S = 5;
const RELOAD_S = 0.5;
/** How he carries the launcher, in radians above level. */
const CARRY = 0.55;
/** He doesn't aim at anything closer to him sideways than this. */
const NEAREST = 90;
/** He bends his knees before a jump, and again when he lands. */
const CROUCH_S = 0.17;
const JUMP_S = 0.62;
/** How far above the higher floor he gets. */
const JUMP_ABOVE = 24;
/** How long a rocket flies: this, and longer the further it goes. */
const FLIGHT_S = 0.75;
const FLIGHT_PER_PX = 1 / 1100;
/** How often a shot knocks his hat off, and how it falls. */
const HAT_LOST = 0.17;
const HAT_GRAVITY = 420;
const HAT_THROW = 130;
/** Bending down for it, and putting it back on. */
const BEND_S = 0.45;
const PUT_ON_S = 0.6;

const ease = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);

/** Something that gets where it has to be with a smooth start and stop. */
function createSpring(at: number, stiffness: number) {
  let speed = 0;
  return {
    at,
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

export function createShowman(
  fire: (from: Point, to: Point, seconds: number) => void,
  random: () => number = Math.random,
): Showman {
  let x = 0;
  let y = 0;
  let floor = -1;
  let facing = 1;
  let doing: Doing = 'walk';
  /** Seconds he has been doing it, and how long he means to. */
  let since = 0;
  let lasts = 0;
  let sinceShot = 0;
  /** Where he is off to, and how fast. */
  let goal = { floor: 0, x: 0 };
  let pace = PACE;
  let jump = { from: { x: 0, y: 0 }, to: { x: 0, y: 0 } };
  /** Along the floor, per second. */
  let speed = 0;
  /** 0 when he is turned to the right, half a turn when to the left. */
  let yaw = 0;
  /** Seconds since he came down. */
  let landed = 1;
  let shots = 0;
  let target: Point = { x: 0, y: 0 };
  /** How he held the launcher at the last shot. */
  let shotLift = CARRY;
  /** How much of a shout is left. */
  let shout = 0;
  /** A look that crosses his face for a moment, and when the next one comes. */
  let whim: Partial<Face> = {};
  let whimLeft = 0;
  let nextWhim = 2;
  let nextBlink = 1;
  /** How fast his scarf swings, and the wind that blows it now and then. */
  const swing = { near: 0, far: 0 };
  let gust = { wind: 0, left: 0, next: 2 };
  let puffs: Puff[] = [];
  let greeted = false;
  const pose: Pose = {
    turn: 1,
    stride: 0,
    walking: 0,
    lift: CARRY,
    shoulder: 0,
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
    lean: 0,
    flail: 0,
    scarf: 0.5,
    scarfTip: 0.4,
    sink: 0,
    frontFoot: 0,
    backFoot: 0,
    open: 0,
    wide: 1,
    smile: 1,
    clock: 0,
  };
  const springs = {
    lift: createSpring(CARRY, 14),
    shoulder: createSpring(0, 16),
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
  const hat: Hat = { x: 0, y: 0, angle: 0, state: 'on' };
  /** How far it is above his head, how fast it moves, and how long it has been falling. */
  let hatMoves = { up: 0, vx: 0, vy: 0, lean: 0, time: 0 };
  let hatFrom: Point = { x: 0, y: 0 };

  const between = (low: number, high: number) => low + random() * (high - low);
  const within = (at: number, { left, right }: Floor) => Math.min(right, Math.max(left, at));
  /** What he likes doing is different for everyone. */
  const likes = {
    fire: between(5.5, 9),
    walk: between(1.5, 3.5),
    run: between(0.8, 2.5),
    cross: between(1, 3.5),
    hop: between(0.3, 1.5),
    dance: between(0.3, 1.5),
    look: between(0.4, 1.5),
    wave: between(0.2, 0.8),
  };
  type Idea = keyof typeof likes;
  let lastIdea: Idea = 'wave';
  /** How many more hops on the spot. */
  let hops = 0;

  function begin(next: Doing, seconds = 0): void {
    doing = next;
    since = 0;
    lasts = seconds;
  }

  /** What to do next? Anything but the same again. */
  function decide(floors: readonly Floor[], findTarget: (() => Point) | null): void {
    if (hat.state === 'falling') return begin('look', 0.2);
    if (hat.state === 'lying') return begin('fetch');
    const ideas = (Object.keys(likes) as Idea[]).filter(
      (idea) =>
        idea !== lastIdea &&
        (idea !== 'fire' || findTarget !== null) &&
        (idea !== 'cross' || floors.length > 1),
    );
    const here = floors[floor]!;
    // On something bouncy he likes to jump up and down.
    const appeal = (idea: Idea) => likes[idea] * (idea === 'hop' && here.ground ? 3 : 1);
    let left = random() * ideas.reduce((sum, idea) => sum + appeal(idea), 0);
    let idea = ideas.find((one) => (left -= appeal(one)) <= 0) ?? 'walk';
    if (findTarget && sinceShot > RESTLESS_S) idea = 'fire';
    lastIdea = idea;
    pace = PACE * between(0.65, 1);
    if (idea === 'fire') {
      shots = 2 + Math.floor(random() * 5);
      takeAim(findTarget!);
    } else if (idea === 'walk' || idea === 'run') {
      const [near, far] = idea === 'walk' ? [60, 330] : [180, 600];
      let to = within(x + between(near, far) * (random() < 0.5 ? -1 : 1), here);
      // The other way, if this one leads straight into the end.
      if (Math.abs(to - x) < near) to = within(2 * x - to + Math.sign(x - to) * near, here);
      goal = { floor, x: to };
      if (idea === 'run') pace = PACE * between(1.75, 2.3);
      begin('walk', between(2, 7));
    } else if (idea === 'cross') {
      const next = (floor + 1) % floors.length;
      goal = { floor: next, x: between(floors[next]!.left, floors[next]!.right) };
      begin('walk', between(2, 7));
    } else if (idea === 'hop') {
      hops = here.ground ? Math.floor(between(1, 5)) : Math.floor(between(0, 2));
      hop(here);
    } else if (idea === 'dance') begin('dance', between(1.6, 3.2));
    else if (idea === 'look') {
      if (random() < 0.6) facing = -facing;
      begin('look', between(0.8, 2.2));
    } else begin('wave', between(1.4, WAVE_S));
  }

  function hop(here: Floor): void {
    goal = { floor, x: within(x + between(-30, 30), here) };
    jumpTo({ x: goal.x, y: here.y });
  }

  function jumpTo(to: Point): void {
    jump = { from: { x, y }, to };
    if (Math.abs(to.x - x) > 3) facing = to.x < x ? -1 : 1;
    speed = 0;
    begin('jump');
  }

  /** Where rockets come out. */
  function muzzle(lift: number): Point {
    const { front } = launcherAt(lift, 0, 1);
    return { x: x + facing * front.x, y: y + dropOf(pose) + front.y };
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
    if (Math.abs(target.x - x) < NEAREST) target.x = x + facing * NEAREST;
    begin('aim', between(0.45, 1));
  }

  /** Whether he is turned the right way, with the launcher on his shoulder and pointed. */
  const ready = () =>
    pose.turn === facing &&
    pose.shoulder > 0.985 &&
    Math.abs(pose.lean) < 0.01 &&
    Math.abs(pose.lift - aimed()) < 0.02;

  /** How fast to go to get to that spot and stop there, or null once he is there. */
  function towards(to: number): number | null {
    const left = to - x;
    if (Math.abs(left) < 0.5) return null;
    if (Math.abs(left) > 3) facing = Math.sign(left);
    // He turns around first.
    const turned = Math.max(0, pose.turn * facing);
    return Math.sign(left) * Math.min(pace * turned, Math.sqrt(2 * SLOW_DOWN * Math.abs(left)));
  }

  /** Gradually get to this speed, and go there. */
  function move(wanted: number, seconds: number, here: Floor): void {
    const change = SPEED_UP * seconds;
    speed += Math.min(change, Math.max(-change, wanted - speed));
    const next = within(x + speed * seconds, here);
    // Longer steps when he runs.
    pose.stride += Math.abs(next - x) / (10 + Math.max(0, Math.abs(speed) - PACE) * 0.08);
    x = next;
  }

  function shoot(here: Floor): void {
    const lift = aimed();
    springs.lift.at = lift;
    shotLift = lift;
    const from = muzzle(lift);
    fire(from, target, FLIGHT_S + Math.hypot(target.x - from.x, target.y - from.y) * FLIGHT_PER_PX);
    pose.flash = 1;
    shout = 1;
    sinceShot = 0;
    shots -= 1;
    if (hat.state === 'on') {
      if (random() < HAT_LOST) loseHat(here);
      else hatMoves = { ...hatMoves, vy: -between(75, 125), lean: between(-0.35, 0.35) };
    }
    for (let i = 0; i < 9; i++) {
      puffs.push({
        ...from,
        vx: facing * Math.cos(lift) * between(10, 60) + between(-16, 16),
        vy: -Math.sin(lift) * between(10, 60) + between(-14, 6),
        size: between(2, 4.5),
        age: 0,
      });
    }
  }

  /** Off it goes, backwards if there is room, to come down on this floor. */
  function loseHat(here: Floor): void {
    shots = 0;
    const far = between(35, 80);
    const behind = x - facing * far;
    const spot = within(behind, here) === behind ? behind : within(x + facing * far, here);
    const time = fallTime(hatMoves.up);
    hat.state = 'falling';
    hatMoves = { up: 0, vx: (spot - hat.x) / (time * 1.2), vy: -HAT_THROW, lean: 0, time: 0 };
    hatFrom = { x: hat.x, y: hat.y };
  }

  /** How long the hat takes to reach the floor. */
  const fallTime = (up: number) =>
    (HAT_THROW + Math.sqrt(HAT_THROW ** 2 + 2 * HAT_GRAVITY * (up - HAT_Y))) / HAT_GRAVITY;

  const heightOf = (on: Floor, at: number) => on.ground?.heightAt(at) ?? on.y;

  function stepHat(seconds: number, here: Floor): void {
    const top = headTop(pose);
    const head = { x: x - pose.turn * pose.recoil * 3 + top.x, y: y + top.y };
    const surface = heightOf(here, hat.x);
    const moves = hatMoves;
    if (hat.state === 'on') {
      if (moves.vy < 0 || moves.up > 0) {
        moves.vy += HAT_GRAVITY * seconds;
        moves.up = Math.max(0, moves.up - moves.vy * seconds);
        if (moves.up === 0) moves.vy = 0;
      }
      hat.x = head.x;
      hat.y = head.y - moves.up;
      hat.angle = top.angle + moves.lean * Math.min(1, moves.up / 12);
    } else if (hat.state === 'falling') {
      moves.time += seconds;
      moves.vy += HAT_GRAVITY * seconds;
      hat.x = within(hat.x + moves.vx * seconds, here);
      hat.y += moves.vy * seconds;
      // Once around, to come down the right way up.
      const down = fallTime(y - hatFrom.y + HAT_Y);
      hat.angle = Math.sign(moves.vx) * Math.PI * 2 * Math.min(1, moves.time / down);
      if (hat.y < surface) return;
      hat.y = surface;
      hat.angle = 0;
      // It bounces once.
      if (moves.vy > 150) {
        moves.vy *= -0.35;
        moves.vx *= 0.4;
        moves.time = down;
      } else hat.state = 'lying';
    } else if (hat.state === 'lying') {
      hat.x = within(hat.x, here);
      hat.y = surface;
    } else {
      const part = Math.min(1, (since - BEND_S) / PUT_ON_S);
      const done = part * part * (3 - 2 * part);
      // Up past his far side, so that it doesn't cover his face.
      const by = { x: x - facing * 26, y: y - 42 };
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

  /** He loses his balance, and catches himself just in time. */
  function trip(): void {
    hops = 0;
    begin('stumble', between(1, 1.5));
  }

  function leap(floors: readonly Floor[]): void {
    const done = Math.min(1, Math.max(0, since - CROUCH_S) / JUMP_S);
    const { from, to } = jump;
    x = from.x + (to.x - from.x) * done;
    // An arc through both floors that peaks above the higher one.
    const peak = Math.min(from.y, to.y) - JUMP_ABOVE;
    const [up, down] = [Math.sqrt(from.y - peak), Math.sqrt(to.y - peak)];
    y = peak + ((up + down) * done - up) ** 2;
    pose.tuck = Math.sin(done * Math.PI);
    if (done < 1) return;
    floor = goal.floor;
    y = floors[floor]!.y;
    pose.tuck = 0;
    landed = 0;
    if (hat.state === 'on') hatMoves = { ...hatMoves, vy: -55, lean: between(-0.2, 0.2) };
    // He runs on out of the jump, if there is room for it.
    const room = Math.sqrt(2 * SLOW_DOWN * Math.abs(goal.x - x));
    speed = Math.sign(to.x - from.x) * Math.min(Math.abs(to.x - from.x) / JUMP_S, room);
    if (hops > 0 && from.y === to.y) {
      hops -= 1;
      hop(floors[floor]!);
    } else if (floors[floor]!.ground && random() < WOBBLES) trip();
    else begin('walk', between(2, 7));
  }

  /** What his face should look like, with whatever he is doing. */
  function face(): Face {
    const { clock } = pose;
    const talk = Math.max(0, Math.sin(clock * 13) * 0.6 + Math.sin(clock * 7.3) * 0.4);
    const calm: Face = {
      ...{ look: 0.6 * facing, gaze: 0, eyes: 1, wink: 0, brows: 0, frown: 0, quirk: 0 },
      ...{ open: 0, wide: 1, smile: 1 },
    };
    const shocked = { eyes: 1.35, brows: 1, frown: -1, open: 0.8, wide: 0.65, smile: -0.5 };
    if (hat.state === 'falling' || doing === 'fetch') {
      // He can't keep his eyes off it.
      const [dx, dy] = [hat.x - x, y - 65 - hat.y];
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
    if (nextWhim < 0) {
      whim = WHIMS[Math.floor(random() * WHIMS.length)]!;
      whimLeft = between(0.6, 1.6);
      nextWhim = whimLeft + between(0.8, 3.5);
    }
    nextBlink -= seconds;
    if (nextBlink < 0) nextBlink = random() < 0.2 ? 0.3 : between(1.5, 4.5);
    // Shut and open again, in the last bit before the next one is due.
    pose.blink = Math.max(0, 1 - Math.abs(nextBlink - BLINK_S / 2) / (BLINK_S / 2));
  }

  /** Bring how he looks closer to what he is doing. */
  function adjust(seconds: number): void {
    const turning = (Math.PI / TURN_S) * seconds;
    const side = facing > 0 ? 0 : Math.PI;
    // The launcher has to come off his shoulder before he can turn around with it.
    if (pose.shoulder < 0.05) yaw += Math.min(turning, Math.max(-turning, side - yaw));
    pose.turn = Math.cos(yaw);
    pose.clock += seconds;
    pose.flash *= Math.exp(-9 * seconds);
    shout *= Math.exp(-3.5 * seconds);
    pose.walking += (Math.min(1.45, Math.abs(speed) / PACE) - pose.walking) * ease(18, seconds);
    landed += seconds;
    // He keeps the launcher up for a moment after the last shot.
    const firing = shots > 0 ? aimed() : shotLift;
    const beat = Math.abs(Math.sin(since * 6.5));
    let [lift, bent] = [CARRY, 0];
    if (doing === 'aim') lift = firing;
    else if (doing === 'wave') lift = 1.1;
    else if (doing === 'dance') [lift, bent] = [0.5 + 0.7 * beat, 0.9 * (1 - beat)];
    else if (doing === 'pick' && since < BEND_S) bent = 1.9;
    if ((doing === 'jump' && since < CROUCH_S) || landed < 0.1) bent = 1;
    // He leans into a run. When he trips he goes far forward, then back, then settles.
    let lean = Math.max(0, Math.abs(speed) / PACE - 0.9) * 0.16;
    if (doing === 'stumble') {
      const part = since / lasts;
      lean = 0.75 * Math.cos(part * Math.PI * 2.6) * (1 - part) ** 1.2;
      bent = 0.5 * (1 - part);
    }
    const up = doing === 'aim' && pose.turn === facing;
    wonder(seconds);
    const goals = {
      lift,
      shoulder: Number(up),
      recoil: pose.flash,
      wave: Number(doing === 'wave'),
      reach: Number(doing === 'pick'),
      crouch: bent,
      lean,
      flail: Number(doing === 'stumble' && since < lasts * 0.75),
      ...face(),
    };
    for (const name of Object.keys(goals) as (keyof typeof goals)[]) {
      pose[name] = springs[name].step(goals[name], seconds);
    }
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
    const airborne = doing === 'jump' && since > CROUCH_S ? (since - CROUCH_S) / JUMP_S - 0.35 : 0;
    const wind = (speed * facing) / PACE + blast + airborne * 1.8 + (gust.left > 0 ? gust.wind : 0);
    // The harder it blows, the more it flutters.
    const flutter = 0.06 + 0.16 * Math.min(2, Math.abs(wind));
    const rest = 0.35 + 1.25 * Math.tanh(wind * 0.8);
    const { clock } = pose;
    const near = rest + Math.sin(clock * 9) * flutter;
    const far = pose.scarf + Math.sin(clock * 12.5 + 1) * flutter * 2;
    swing.near += ((near - pose.scarf) * 95 - swing.near * 6) * seconds;
    swing.far += ((far - pose.scarfTip) * 130 - swing.far * 7) * seconds;
    pose.scarf += swing.near * seconds;
    pose.scarfTip += swing.far * seconds;
  }

  /** Put his feet on what he walks on, and his weight on it. */
  function stand(seconds: number, here: Floor): void {
    const { ground } = here;
    const [front, back] = [footOf(pose, true), footOf(pose, false)];
    const inAir = doing === 'jump' && since >= CROUCH_S;
    const under = (foot: { x: number }) => (ground && !inAir ? ground.heightAt(x + foot.x) - y : 0);
    const [frontAt, backAt] = [under(front), under(back)];
    pose.frontFoot = springs.frontFoot.step(frontAt, seconds);
    pose.backFoot = springs.backFoot.step(backAt, seconds);
    pose.sink = springs.sink.step((frontAt + backAt) / 2, seconds);
    if (!ground || inAir) return;
    // More of it when he lands or bends his knees, and on the foot that is down.
    const weight = 1 + 1.1 * pose.crouch + 3.5 * Math.exp(-landed * 13);
    const ahead = (1 - Math.cos(pose.stride) * Math.min(1, pose.walking)) / 2;
    ground.press(x + front.x, weight * ahead);
    ground.press(x + back.x, weight * (1 - ahead));
  }

  /** Go on with whatever he is doing. Gives the speed at which he wants to walk. */
  function act(
    seconds: number,
    floors: readonly Floor[],
    findTarget: (() => Point) | null,
  ): number {
    const here = floors[floor]!;
    if (doing === 'jump') leap(floors);
    else if (doing === 'walk') {
      const there = floors[goal.floor]!;
      // To another floor by way of the end of this one that is nearest to it.
      const way = here === there ? goal.x : within((there.left + there.right) / 2, here);
      const wanted = towards(way);
      if (wanted === null) {
        if (here === there) decide(floors, findTarget);
        else {
          const land = within(x, there) + Math.sign(goal.x - x) * 14;
          jumpTo({ x: within(land, there), y: there.y });
        }
      } else if (since > lasts) decide(floors, findTarget);
      else if (Math.abs(speed) > TOO_FAST && random() < TRIPS * seconds) trip();
      else return wanted;
    } else if (doing === 'stumble') {
      if (since > lasts) decide(floors, findTarget);
      // A few more steps, but not off the end.
      const end = Math.abs((speed < 0 ? here.left : here.right) - x);
      const left = Math.abs(speed) * Math.exp(-2.6 * seconds);
      return Math.sign(speed) * Math.min(left, Math.sqrt(2 * SLOW_DOWN * end));
    } else if (doing === 'fetch') {
      if (hat.state !== 'lying') decide(floors, findTarget);
      else {
        // He stops with the hat right in front of him.
        const side = hat.x < x ? -1 : 1;
        const wanted = towards(within(hat.x - side * 13, here));
        if (wanted !== null) return wanted;
        facing = side;
        if (pose.turn === facing) begin('pick');
      }
    } else if (doing === 'pick') {
      if (hat.state === 'lying' && since >= BEND_S) {
        hat.state = 'carried';
        hatFrom = { x: hat.x, y: hat.y };
      } else if (since > BEND_S + PUT_ON_S + 0.25) decide(floors, findTarget);
    } else if (doing === 'aim' && shots > 0 && findTarget) {
      if (since > lasts && ready()) {
        shoot(here);
        if (shots > 0) takeAim(findTarget, true);
        else begin('aim', RELOAD_S);
      }
    } else {
      if (doing === 'dance' && Math.floor(since / 0.95) % 2 !== Number(facing < 0)) {
        if (since < lasts - 0.4) facing = -facing;
      }
      if (since > lasts) decide(floors, findTarget);
    }
    return 0;
  }

  return {
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get doing() {
      return doing;
    },
    get facing() {
      return facing;
    },
    pose,
    hat,

    greet() {
      greeted = true;
    },

    step(seconds, floors, findTarget) {
      if (floors.length === 0) return;
      if (floor < 0) {
        floor = Math.floor(random() * floors.length);
        x = between(floors[floor]!.left, floors[floor]!.right);
        facing = random() < 0.5 ? -1 : 1;
        yaw = facing > 0 ? 0 : Math.PI;
        goal = { floor, x };
      }
      since += seconds;
      if (findTarget) sinceShot += seconds;
      if (doing !== 'jump') {
        // The page may have changed size since.
        if (floor >= floors.length || goal.floor >= floors.length) {
          floor = floors.length - 1;
          goal = { floor, x };
        }
        x = within(x, floors[floor]!);
        y = floors[floor]!.y;
        goal.x = within(goal.x, floors[goal.floor]!);
        if (greeted && doing !== 'pick') {
          greeted = false;
          lastIdea = 'wave';
          begin('wave', WAVE_S);
        }
      } else if (!floors[goal.floor]) goal = { floor: 0, x };

      const wanted = act(seconds, floors, findTarget);
      if (doing !== 'jump') move(wanted, seconds, floors[floor]!);
      adjust(seconds);
      blowScarf(seconds);
      stand(seconds, floors[floor]!);
      stepHat(seconds, floors[floor]!);

      for (const puff of puffs) {
        puff.age += seconds;
        puff.vx *= Math.exp(-3 * seconds);
        puff.vy = puff.vy * Math.exp(-3 * seconds) - 12 * seconds;
        puff.x += puff.vx * seconds;
        puff.y += puff.vy * seconds;
        puff.size += 7 * seconds;
      }
      puffs = puffs.filter((puff) => puff.age < 1.1);
    },

    draw(ctx, outfit) {
      for (const puff of puffs) {
        ctx.globalAlpha = 0.45 * (1 - puff.age / 1.1);
        ctx.fillStyle = '#aab2bd';
        circle(ctx, puff.x, puff.y, puff.size);
      }
      ctx.globalAlpha = 1;
      const at = { x: x - pose.turn * pose.recoil * 3, y };
      ctx.save();
      ctx.translate(at.x, at.y);
      drawMan(ctx, outfit, pose, { x: hat.x - at.x, y: hat.y - at.y, angle: hat.angle });
      ctx.restore();
    },
  };
}

export interface ShowmanScene {
  refreshTheme(): void;
  destroy(): void;
}

/** How big he is drawn. */
const SIZE = 1.45;
/** What the fireworks go off behind, on the home page and on an app's own page. */
const PANELS = '.card, .section, .forecast, .site-header';
/** After a pause (hidden tab, slow frame) he goes on, not jumps. */
const MAX_STEP_S = 0.05;
/** He waves again to someone who was away for this long. */
const AWAY_S = 1.5;
/** He keeps this far from the ends of a floor. */
const TOES = 12;
/** Ground narrower than this, next to the words, isn't worth jumping down to. */
const MIN_GROUND = 150;

/**
 * What he can walk on, in px from the lower left corner of `area`: the words of
 * the footer, and the bottom of the page next to them.
 */
export function findFloors(
  area: DOMRect,
  words: readonly DOMRect[],
  links: readonly DOMRect[],
  content: DOMRect,
): Floor[] {
  const floors: Floor[] = [];
  const ends = (rects: readonly DOMRect[]) => Math.max(...rects.map((rect) => rect.right));
  let left = content.left;
  if (words.length > 0) {
    const top = Math.min(...words.map((rect) => rect.top));
    floors.push({
      left: Math.min(...words.map((rect) => rect.left)) - area.left + TOES,
      right: ends(words) - area.left - TOES,
      y: top - area.bottom,
    });
    left = ends([...words, ...links]) + 30;
  }
  if (content.right - left >= MIN_GROUND || floors.length === 0) {
    floors.push({ left: left - area.left + TOES, right: content.right - area.left - TOES, y: -3 });
  }
  return floors;
}

/** Where the shape of each letter is on the page. They are all on one line. */
function measure(elements: readonly HTMLElement[], offsets: readonly number[]): Letter[] {
  const ctx = document.createElement('canvas').getContext('2d');
  const found = elements.map((element, index) => {
    const { left, right, top, height } = element.getBoundingClientRect();
    const text = element.textContent;
    let above = 0;
    if (ctx) {
      const { fontWeight, fontSize, fontFamily } = getComputedStyle(element);
      ctx.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      const size = ctx.measureText(text);
      const line = size.fontBoundingBoxAscent + size.fontBoundingBoxDescent;
      above = (height - line) / 2 + size.fontBoundingBoxAscent - size.actualBoundingBoxAscent;
    }
    const pushed = (offsets[index] ?? 0) * SIZE;
    return { left, right, top: top - pushed + above, solid: /[^\s·]/.test(text) };
  });
  // He steps over the gaps at the height of the letter before.
  let last = found.find(({ solid }) => solid)?.top ?? 0;
  return found.map(({ left, right, top, solid }) => {
    if (solid) last = top;
    return { left, right, top: last };
  });
}

/** Bring him to life on a canvas in the footer. `findShow` gives the sky he fires into. */
export function createShowmanScene(
  canvas: HTMLCanvasElement,
  occasion: Occasion,
  findShow: () => FireworksScene | null,
): ShowmanScene | null {
  const ctx = canvas.getContext('2d');
  const footer = canvas.parentElement;
  if (!ctx || !footer) return null;
  let frame = 0;
  let last = 0;
  let away = AWAY_S;
  let pixels = false;
  const letters = createLetters();
  let elements: HTMLElement[] = [];
  let floors: Floor[] | null = null;

  /** From his own px, which are bigger, to the visible page and back. */
  const toPage = ({ x, y }: Point): Point => {
    const box = canvas.getBoundingClientRect();
    return { x: box.left + x * SIZE, y: box.bottom + y * SIZE };
  };
  const man = createShowman((from, to, seconds) =>
    findShow()?.shoot(toPage(from), toPage(to), seconds),
  );

  /** Find out where everything in the footer is. That only changes along with its size. */
  function look(area: DOMRect): Floor[] {
    const rects = (selector: string) =>
      [...footer!.querySelectorAll(selector)].map((element) => element.getBoundingClientRect());
    const inner = footer!.querySelector('.site-footer__inner');
    const style = inner && getComputedStyle(inner);
    const box = inner?.getBoundingClientRect() ?? area;
    const gap = style ? parseFloat(style.paddingLeft) || 0 : 0;
    const content = new DOMRect(box.x + gap, box.y, box.width - gap * 2, box.height);
    elements = [...footer!.querySelectorAll<HTMLElement>('.letter')];
    const shapes = measure(elements, letters.offsets);
    letters.place(
      shapes.map(({ left, right, top }) => ({
        left: (left - area.left) / SIZE,
        right: (right - area.left) / SIZE,
        top: (top - area.bottom) / SIZE,
      })),
    );
    const words = shapes.map(({ left, right, top }) => new DOMRect(left, top, right - left, 0));
    const found = findFloors(area, words, rects('.site-footer__links > *'), content);
    return found.map(({ left, right, y }, index) => ({
      left: left / SIZE,
      right: right / SIZE,
      y: y / SIZE,
      ...(index === 0 && words.length > 0 ? { ground: letters } : {}),
    }));
  }

  function moveLetters(seconds: number): void {
    letters.step(seconds);
    const { offsets } = letters;
    elements.forEach((element, index) => {
      const offset = offsets[index] ?? 0;
      // They tip over a little towards the ones that are lower.
      const slope = (offsets[index + 1] ?? offset) - (offsets[index - 1] ?? offset);
      element.style.transform =
        Math.abs(offset) + Math.abs(slope) < 0.02
          ? ''
          : `translateY(${(offset * SIZE).toFixed(2)}px) rotate(${(slope * 1.5).toFixed(2)}deg)`;
    });
  }

  /** Anywhere on the visible page, but rather where it can be seen than behind the cards. */
  function findTarget(): Point {
    const box = canvas.getBoundingClientRect();
    const highest = box.bottom + (man.y - 130) * SIZE;
    const open = (x: number, y: number) =>
      Number(!document.elementFromPoint(x, y)?.closest(PANELS));
    let best = { x: 0, y: 0, room: -1 };
    for (let tries = 0; tries < 7; tries++) {
      const x = window.innerWidth * (0.04 + Math.random() * 0.92);
      const y = Math.min(highest, window.innerHeight * (0.08 + Math.random() * 0.7));
      const room =
        open(x, y) + open(x - 60, y) + open(x + 60, y) + open(x, y - 60) + open(x, y + 60);
      if (room > best.room) best = { x, y, room };
    }
    return { x: (best.x - box.left) / SIZE, y: (best.y - box.bottom) / SIZE };
  }

  function refreshTheme(): void {
    pixels = document.documentElement.getAttribute('data-theme') === 'ms-paint';
    floors = null;
  }

  /** Make every pixel either solid or empty, without soft edges. */
  function harden(): void {
    const image = ctx!.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i]! > 95 ? 255 : 0;
    ctx!.putImageData(image, 0, 0);
  }

  function tick(time: number): void {
    const seconds = Math.min(MAX_STEP_S, Math.max(0, (time - last) / 1000));
    last = time;
    const [width, height] = [canvas.clientWidth, canvas.clientHeight];
    // MS Paint draws him small and blows him up, which makes hard pixels.
    const ratio = pixels ? 0.5 : Math.min(window.devicePixelRatio || 1, 2);
    const [pxWidth, pxHeight] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (canvas.width !== pxWidth || canvas.height !== pxHeight) {
      canvas.width = pxWidth;
      canvas.height = pxHeight;
    }
    const show = findShow();
    const area = canvas.getBoundingClientRect();
    // He is there once his upper half is; past that, the sky is on its own again.
    const seen = area.bottom + (man.y - 45) * SIZE < window.innerHeight;
    if (seen && away >= AWAY_S) man.greet();
    away = seen ? 0 : away + seconds;
    if (show) show.takenOver = seen;
    floors ??= look(area);
    if (seen) man.step(seconds, floors, show && !show.spelling ? findTarget : null);
    moveLetters(seconds);
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx!.clearRect(0, 0, width, height);
    ctx!.translate(0, height);
    ctx!.scale(SIZE, SIZE);
    man.draw(ctx!, OUTFITS[occasion]);
    if (pixels) harden();
    frame = requestAnimationFrame(tick);
  }

  function run(on: boolean): void {
    if (on === frame > 0) return;
    if (on) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
      return;
    }
    cancelAnimationFrame(frame);
    frame = 0;
    away = AWAY_S;
    const show = findShow();
    if (show) show.takenOver = false;
  }

  // Nothing runs while he is out of view; a hidden tab gets no frames.
  const watcher = new IntersectionObserver((entries) => run(entries.at(-1)!.isIntersecting));
  watcher.observe(canvas);
  const forget = () => {
    floors = null;
  };
  const sizes = new ResizeObserver(forget);
  sizes.observe(footer);
  void document.fonts.ready.then(forget);
  refreshTheme();

  return {
    refreshTheme,
    destroy() {
      watcher.disconnect();
      sizes.disconnect();
      run(false);
    },
  };
}
