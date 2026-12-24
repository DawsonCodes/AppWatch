/**
 * The man with the fireworks: on New Year's Day and the Fourth of July he walks
 * up and down at the very bottom of the page, with a launcher in his hands,
 * and jumps on and off the words there. He waves when he comes into view, then
 * goes back to work. What he fires are real rockets, which go off anywhere on
 * the visible page (see fireworks.ts).
 *
 * Positions are relative to the lower left corner of where he can go, so
 * everything above the bottom of the page has a negative y.
 */

import type { FireworksScene, Occasion, Point } from './fireworks.ts';
import { angleOfFire } from './fireworks.ts';

export type Doing = 'wave' | 'walk' | 'jump' | 'aim';

/** Something he can walk on. */
export interface Floor {
  left: number;
  right: number;
  y: number;
}

interface Puff extends Point {
  vx: number;
  vy: number;
  size: number;
  age: number;
}

export interface Showman {
  readonly x: number;
  readonly y: number;
  readonly doing: Doing;
  /** Which way he faces: 1 is right. */
  readonly facing: number;
  /** Someone has just scrolled down to him. */
  greet(): void;
  /** Go on with it, on these floors. He may fire if there is something to aim at. */
  step(seconds: number, floors: readonly Floor[], findTarget: (() => Point) | null): void;
  draw(ctx: CanvasRenderingContext2D, outfit: Outfit): void;
}

interface Outfit {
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
const INK = '#23272e';
const PACE = 72;
/** On a long walk he stops to fire this often. */
const WALK_S = 3;
const WAVE_S = 2.6;
/** From raising the launcher until it goes off. */
const AIM_S = 0.65;
const RELOAD_S = 0.6;
/** How he carries the launcher, in radians above level. */
const CARRY = 0.55;
/** The back end of the launcher, held out in front so that it is clear of him at any angle. */
const HELD: Point = { x: 21, y: -42 };
const BARREL = 41;
export const BARREL_WIDTH = 12.5;

/** Where the launcher is: `kick` is 1 right after a shot. He faces right. */
export function launcherAt(lift: number, kick: number): { back: Point; front: Point } {
  const back = { x: HELD.x - Math.cos(lift) * kick * 4, y: HELD.y + Math.sin(lift) * kick * 4 };
  return {
    back,
    front: { x: back.x + Math.cos(lift) * BARREL, y: back.y - Math.sin(lift) * BARREL },
  };
}
/** He doesn't aim at anything closer to him sideways than this. */
const NEAREST = 75;
const JUMP_S = 0.62;
/** How far above the higher floor he gets. */
const JUMP_ABOVE = 24;
/** How long a rocket flies: this, and longer the further it goes. */
const FLIGHT_S = 0.75;
const FLIGHT_PER_PX = 1 / 1100;

const ease = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);

export function createShowman(
  fire: (from: Point, to: Point, seconds: number) => void,
  random: () => number = Math.random,
): Showman {
  let x = 0;
  let y = 0;
  let floor = -1;
  let facing = 1;
  let doing: Doing = 'walk';
  /** Seconds he has been doing it. */
  let since = 0;
  /** Where he is off to. */
  let goal = { floor: 0, x: 0 };
  let jump = { from: { x: 0, y: 0 }, to: { x: 0, y: 0 } };
  let stride = 0;
  /** 0 when he stands still, 1 in full stride. */
  let walking = 0;
  let lift = CARRY;
  let kick = 0;
  let shots = 0;
  let target: Point = { x: 0, y: 0 };
  let puffs: Puff[] = [];
  let clock = 0;
  let greeted = false;

  const between = (low: number, high: number) => low + random() * (high - low);
  const within = (at: number, { left, right }: Floor) => Math.min(right, Math.max(left, at));

  function begin(next: Doing): void {
    doing = next;
    since = 0;
  }

  function muzzle(): Point {
    const { front } = launcherAt(lift, 0);
    return { x: x + facing * front.x, y: y + front.y };
  }

  /** How to hold the launcher, for the rocket to leave straight along it. */
  function aimed(): number {
    let angle = lift;
    // Where it leaves from depends on the angle too, so close in on it.
    for (let i = 0; i < 6; i++) {
      const { front } = launcherAt(angle, 0);
      angle = angleOfFire({ x: x + facing * front.x, y: y + front.y }, target);
    }
    return angle;
  }

  function takeAim(findTarget: () => Point): void {
    target = findTarget();
    facing = target.x < x ? -1 : 1;
    // Not back over his own head.
    if (Math.abs(target.x - x) < NEAREST) target.x = x + facing * NEAREST;
    begin('aim');
  }

  /** Off to somewhere else: often to another floor, if there is one. */
  function stroll(floors: readonly Floor[]): void {
    const next = floors.length > 1 && random() < 0.6 ? (floor + 1) % floors.length : floor;
    const { left, right } = floors[next]!;
    let to = between(left, right);
    // On a wide page he doesn't walk all the way across.
    if (next === floor) to = Math.min(x + 260, Math.max(x - 260, to));
    goal = { floor: next, x: to };
    begin('walk');
  }

  function walkTo(to: number, seconds: number): boolean {
    const left = to - x;
    if (Math.abs(left) < 0.5) return true;
    facing = Math.sign(left);
    const step = facing * Math.min(PACE * seconds, Math.abs(left));
    x += step;
    stride += Math.abs(step) / 7.5;
    return false;
  }

  function shoot(): void {
    lift = aimed();
    const from = muzzle();
    fire(from, target, FLIGHT_S + Math.hypot(target.x - from.x, target.y - from.y) * FLIGHT_PER_PX);
    kick = 1;
    shots -= 1;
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

  function leap(seconds: number, floors: readonly Floor[]): void {
    const done = Math.min(1, since / JUMP_S);
    const { from, to } = jump;
    x = from.x + (to.x - from.x) * done;
    // An arc through both floors that peaks above the higher one.
    const peak = Math.min(from.y, to.y) - JUMP_ABOVE;
    const [up, down] = [Math.sqrt(from.y - peak), Math.sqrt(to.y - peak)];
    y = peak + ((up + down) * done - up) ** 2;
    if (done < 1) return;
    floor = goal.floor;
    y = floors[floor]!.y;
    begin('walk');
    walkTo(goal.x, seconds);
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

    greet() {
      greeted = true;
    },

    step(seconds, floors, findTarget) {
      if (floors.length === 0) return;
      if (floor < 0) {
        floor = floors.length - 1;
        x = between(floors[floor]!.left, floors[floor]!.right);
        goal = { floor, x };
      }
      clock += seconds;
      since += seconds;
      kick *= Math.exp(-9 * seconds);
      if (doing !== 'jump') {
        // The page may have changed size since.
        if (floor >= floors.length || goal.floor >= floors.length) {
          floor = floors.length - 1;
          goal = { floor, x };
        }
        x = within(x, floors[floor]!);
        y = floors[floor]!.y;
        goal.x = within(goal.x, floors[goal.floor]!);
        if (greeted) {
          greeted = false;
          begin('wave');
        }
      } else if (!floors[goal.floor]) goal = { floor: 0, x };

      let moving = false;
      if (doing === 'jump') leap(seconds, floors);
      else if (doing === 'walk') {
        if (goal.floor === floor) {
          moving = !walkTo(goal.x, seconds);
          if (!moving && findTarget) {
            shots = 2 + Math.floor(random() * 3);
            takeAim(findTarget);
          }
        } else {
          // To the end of this floor that is nearest to the other, and over.
          const [here, there] = [floors[floor]!, floors[goal.floor]!];
          const edge = within((there.left + there.right) / 2, here);
          moving = !walkTo(edge, seconds);
          if (moving && since > WALK_S && findTarget) {
            shots = 1 + Math.floor(random() * 2);
            takeAim(findTarget);
          } else if (!moving) {
            const land = within(within(x, there) + Math.sign(goal.x - x) * 14, there);
            jump = { from: { x, y }, to: { x: land, y: there.y } };
            facing = land < x ? -1 : 1;
            begin('jump');
          }
        }
      } else if (doing === 'wave') {
        if (since > WAVE_S) {
          if (findTarget) {
            shots = 3;
            takeAim(findTarget);
          } else stroll(floors);
        }
      } else if (shots > 0) {
        if (since > AIM_S && findTarget) {
          shoot();
          if (shots > 0) takeAim(findTarget);
          else begin('aim');
        }
      } else if (since > RELOAD_S) {
        // On with a walk that he had stopped for this, or off on a new one.
        if (goal.floor !== floor) begin('walk');
        else stroll(floors);
      }

      walking += (Number(moving) - walking) * ease(10, seconds);
      const raised = doing === 'aim' && shots > 0 ? aimed() : doing === 'wave' ? 1.1 : CARRY;
      // He keeps it up for a moment after the last shot.
      if (doing !== 'aim' || shots > 0) lift += (raised - lift) * ease(9, seconds);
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
      ctx.save();
      ctx.translate(x - facing * kick * 3, y);
      ctx.scale(facing, 1);
      drawMan(ctx, outfit, { doing, since, stride, walking, lift, kick, clock });
      ctx.restore();
    },
  };
}

interface Pose {
  doing: Doing;
  since: number;
  stride: number;
  walking: number;
  lift: number;
  kick: number;
  clock: number;
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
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

/** Drawn as if he faces right. */
function drawMan(ctx: CanvasRenderingContext2D, outfit: Outfit, pose: Pose): void {
  const { doing, since, stride, walking, lift, kick, clock } = pose;
  const bob = Math.abs(Math.sin(stride)) * 1.8 * walking + Math.sin(clock * 2.4) * 0.4;
  const greeting = doing === 'wave' ? Math.min(1, since * 5, Math.max(0, WAVE_S - since) * 5) : 0;

  const { back } = launcherAt(lift, kick);
  /** A spot on the launcher: this far from its back end, and this far below its middle. */
  const on = (along: number, below: number): [number, number] => [
    back.x + Math.cos(lift) * along + Math.sin(lift) * below,
    back.y - Math.sin(lift) * along + Math.cos(lift) * below,
  ];
  const tuck = doing === 'jump' ? Math.sin(Math.min(1, since / JUMP_S) * Math.PI) : 0;

  ctx.save();
  const leg = (phase: number) => {
    const front = phase === stride;
    const swing = Math.sin(phase) * 11 * walking;
    // In a jump he pulls his legs up, one more than the other.
    const raised = Math.max(0, Math.cos(phase)) * 5 * walking + tuck * (front ? 11 : 5);
    const foot = swing + (front ? 4.5 + tuck * 5 : -4.5 - tuck * 6) * (1 - walking);
    limb(
      ctx,
      outfit.pants,
      6.5,
      [0, -28 - bob],
      [foot / 2 + 2.5 * walking, -15 - raised / 2],
      [foot, -4 - raised],
    );
    limb(ctx, INK, 5, [foot, -2.5 - raised], [foot + 4.5, -2.5 - raised]);
  };
  leg(stride + Math.PI);

  ctx.translate(0, -bob);
  // His other arm waves, or steadies the launcher from behind.
  if (greeting > 0) {
    const wag = Math.sin(clock * 11) * 5 * greeting;
    const hand: [number, number] = [-17 + wag, -44 - 32 * greeting];
    limb(ctx, outfit.shirt, 5.5, [-4, -49], [-14, -47 - 8 * greeting], hand);
    ctx.fillStyle = SKIN;
    circle(ctx, hand[0], hand[1] - 1.5, 3.6);
  } else limb(ctx, outfit.shirt, 5.5, [-3, -48], [8, -43], on(22, -3));

  ctx.translate(0, bob);
  leg(stride);
  ctx.translate(0, -bob);
  limb(ctx, outfit.shirt, 15, [0, -33], [0, -45]);

  // He looks at us while he waves, up while he aims, and else where he goes.
  const turned = 3 * (1 - greeting);
  const up = doing === 'aim' ? 2 : 0;
  ctx.fillStyle = SKIN;
  circle(ctx, 0.5, -64, 9);
  ctx.fillStyle = INK;
  const blink = clock % 3.7 > 3.58;
  for (const side of [-3.2, 3.2]) {
    if (blink) ctx.fillRect(side + turned - 1.2, -65 - up, 2.4, 0.9);
    else circle(ctx, side + turned, -65 - up, 1.25);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(turned, -62.5 - up * 0.6, 3.4, 0.25, Math.PI - 0.25);
  ctx.stroke();
  drawHat(ctx, outfit);
  if (outfit.scarf) {
    limb(ctx, outfit.scarf, 5, [-6, -54], [6, -54]);
    const flap = Math.sin(clock * 5) * 1.5;
    limb(ctx, outfit.scarf, 4.5, [-6, -53], [-12 - walking * 3, -48 + flap]);
  }

  // Both arms go behind the launcher; only his hands are in front of it.
  limb(ctx, outfit.shirt, 5.5, [2, -46], [8, -35], on(8, 4));
  ctx.save();
  ctx.translate(back.x, back.y);
  ctx.rotate(-lift);
  ctx.lineCap = 'butt';
  const tube = (color: string, from: number, to: number, size: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.moveTo(from, 0);
    ctx.lineTo(to, 0);
    ctx.stroke();
  };
  tube(outfit.tube, 1, BARREL - 2, 10);
  for (const stripe of [6, 17, 28]) tube(outfit.stripes, stripe, stripe + 5, 10);
  tube(outfit.rim, BARREL - 4, BARREL, BARREL_WIDTH);
  tube(outfit.rim, 0, 2.5, BARREL_WIDTH);
  if (kick > 0.35) {
    ctx.globalAlpha = kick;
    ctx.fillStyle = '#ffd98a';
    circle(ctx, BARREL + 5, 0, 11 * kick);
    ctx.fillStyle = '#ffffff';
    circle(ctx, BARREL + 3, 0, 5.5 * kick);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.fillStyle = SKIN;
  circle(ctx, ...on(8, 4), 3.4);
  if (greeting === 0) circle(ctx, ...on(22, -4), 3.2);
  ctx.restore();
}

function drawHat(ctx: CanvasRenderingContext2D, outfit: Outfit): void {
  if (outfit.hat === 'party') {
    ctx.fillStyle = outfit.tube;
    ctx.beginPath();
    ctx.moveTo(-6.5, -70.5);
    ctx.lineTo(-1, -87);
    ctx.lineTo(6.5, -71.5);
    ctx.fill();
    limb(ctx, outfit.stripes, 1.8, [-3.6, -77], [3.2, -76]);
    ctx.fillStyle = outfit.stripes;
    circle(ctx, -1, -87.5, 2.6);
    return;
  }
  ctx.fillStyle = outfit.stripes;
  ctx.fillRect(-6.5, -86, 14, 15);
  ctx.fillStyle = outfit.tube;
  for (const stripe of [-6.5, -0.9, 4.7]) ctx.fillRect(stripe, -86, 2.8, 15);
  ctx.fillStyle = outfit.rim;
  ctx.fillRect(-6.5, -76, 14, 4.5);
  limb(ctx, outfit.rim, 2.8, [-10, -71], [11, -71]);
}

export interface ShowmanScene {
  refreshTheme(): void;
  destroy(): void;
}

/** How big he is drawn. */
const SIZE = 1.2;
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

  /** From his own px, which are bigger, to the visible page and back. */
  const toPage = ({ x, y }: Point): Point => {
    const box = canvas.getBoundingClientRect();
    return { x: box.left + x * SIZE, y: box.bottom + y * SIZE };
  };
  const man = createShowman((from, to, seconds) =>
    findShow()?.shoot(toPage(from), toPage(to), seconds),
  );

  function floors(area: DOMRect): Floor[] {
    const rects = (selector: string) =>
      [...footer!.querySelectorAll(selector)].map((element) => element.getBoundingClientRect());
    const inner = footer!.querySelector('.site-footer__inner');
    const style = inner && getComputedStyle(inner);
    const box = inner?.getBoundingClientRect() ?? area;
    const gap = style ? parseFloat(style.paddingLeft) || 0 : 0;
    const content = new DOMRect(box.x + gap, box.y, box.width - gap * 2, box.height);
    const found = findFloors(
      area,
      rects('.site-footer__brand > *'),
      rects('.site-footer__links > *'),
      content,
    );
    return found.map(({ left, right, y }) => ({
      left: left / SIZE,
      right: right / SIZE,
      y: y / SIZE,
    }));
  }

  /** Anywhere on the visible page, but rather where it can be seen than behind the cards. */
  function findTarget(): Point {
    const box = canvas.getBoundingClientRect();
    const highest = box.bottom + (man.y - 130) * SIZE;
    const open = (x: number, y: number) =>
      Number(!document.elementFromPoint(x, y)?.closest('.card, .site-header'));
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
    if (seen) man.step(seconds, floors(area), show && !show.spelling ? findTarget : null);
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
  refreshTheme();

  return {
    refreshTheme,
    destroy() {
      watcher.disconnect();
      run(false);
    },
  };
}
