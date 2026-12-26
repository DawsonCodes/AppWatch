/**
 * AppWatch's birthday in the sky. Balloons come up from below the page and gather
 * into how old it gets, in front of everything. A few of them pop then, and the
 * others fly off. That happens once per visit. After it, single ones float up behind
 * the page for the rest of the day, and now and then confetti is shot up there. That
 * is what comes out of Dan's launcher, too (see dan.ts). Whoever clicks on a balloon
 * pops it.
 */

import { angleOfFire } from './aim.ts';
import type { Digit, NumberBox } from './digits.ts';
import type { FireworksStyle, Light, Point, Rgb, Show } from './fireworks.ts';

/** Where a balloon belongs in the number. */
export interface Seat extends Point {
  /** Half as wide as the balloon is. */
  size: number;
}

interface Balloon extends Seat {
  vx: number;
  vy: number;
  /** Which of the colors it has. */
  color: number;
  /** Where in its sway it is, in radians. */
  phase: number;
  /** How fast it goes up when nothing holds it. */
  rise: number;
  /** Where its string ends, from its middle. In the number, they don't have any. */
  string: Point | null;
  /** Its place in the number, and how long until it sets off for that. */
  seat: Seat | null;
  wait: number;
  /** Seconds until it pops by itself. */
  pops: number;
}

/** A bit of confetti. */
interface Scrap extends Point {
  vx: number;
  vy: number;
  /** How it is turned, and how far over, in radians. And how fast both of that changes. */
  angle: number;
  spin: number;
  flip: number;
  flips: number;
  size: number;
  color: number;
  /** A long strip that is curled up, instead of a bit of paper. */
  curled: boolean;
  /** It was shot by hand, so it is in front of the page at first. */
  near: boolean;
  age: number;
  life: number;
}

/** What is left of a balloon for a moment. */
interface Bang extends Seat {
  color: number;
  age: number;
}

/** The rockets that spell a number take turns, and so do the balloons of its digits. */
const DIGIT_EVERY_S = 0.4;
/** The ones at the top of a digit set off first, and the last ones this much later. */
const FILLS_S = 1;
/** Until the last one is there, and how long the number stays up after that. */
const ARRIVES_S = 1.4;
const STAYS_S = 2.9;
/** How fast they come up at most, and what pulls them to their places. */
const FASTEST = 640;
const PULL = 30;
const DAMPING = 6.4;
/** How many of them pop when the number lets go, and how long that takes. */
const POPPING = 0.42;
const POPS_S = 0.9;
/** How big the balloons of a digit are, from the first ones to those that fill the gaps. */
const SIZES = [1, 0.84, 0.66, 0.5, 0.38];
/** How much of it may be outside of the digit, and in front of another one. */
const INSIDE = 0.7;
const APART = 0.76;
/** What a balloon looks like: this high above and below its middle for every half of its width. */
const [ABOVE, BELOW] = [1.1, 1.24];

/** Seconds between two balloons: at least this, and up to this much more. The same for confetti. */
const PAUSE_S = 0.9;
const PAUSE_MORE_S = 2.2;
const CONFETTI_S = 5;
const CONFETTI_MORE_S = 6;
const MOST = 16;
/** How often it is three of them, tied together. */
const BUNCHES = 0.24;
const BUNCH: readonly (readonly [x: number, y: number])[] = [
  [-0.98, 0.12],
  [1, 0],
  [0.04, -1.3],
];
/** Paper is slowed down a lot by the air, and falls this fast in the end. */
const DRAG = 2.6;
const FALLS = 74;
const MOST_SCRAPS = 460;
/** For how long what is shot by hand stays in front of the page, and how long it takes to get behind it. */
const NEAR_S = 0.35;
const PASSING_S = 0.35;
const BANG_S = 0.16;

const ease = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);
const css = (color: Rgb, light = 1) =>
  `rgb(${color.map((part) => Math.round(Math.min(255, part * light))).join(' ')})`;

/** Where the number goes. With only one or two digits, they can be big. */
export function partyBox(digits: number, width: number, height: number): NumberBox {
  const cell = Math.min((width * 0.88) / Math.max(1.35, digits), height * 0.52, 420);
  return { x: (width - cell * digits) / 2, cell, middle: height * 0.4 };
}

/** Fill a digit with balloons: big ones first, and smaller ones where those don't fit. */
export function seatsIn(digit: Digit, cell: number, random: () => number): Seat[] {
  const biggest = cell * 0.092;
  const step = biggest * 0.24;
  const spots: Point[] = [];
  for (let y = digit.top + step / 2; y < digit.top + digit.height; y += step) {
    for (let x = digit.left + step / 2; x < digit.left + digit.width; x += step) {
      if (digit.has(x, y)) spots.push({ x, y });
    }
  }
  // In no order, or they would stand in rows.
  for (let i = spots.length - 1; i > 0; i--) {
    const other = Math.floor(random() * (i + 1));
    [spots[i], spots[other]] = [spots[other]!, spots[i]!];
  }
  const around = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
  const seats: Seat[] = [];
  for (const part of SIZES) {
    const size = biggest * part;
    const fits = ({ x, y }: Point) =>
      around.every((at) =>
        digit.has(x + Math.cos(at) * size * INSIDE, y + Math.sin(at) * size * INSIDE),
      ) && seats.every((seat) => Math.hypot(seat.x - x, seat.y - y) > (seat.size + size) * APART);
    for (const spot of spots) if (fits(spot)) seats.push({ ...spot, size });
  }
  return seats;
}

export interface Party extends Show {
  readonly balloons: readonly Balloon[];
  readonly confetti: readonly Scrap[];
  /** Have them all come up and gather there. */
  spell(digits: readonly (readonly Seat[])[]): void;
  /** Let one go up, or three. */
  launch(): void;
  /** Shoot confetti from one spot up to about the other. */
  blast(from: Point, to: Point, count: number, near?: boolean): void;
  /** The balloon that is there, if any. */
  at(x: number, y: number): Balloon | null;
  pop(balloon: Balloon): void;
}

const NO_LIGHTS: readonly Light[] = [];

export function createParty(random: () => number = Math.random): Party {
  let balloons: Balloon[] = [];
  let scraps: Scrap[] = [];
  let bangs: Bang[] = [];
  let [width, height] = [0, 0];
  let style: Pick<FireworksStyle, 'colors' | 'pixels'> = { colors: [[255, 0, 0]], pixels: false };
  /** Every color, and the same in the shade. */
  let paints: { color: string; shade: string }[] = [];
  let spelling = false;
  let clock = 0;
  /** Seconds until all of them are in their places, and until they are let go. */
  let complete = 0;
  let letsGo = 0;
  let nextLaunch = 0;
  let nextConfetti = CONFETTI_S / 2;

  const between = (low: number, high: number) => low + random() * (high - low);
  const anyColor = () => Math.floor(random() * style.colors.length);
  /** Everything is smaller on a phone. */
  const scale = () => Math.min(1.15, Math.max(0.68, Math.min(width, height) / 800));

  function addScrap(from: Point, angle: number, fast: number, more: Partial<Scrap> = {}): void {
    if (scraps.length >= MOST_SCRAPS) return;
    scraps.push({
      ...{ x: from.x, y: from.y },
      vx: Math.cos(angle) * fast,
      vy: Math.sin(angle) * fast,
      angle: random() * Math.PI,
      spin: between(-3, 3),
      flip: random() * Math.PI * 2,
      flips: between(4, 9) * (random() < 0.5 ? -1 : 1),
      size: between(8, 12.5) * Math.max(0.8, scale()),
      color: anyColor(),
      ...{ curled: false, near: false, age: 0, life: between(2.4, 4.2) },
      ...more,
    });
  }

  function pop(balloon: Balloon): void {
    const { x, y, size, color } = balloon;
    balloons = balloons.filter((other) => other !== balloon);
    bangs.push({ x, y, size, color, age: 0 });
    // Mostly in its own color, and gone before the number is.
    const count = Math.round(9 + size * 0.22);
    for (let i = 0; i < count; i++) {
      addScrap({ x, y }, random() * Math.PI * 2, between(0.2, 1) * (150 + size * 5), {
        ...(random() < 0.55 && { color }),
        ...(spelling && { life: between(1.3, 2.3) }),
      });
    }
    // The ones around it feel that.
    for (const other of balloons) {
      const [dx, dy] = [other.x - x, other.y - y];
      const far = Math.hypot(dx, dy) || 1;
      const push = 130 * Math.max(0, 1 - far / (6 * size));
      other.vx += (dx / far) * push;
      other.vy += (dy / far) * push;
    }
  }

  function blast(from: Point, to: Point, count: number, near = false): void {
    const side = to.x < from.x ? -1 : 1;
    const up = angleOfFire(from, to);
    // The air stops it about there.
    const fast = Math.hypot(to.x - from.x, to.y - from.y) * DRAG;
    for (let i = 0; i < count; i++) {
      const curled = i % 11 === 10;
      const off = (random() + random() - 1) * 0.42;
      const angle = up + off;
      addScrap(
        from,
        side > 0 ? -angle : Math.PI + angle,
        fast * between(0.4, 1.15) * Math.cos(off),
        { near, curled, ...(curled && { spin: between(-1.2, 1.2) }) },
      );
    }
  }

  function launch(): void {
    if (width === 0 || balloons.length >= MOST) return;
    const size = between(18, 27) * scale();
    // Rather at the sides, where the page has the least in front of them.
    const aside = between(0.015, 0.1);
    const across = random() < 0.4 ? (random() < 0.5 ? aside : 1 - aside) : between(0.04, 0.96);
    const long = size * between(2.4, 3.2);
    const [x, y] = [width * across, height + size * 3];
    const [phase, rise] = [random() * 6, between(42, 60) + size * 0.5];
    for (const [dx, dy] of random() < BUNCHES ? BUNCH : [[0, 0] as const]) {
      balloons.push({
        ...{ x: x + dx * size, y: y + dy * size, vx: 0, vy: -rise, phase, rise },
        size: size * between(0.94, 1.06),
        color: anyColor(),
        string: { x: -dx * size, y: long - dy * size },
        ...{ seat: null, wait: 0, pops: Infinity },
      });
    }
  }

  /** From below, out of one of the corners. */
  function celebrate(side: number, count: number): void {
    const from = { x: side < 0 ? -12 : width + 12, y: height * between(0.8, 0.96) };
    const across = Math.min(width * between(0.2, 0.52), 620);
    blast(from, { x: from.x - side * across, y: height * between(0.06, 0.22) }, count);
  }

  /** Up to its place, where it doesn't quite keep still. */
  function gather(balloon: Balloon, seat: Seat, seconds: number): void {
    balloon.wait -= seconds;
    if (balloon.wait > 0) return;
    const goal = {
      x: seat.x + 4 * Math.sin(clock * 1.6 + seat.y * 0.011),
      y: seat.y + 2 * Math.sin(clock * 2.2 + balloon.phase),
    };
    // It takes the last bit to the side, too.
    const far = Math.min(1, Math.max(0, balloon.y - goal.y) / 260);
    goal.x += far * 22 * Math.sin(clock * 3 + balloon.phase);
    for (const [axis, speed] of [
      ['x', 'vx'],
      ['y', 'vy'],
    ] as const) {
      balloon[speed] += ((goal[axis] - balloon[axis]) * PULL - balloon[speed] * DAMPING) * seconds;
      balloon[speed] = Math.max(-FASTEST, Math.min(FASTEST, balloon[speed]));
      balloon[axis] += balloon[speed] * seconds;
    }
  }

  function float(balloon: Balloon, seconds: number): void {
    balloon.phase += 1.15 * seconds;
    balloon.vx += (Math.sin(balloon.phase) * 15 - balloon.vx) * ease(1.6, seconds);
    balloon.vy += (-balloon.rise - balloon.vy) * ease(1.5, seconds);
    balloon.x += balloon.vx * seconds;
    balloon.y += balloon.vy * seconds;
    balloon.pops -= seconds;
    if (balloon.pops <= 0) pop(balloon);
  }

  /** The number is over: the lower ones pop first, and the others are off. */
  function letGo(): void {
    const seated = balloons.filter(({ seat }) => seat);
    for (const balloon of seated) {
      const { seat } = balloon;
      balloon.seat = null;
      balloon.rise = between(280, 500);
      balloon.phase = random() * 6;
      if (random() < POPPING) balloon.pops = (1 - seat!.y / height) * POPS_S + between(0, 0.35);
    }
  }

  const nearness = ({ near, age }: Scrap) =>
    near ? Math.min(1, Math.max(0, (NEAR_S + PASSING_S - age) / PASSING_S)) : 0;

  /** The corners of a bit of paper, which looks thin when it is turned over halfway. */
  function trace(ctx: CanvasRenderingContext2D, { x, y, angle, flip, size, ...one }: Scrap): void {
    // At the end it gets smaller, rather than fading away.
    const left = Math.min(1, (one.life - one.age) * 3, one.age * 12);
    const [long, high] = [(size / 2) * left, size * 0.34 * left * Math.cos(flip)];
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const [ax, ay, bx, by] = [cos * long, sin * long, -sin * high, cos * high];
    ctx.moveTo(x - ax - bx, y - ay - by);
    ctx.lineTo(x + ax - bx, y + ay - by);
    ctx.lineTo(x + ax + bx, y + ay + by);
    ctx.lineTo(x - ax + bx, y - ay + by);
    ctx.closePath();
  }

  /** The spots along a strip that is curled up, from one end to the other. */
  function* along({ x, y, angle, flip, size, age, life }: Scrap, parts: number): Generator<Point> {
    const long = size * 3.6 * Math.min(1, (life - age) * 3, age * 5);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    for (let i = 0; i <= parts; i++) {
      const [ahead, aside] = [
        (i / parts - 0.5) * long,
        size * 0.36 * Math.sin((i / parts) * 12 + flip * 0.6),
      ];
      yield { x: x + cos * ahead - sin * aside, y: y + sin * ahead + cos * aside };
    }
  }

  function drawScraps(ctx: CanvasRenderingContext2D, list: readonly Scrap[]): void {
    const isOver = ({ flip }: Scrap) => Math.cos(flip) < 0;
    paints.forEach(({ color, shade }, index) => {
      for (const over of [false, true]) {
        const some = list.filter(
          (scrap) => scrap.color === index && !scrap.curled && isOver(scrap) === over,
        );
        if (some.length === 0) continue;
        ctx.fillStyle = over ? shade : color;
        if (style.pixels) {
          for (const { x, y, size } of some) {
            ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, size > 8 ? 6 : 4, 4);
          }
          continue;
        }
        // All of them at once.
        ctx.beginPath();
        for (const scrap of some) trace(ctx, scrap);
        ctx.fill();
      }
      const strips = list.filter((scrap) => scrap.color === index && scrap.curled);
      if (strips.length === 0) return;
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.lineWidth = 2.3;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const strip of strips) {
        if (style.pixels) {
          for (const { x, y } of along(strip, 9)) {
            ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, 4, 4);
          }
          continue;
        }
        let first = true;
        for (const { x, y } of along(strip, 18)) {
          if (first) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          first = false;
        }
      }
      ctx.stroke();
    });
  }

  function drawString(ctx: CanvasRenderingContext2D, balloon: Balloon, end: Point): void {
    const { x, y, size, vx, phase } = balloon;
    const from = { x: x - vx * 0.012 * size, y: y + BELOW * size };
    const to = { x: x + end.x - vx * 0.5, y: y + end.y };
    const sway = Math.sin(phase * 2.2) * size * 0.22 - vx * 0.3;
    if (style.pixels) {
      ctx.fillStyle = '#000000';
      const parts = Math.max(2, Math.round((to.y - from.y) / 4));
      for (let i = 0; i <= parts; i++) {
        const part = i / parts;
        const at = from.x + (to.x - from.x) * part + sway * Math.sin(part * Math.PI * 2);
        ctx.fillRect(Math.round(at / 2) * 2, Math.round(from.y / 2 + i * 2) * 2, 2, 4);
      }
      return;
    }
    ctx.strokeStyle = STRING;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.bezierCurveTo(
      ...([from.x + sway, from.y + (to.y - from.y) * 0.35] as const),
      ...([to.x - sway, from.y + (to.y - from.y) * 0.65] as const),
      ...([to.x, to.y] as const),
    );
    ctx.stroke();
  }

  return {
    lights: NO_LIGHTS,
    get balloons() {
      return balloons;
    },
    get confetti() {
      return scraps;
    },
    get spelling() {
      return spelling;
    },
    get holds() {
      return spelling && letsGo > 0;
    },
    get isNear() {
      return scraps.some((scrap) => nearness(scrap) > 0);
    },

    resize(nextWidth, nextHeight) {
      [width, height] = [nextWidth, nextHeight];
    },
    setStyle(next) {
      style = next;
      paints = next.colors.map((color) => ({ color: css(color), shade: css(color, 0.74) }));
      // There may be fewer of them now.
      for (const one of [...balloons, ...scraps, ...bangs]) one.color %= paints.length;
    },

    spell(digits) {
      if (digits.every((seats) => seats.length === 0)) return;
      spelling = true;
      complete = DIGIT_EVERY_S * (digits.length - 1) + FILLS_S + ARRIVES_S;
      letsGo = complete + STAYS_S;
      digits.forEach((seats, index) => {
        const fromTheTop = [...seats].sort((a, b) => a.y - b.y);
        fromTheTop.forEach((seat, rank) => {
          const { x, size } = seat;
          balloons.push({
            ...{ x: x + between(-0.16, 0.16) * width, y: height + size * between(2, 5) },
            ...{ size, seat, vx: 0, vy: 0, rise: 0, string: null, pops: Infinity },
            // Never the same as the one before.
            color: (rank * 2 + index + Math.floor(random() * 2)) % style.colors.length,
            phase: random() * 6,
            wait: index * DIGIT_EVERY_S + (rank / seats.length) * FILLS_S + random() * 0.2,
          });
        });
      });
    },
    launch,
    blast,
    shoot: (from, to) => blast(from, to, 52, true),
    at(x, y) {
      const isThere = (balloon: Balloon) => {
        const [dx, dy] = [(x - balloon.x) / balloon.size, (y - balloon.y) / balloon.size];
        return Math.hypot(dx, dy / (dy < 0 ? ABOVE : BELOW)) < 1.08;
      };
      // The last one is in front of the others.
      return balloons.filter(isThere).at(-1) ?? null;
    },
    pop,

    step(seconds) {
      clock += seconds;
      for (const balloon of balloons) {
        if (balloon.seat) gather(balloon, balloon.seat, seconds);
        else float(balloon, seconds);
      }
      balloons = balloons.filter(({ y, size, string }) => y > -size * 2 - (string?.y ?? 0));
      const slower = Math.exp(-DRAG * seconds);
      for (const scrap of scraps) {
        scrap.age += seconds;
        scrap.angle += scrap.spin * seconds;
        scrap.flip += scrap.flips * seconds;
        scrap.vx = scrap.vx * slower + Math.sin(scrap.flip) * 70 * seconds;
        scrap.vy = scrap.vy * slower + FALLS * DRAG * seconds;
        scrap.x += scrap.vx * seconds;
        scrap.y += scrap.vy * seconds;
      }
      scraps = scraps.filter(({ age, life, y }) => age < life && y < height + 20);
      for (const bang of bangs) bang.age += seconds;
      bangs = bangs.filter(({ age }) => age < BANG_S);
      if (spelling) {
        if (complete > 0 && complete <= seconds) for (const side of [-1, 1]) celebrate(side, 90);
        if (letsGo > 0 && letsGo <= seconds) letGo();
        complete -= seconds;
        letsGo -= seconds;
        spelling = balloons.length > 0 || scraps.length > 0;
        return;
      }
      nextLaunch -= seconds;
      if (nextLaunch <= 0) {
        launch();
        nextLaunch = PAUSE_S + random() * PAUSE_MORE_S;
      }
      nextConfetti -= seconds;
      if (nextConfetti > 0 || width === 0) return;
      celebrate(random() < 0.5 ? -1 : 1, 66);
      nextConfetti = CONFETTI_S + random() * CONFETTI_MORE_S;
    },

    draw(ctx) {
      for (const balloon of balloons) {
        if (balloon.string) drawString(ctx, balloon, balloon.string);
      }
      for (const { x, y, size, vx, color, wait } of balloons) {
        if (wait > 0) continue;
        const paint = paints[color]!;
        if (style.pixels) drawPixelBalloon(ctx, x, y, size, paint.color);
        else drawBalloon(ctx, x, y, size, vx * 0.006, paint);
      }
      for (const { x, y, size, color, age } of bangs) {
        const part = age / BANG_S;
        ctx.strokeStyle = paints[color]!.color;
        ctx.lineWidth = 2.4 * (1 - part);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < 9; i++) {
          const angle = (i / 9) * Math.PI * 2 + size;
          const [from, to] = [size * (0.75 + 0.6 * part), size * (1.05 + 0.75 * part)];
          ctx.moveTo(x + Math.cos(angle) * from, y + Math.sin(angle) * from);
          ctx.lineTo(x + Math.cos(angle) * to, y + Math.sin(angle) * to);
        }
        ctx.stroke();
      }
      drawScraps(
        ctx,
        scraps.filter((scrap) => nearness(scrap) < 1),
      );
    },

    drawNear(ctx) {
      // What was shot at the same time is just as near.
      const shots = new Map<number, Scrap[]>();
      for (const scrap of scraps) {
        const near = nearness(scrap);
        if (near === 0) continue;
        const shot = shots.get(near) ?? [];
        shots.set(near, shot);
        shot.push(scrap);
      }
      for (const [near, shot] of shots) {
        ctx.globalAlpha = near;
        drawScraps(ctx, shot);
      }
      ctx.globalAlpha = 1;
    },

    clear() {
      [balloons, scraps, bangs] = [[], [], []];
      spelling = false;
      [complete, letsGo] = [0, 0];
      nextLaunch = 0;
      nextConfetti = CONFETTI_S / 2;
    },
  };
}

const STRING = '#98a3b1';

/** A balloon around (0, 0) that is 2 wide: the lower half of it gets narrower towards the knot. */
function outline(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(0, BELOW - 0.08);
  ctx.bezierCurveTo(-0.52, 0.98, -1, 0.5, -1, -0.06);
  ctx.bezierCurveTo(-1, -0.68, -0.55, -ABOVE, 0, -ABOVE);
  ctx.bezierCurveTo(0.55, -ABOVE, 1, -0.68, 1, -0.06);
  ctx.bezierCurveTo(1, 0.5, 0.52, 0.98, 0, BELOW - 0.08);
  ctx.fill();
}

function drawBalloon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  lean: number,
  { color, shade }: { color: string; shade: string },
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.scale(size, size);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(0, BELOW - 0.18);
  ctx.lineTo(-0.17, BELOW + 0.08);
  ctx.lineTo(0.17, BELOW + 0.08);
  ctx.fill();
  outline(ctx);
  // Closer to the light, which leaves an edge in the shade.
  ctx.translate(-0.055, -0.05);
  ctx.scale(0.92, 0.92);
  ctx.fillStyle = color;
  outline(ctx);
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha *= 0.5;
  ctx.beginPath();
  ctx.ellipse(-0.42, -0.5, 0.15, 0.3, 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The same the way MS Paint draws one: in rows of hard pixels, with a black edge. */
function drawPixelBalloon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  const even = (at: number) => Math.round(at / 2) * 2;
  const [left, top] = [even(x), even(y)];
  const oval = (less: number) => {
    const [wide, high] = [size - less, size * ABOVE - less];
    for (let row = -even(high); row < high; row += 2) {
      const half = even(wide * Math.sqrt(Math.max(0, 1 - ((row + 1) / high) ** 2)));
      ctx.fillRect(left - half, top + row, 2 * half, 2);
    }
  };
  ctx.fillStyle = '#000000';
  oval(0);
  ctx.fillRect(left - 2, top + even(size * ABOVE), 4, 4);
  ctx.fillStyle = color;
  oval(2);
  ctx.fillStyle = '#ffffff';
  const shine = Math.max(2, even(size * 0.16));
  ctx.fillRect(left - even(size * 0.46), top - even(size * 0.6), shine, 2 * shine);
}
