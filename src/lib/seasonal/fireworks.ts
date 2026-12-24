/**
 * Fireworks for New Year's Day and the Fourth of July. Rockets first spell a
 * number, in front of the page so nothing covers it: the new year, or how old
 * the United States is. That happens once per visit. After it, single ones go
 * off now and then behind the page, like the snow, for the rest of the day. The
 * year comes from the clock.
 *
 * Every burst also gives off light, which the snow picks up (see snow.ts).
 */

type Rgb = readonly [red: number, green: number, blue: number];

/** The glow of a burst, for lighting up the snow around it. */
export interface Light {
  x: number;
  y: number;
  color: Rgb;
  /** 1 when it goes off, down to 0. */
  strength: number;
}

export interface Point {
  x: number;
  y: number;
}

interface Rocket extends Point {
  vx: number;
  vy: number;
  /** Slows it down so that it stops where it bursts. */
  gravity: number;
  /** Seconds until it goes off. Until `wait` is over, it isn't launched yet. */
  fuse: number;
  wait: number;
  color: Rgb;
  /** The points its sparks form, or null for an ordinary burst. */
  shape: readonly Point[] | null;
  /** Whether to draw a whole rocket, not just its light: one that is fired by hand. */
  whole: boolean;
  /** Seconds since it was launched. */
  flown: number;
}

interface Spark extends Point {
  vx: number;
  vy: number;
  /** The end of its trail, which follows it. */
  tailX: number;
  tailY: number;
  /** How closely the trail follows: less leaves a longer one. */
  follow: number;
  drag: number;
  gravity: number;
  age: number;
  life: number;
  size: number;
  color: Rgb;
  /** Where in its twinkle it is, in radians. */
  phase: number;
  /** Its place in a digit, where it stays until the digits let go. */
  home: Point | null;
}

export type BurstKind = 'ball' | 'ring' | 'willow';

export interface FireworksStyle {
  colors: readonly Rgb[];
  /** A few sparks of each burst stand out in this color. */
  accent: Rgb;
  /** Light adds up on a dark page; on a light one it would wash out to white. */
  glow: boolean;
  /** Hard square pixels (MS Paint) instead of smooth trails. */
  pixels: boolean;
}

const WHITE: Rgb = [255, 255, 255];
const GOLD: Rgb = [255, 196, 84];

export const STYLES: Record<'dark' | 'light' | 'paint', FireworksStyle> = {
  dark: {
    colors: [GOLD, [96, 165, 250], [255, 105, 135], [94, 226, 172], [190, 140, 255]],
    accent: WHITE,
    glow: true,
    pixels: false,
  },
  light: {
    colors: [
      [222, 134, 0],
      [20, 104, 224],
      [222, 40, 92],
      [0, 150, 104],
      [128, 70, 220],
    ],
    accent: [250, 170, 20],
    glow: false,
    pixels: false,
  },
  paint: {
    colors: [
      [255, 0, 0],
      [0, 0, 255],
      [0, 128, 0],
      [255, 0, 255],
      [128, 0, 128],
    ],
    accent: [255, 255, 0],
    glow: false,
    pixels: true,
  },
};

/** Red, white and blue; white is a silver where it wouldn't show. */
const FOURTH_COLORS: Record<keyof typeof STYLES, Pick<FireworksStyle, 'colors' | 'accent'>> = {
  dark: {
    colors: [
      [255, 70, 84],
      [236, 241, 255],
      [96, 152, 255],
    ],
    accent: WHITE,
  },
  light: {
    colors: [
      [216, 30, 52],
      [108, 122, 148],
      [26, 80, 200],
    ],
    accent: [108, 122, 148],
  },
  paint: {
    colors: [[255, 0, 0], WHITE, [0, 0, 255]],
    accent: WHITE,
  },
};

export type Occasion = 'new-year' | 'fourth-of-july';

/** The number to spell: the new year, or the age of the United States. */
export function numberFor(occasion: Occasion, now: Date): number {
  return occasion === 'new-year' ? now.getFullYear() : now.getFullYear() - 1776;
}

export function styleFor(occasion: Occasion, theme: string | null): FireworksStyle {
  const look = theme === 'ms-paint' ? 'paint' : theme === 'light' ? 'light' : 'dark';
  return occasion === 'new-year' ? STYLES[look] : { ...STYLES[look], ...FOURTH_COLORS[look] };
}

const RISE_S = 1.05;
/** The rockets of the digits go up slower, one after the other. */
const DIGIT_RISE_S = 1.5;
const DIGIT_EVERY_S = 0.42;
/** How long the finished year stays up. */
const YEAR_STAYS_S = 2.6;
/** Sparks take about 1 / this many seconds to reach their place in a digit. */
const FORMING = 4.2;
const LIGHT_LASTS_S = 1.1;
/** Seconds between two launches: at least this, and up to this much more. */
const PAUSE_S = 0.5;
const PAUSE_MORE_S = 2;
const MAX_ROCKETS = 4;
/** After a pause (hidden tab, slow frame) the show continues, not jumps. */
const MAX_STEP_S = 0.05;
const FADE_OUT_MS = 450;

const ease = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);

export interface Fireworks {
  readonly rockets: readonly Rocket[];
  readonly sparks: readonly Spark[];
  readonly lights: readonly Light[];
  /** True from the launch of the year until its last spark is out. */
  readonly spelling: boolean;
  resize(width: number, height: number): void;
  setStyle(style: FireworksStyle): void;
  /** Launch one rocket per shape; their sparks form the shapes and let go together. */
  spell(shapes: readonly (readonly Point[])[]): void;
  launch(): void;
  /** Fire one from one spot to go off at another, after this many seconds. */
  shoot(from: Point, to: Point, seconds: number): void;
  burst(x: number, y: number, kind: BurstKind, color: Rgb): void;
  /**
   * Move everything. Once the number is over, it launches ordinary rockets now
   * and then.
   */
  step(seconds: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  /**
   * Draw the rockets that were just fired by hand, for in front of the page.
   * They fly away into the distance, behind it.
   */
  drawNear(ctx: CanvasRenderingContext2D): void;
  clear(): void;
}

/**
 * How much faster than on average a rocket rises when it leaves. One that is
 * fired by hand flies straighter, and goes off while it is still on its way up.
 */
const steepness = (whole = false) => (whole ? 1.3 : 2);

/** The angle above level, in radians, at which a rocket fired by hand leaves to get there. */
export function angleOfFire(from: Point, to: Point): number {
  return Math.atan2((from.y - to.y) * steepness(true), Math.abs(to.x - from.x));
}

export function createFireworks(random: () => number = Math.random): Fireworks {
  let rockets: Rocket[] = [];
  let sparks: Spark[] = [];
  let lights: Light[] = [];
  let [width, height] = [0, 0];
  let style = STYLES.dark;
  let spelling = false;
  /** Seconds until the digits let go of their sparks. */
  let holding = 0;
  let nextLaunch = PAUSE_S;

  const between = (low: number, high: number) => low + random() * (high - low);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
  /** Bursts are smaller on a phone. */
  const scale = () => Math.min(1.15, Math.max(0.6, Math.min(width, height) / 800));

  /** `more` can delay it, or give it a shape. */
  function send(from: Point, to: Point, rise: number, color: Rgb, more: Partial<Rocket> = {}) {
    const climb = from.y - to.y;
    const speed = (climb * steepness(more.whole)) / rise;
    rockets.push({
      ...from,
      vx: (to.x - from.x) / rise,
      vy: -speed,
      gravity: (2 * (speed - climb / rise)) / rise,
      fuse: rise,
      wait: 0,
      color,
      shape: null,
      whole: false,
      flown: 0,
      ...more,
    });
  }

  function addSpark(from: Point, vx: number, vy: number, color: Rgb, more: Partial<Spark>): void {
    sparks.push({
      x: from.x,
      y: from.y,
      vx,
      vy,
      tailX: from.x,
      tailY: from.y,
      follow: 8,
      drag: 1.9,
      gravity: 70,
      age: 0,
      life: between(1.1, 1.7),
      size: between(1.7, 2.7),
      color,
      phase: random() * 6,
      home: null,
      ...more,
    });
  }

  function burst(x: number, y: number, kind: BurstKind, color: Rgb): void {
    const power = between(270, 360) * scale();
    const from = { x, y };
    lights.push({ x, y, color, strength: 1 });
    if (kind === 'ring') {
      const [tilt, flat] = [random() * Math.PI, between(0.35, 0.8)];
      for (let i = 0; i < 44; i++) {
        const around = (i / 44) * Math.PI * 2;
        const [across, along] = [Math.cos(around) * power, Math.sin(around) * power * flat];
        const vx = across * Math.cos(tilt) - along * Math.sin(tilt);
        addSpark(from, vx, across * Math.sin(tilt) + along * Math.cos(tilt), color, {});
      }
      for (let i = 0; i < 16; i++) {
        const around = random() * Math.PI * 2;
        const speed = power * 0.3 * random();
        addSpark(from, Math.cos(around) * speed, Math.sin(around) * speed, style.accent, {
          life: 0.8,
        });
      }
      return;
    }
    const willow = kind === 'willow';
    const [inner, count] = [pick(style.colors), willow ? 70 : 130];
    for (let i = 0; i < count; i++) {
      const around = random() * Math.PI * 2;
      // A ball of sparks seen from the side, with a second color at its core.
      const out = Math.sqrt(1 - random() ** 2);
      const core = !willow && i % 3 === 0;
      const speed = power * out * (core ? 0.5 : between(0.8, 1.05));
      addSpark(from, Math.cos(around) * speed, Math.sin(around) * speed, core ? inner : color, {
        ...(willow && { follow: 4.5, drag: 2.3, gravity: 95, life: between(1.9, 2.7) }),
      });
    }
  }

  function form(from: Rocket, shape: readonly Point[]): void {
    // The bigger the digits, the further apart their sparks, and the bigger those are.
    const size = (2 + width * 0.0011) * (style.glow ? 1 : 1.45);
    lights.push({ x: from.x, y: from.y, color: from.color, strength: 1 });
    for (const home of shape) {
      const color = random() < 0.12 ? style.accent : from.color;
      addSpark(from, 0, 0, color, { home, life: between(1, 1.7), size: size * between(0.8, 1.2) });
    }
    // The rest of the burst, which the digit is left standing in.
    for (let i = 0; i < 60; i++) {
      const around = random() * Math.PI * 2;
      const speed = between(140, 480) * scale();
      addSpark(from, Math.cos(around) * speed, Math.sin(around) * speed, from.color, {
        life: between(0.6, 1.1),
        size: 1.8,
      });
    }
  }

  function launch(): void {
    if (width === 0 || rockets.length >= MAX_ROCKETS) return;
    // High up, where the page has the least in front of them.
    const to = { x: width * between(0.05, 0.95), y: height * between(0.05, 0.3) };
    const from = { x: to.x + between(-60, 60), y: height + 12 };
    send(from, to, RISE_S * between(0.9, 1.25), pick(style.colors));
  }

  function stepSpark(spark: Spark, seconds: number): void {
    spark.tailX += (spark.x - spark.tailX) * ease(spark.follow, seconds);
    spark.tailY += (spark.y - spark.tailY) * ease(spark.follow, seconds);
    const { home } = spark;
    if (home) {
      spark.x += (home.x - spark.x) * ease(FORMING, seconds);
      spark.y += (home.y - spark.y) * ease(FORMING, seconds);
      spark.phase += 7 * seconds;
      if (holding > 0) return;
      // Let go: the digits crumble and rain down.
      Object.assign(spark, { home: null, vx: between(-26, 26), vy: between(-34, 12), follow: 6 });
    }
    spark.age += seconds;
    spark.vx *= Math.exp(-spark.drag * seconds);
    spark.vy = spark.vy * Math.exp(-spark.drag * seconds) + spark.gravity * seconds;
    spark.x += spark.vx * seconds;
    spark.y += spark.vy * seconds;
    spark.phase += 16 * seconds;
  }

  return {
    get rockets() {
      return rockets;
    },
    get sparks() {
      return sparks;
    },
    get lights() {
      return lights;
    },
    get spelling() {
      return spelling;
    },

    resize(nextWidth, nextHeight) {
      [width, height] = [nextWidth, nextHeight];
    },
    setStyle(next) {
      style = next;
    },

    spell(shapes) {
      if (shapes.length === 0) return;
      spelling = true;
      holding = DIGIT_EVERY_S * (shapes.length - 1) + DIGIT_RISE_S + YEAR_STAYS_S;
      shapes.forEach((shape, index) => {
        const middle = (axis: 'x' | 'y') => {
          const spots = shape.map((point) => point[axis]);
          return (Math.min(...spots) + Math.max(...spots)) / 2;
        };
        const color = style.colors[index % style.colors.length]!;
        const to = { x: middle('x'), y: middle('y') };
        const wait = index * DIGIT_EVERY_S;
        send({ x: to.x, y: height + 12 }, to, DIGIT_RISE_S, color, { wait, shape });
      });
    },

    launch,
    shoot: (from, to, seconds) => send(from, to, seconds, pick(style.colors), { whole: true }),
    burst,

    step(seconds) {
      holding -= seconds;
      for (const rocket of rockets) {
        if (rocket.wait > 0) {
          rocket.wait -= seconds;
          continue;
        }
        rocket.fuse -= seconds;
        rocket.flown += seconds;
        rocket.x += rocket.vx * seconds;
        rocket.y += rocket.vy * seconds + (rocket.gravity * seconds ** 2) / 2;
        rocket.vy += rocket.gravity * seconds;
        if (rocket.fuse <= 0) {
          if (rocket.shape) form(rocket, rocket.shape);
          else burst(rocket.x, rocket.y, pick(['ball', 'ball', 'ring', 'willow']), rocket.color);
          continue;
        }
        // A shower of sparks behind it, the most behind the rockets of the digits.
        const shower = rocket.shape
          ? { count: 200, wide: 26, life: 0.75 }
          : { count: 60, wide: 14, life: 0.45 };
        for (let due = shower.count * seconds; due > random(); due--) {
          const color = rocket.shape && random() < 0.4 ? rocket.color : GOLD;
          const aside = between(-shower.wide, shower.wide);
          // Out of the back of a whole rocket, which isn't always below it.
          const back = rocket.whole ? ROCKET_LENGTH / 2 / Math.hypot(rocket.vx, rocket.vy) : 0;
          const from = { x: rocket.x - rocket.vx * back, y: rocket.y - rocket.vy * back };
          addSpark(from, aside, between(10, 70), color, {
            life: shower.life * between(0.5, 1),
            size: 1.4,
          });
        }
      }
      rockets = rockets.filter((rocket) => rocket.fuse > 0);
      for (const spark of sparks) stepSpark(spark, seconds);
      sparks = sparks.filter((spark) => spark.age < spark.life);
      for (const light of lights) light.strength -= seconds / LIGHT_LASTS_S;
      lights = lights.filter((light) => light.strength > 0);
      if (spelling) {
        spelling = rockets.length > 0 || sparks.length > 0;
        return;
      }
      nextLaunch -= seconds;
      if (nextLaunch > 0) return;
      launch();
      // Now and then, two at once.
      if (random() < 0.25) launch();
      nextLaunch = PAUSE_S + random() * PAUSE_MORE_S;
    },

    draw(ctx) {
      const { glow, pixels } = style;
      ctx.lineCap = 'round';
      ctx.globalCompositeOperation = glow ? 'lighter' : 'source-over';
      const streak = (from: Point, to: Point, size: number, color: Rgb, alpha: number) => {
        ctx.globalAlpha = alpha;
        if (pixels) {
          const side = Math.max(2, Math.round(size));
          ctx.fillStyle = `rgb(${color.join(' ')})`;
          ctx.fillRect(Math.round(to.x / 2) * 2, Math.round(to.y / 2) * 2, side, side);
          return;
        }
        ctx.strokeStyle = `rgb(${color.join(' ')})`;
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        // A hair longer than nothing, so a spark at rest is still a dot.
        ctx.lineTo(to.x + 0.01, to.y);
        ctx.stroke();
      };
      for (const rocket of rockets) {
        const { x, y, vy, wait, color, shape } = rocket;
        if (wait > 0) continue;
        if (rocket.whole) {
          if (nearness(rocket) < 1) drawRocket(ctx, rocket, pixels);
          continue;
        }
        const [size, trail] = shape ? [4.5, 0.06] : [2.4, 0.03];
        const tail = { x, y: y - vy * trail };
        if (glow) streak(tail, { x, y }, size * 3.6, color, 0.3);
        streak(tail, { x, y }, size, color, 0.95);
        if (glow) streak({ x, y }, { x, y }, size, WHITE, 0.9);
      }
      for (const spark of sparks) {
        const left = 1 - spark.age / spark.life;
        const twinkle = 0.78 + 0.22 * Math.sin(spark.phase);
        const alpha = pixels ? Number(left > 0.12) : Math.min(1, left * 1.9) * twinkle;
        const tail = { x: spark.tailX, y: spark.tailY };
        if (glow) streak(tail, spark, spark.size * 3.6, spark.color, alpha * 0.24);
        streak(tail, spark, spark.size, spark.color, alpha);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },

    drawNear(ctx) {
      for (const rocket of rockets) {
        const near = nearness(rocket);
        if (near === 0) continue;
        drawRocket(ctx, rocket, style.pixels, near);
        if (style.pixels) continue;
        // The start of its trail.
        const speed = Math.hypot(rocket.vx, rocket.vy);
        const [ax, ay] = [rocket.vx / speed, rocket.vy / speed];
        const long = Math.min(46, rocket.flown * speed);
        ctx.lineCap = 'round';
        for (const [part, size] of [
          [1, 1.6],
          [0.55, 2.8],
        ] as const) {
          ctx.globalAlpha = 0.45 * near;
          ctx.strokeStyle = FLAME;
          ctx.lineWidth = size;
          ctx.beginPath();
          ctx.moveTo(rocket.x - ax * 12, rocket.y - ay * 12);
          ctx.lineTo(rocket.x - ax * (12 + long * part), rocket.y - ay * (12 + long * part));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    },

    clear() {
      rockets = [];
      sparks = [];
      lights = [];
      spelling = false;
      nextLaunch = PAUSE_S;
    },
  };
}

/** For how long a rocket fired by hand stays in front of the page, and fades behind it. */
const NEAR_S = 0.3;
const PASSING_S = 0.3;

/** 1 while a rocket is in front of the page, 0 once it is behind it. */
function nearness({ whole, flown }: Rocket): number {
  return whole ? Math.min(1, Math.max(0, (NEAR_S + PASSING_S - flown) / PASSING_S)) : 0;
}

const ROCKET_LENGTH = 17;
const NOSE = '#fff4dc';
const FLAME = '#ffb03a';

/** A little rocket with a nose, fins and a flame, pointing where it goes. */
function drawRocket(
  ctx: CanvasRenderingContext2D,
  rocket: Rocket,
  pixels: boolean,
  alpha = 1,
): void {
  const { x, y, vx, vy } = rocket;
  const color = `rgb(${rocket.color.join(' ')})`;
  const half = ROCKET_LENGTH / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'source-over';
  if (pixels) {
    const speed = Math.hypot(vx, vy);
    [NOSE, color, color, color, FLAME].forEach((part, index) => {
      const along = (half - index * 4) / speed;
      ctx.fillStyle = part;
      ctx.fillRect(
        Math.round((x + vx * along) / 2) * 2,
        Math.round((y + vy * along) / 2) * 2,
        4,
        4,
      );
    });
    ctx.restore();
    return;
  }
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(vy, vx));
  const shape = (fill: string, ...points: [number, number][]) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (const point of points) ctx.lineTo(...point);
    ctx.fill();
  };
  const flame = 7 + 3 * Math.sin(rocket.fuse * 70);
  shape(FLAME, [-half + 1, -2.4], [-half - flame, 0], [-half + 1, 2.4]);
  shape(color, [-half + 6, 0], [-half - 1.5, -5.5], [-half + 1, 0], [-half - 1.5, 5.5]);
  shape(color, [-half, -2.8], [half - 5, -2.8], [half - 5, 2.8], [-half, 2.8]);
  shape(NOSE, [half - 5, -2.8], [half + 1, 0], [half - 5, 2.8]);
  shape(NOSE, [-1.5, -2.8], [1, -2.8], [1, 2.8], [-1.5, 2.8]);
  ctx.restore();
}

/** Where the digits go: across the upper part of the page, and not huge on a big screen. */
export function numberBox(digits: number, width: number, height: number) {
  // A shorter number isn't any taller than a year.
  const cell = Math.min(width * 0.86, height * 1.05, 760) / Math.max(4, digits);
  return { x: (width - cell * digits) / 2, cell, middle: height * 0.38 };
}

/** The points that make up each digit of a number: its shape, filled with an even grid. */
function digitShapes(number: number, width: number, height: number, font: string): Point[][] {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  const digits = [...String(number)];
  const box = numberBox(digits.length, width, height);
  const { cell } = box;
  const size = cell * 1.5;
  canvas.width = Math.ceil(cell);
  canvas.height = Math.ceil(size);
  const step = Math.max(4.5, cell / 17);
  // Not quite on the grid, so they look like sparks and not like a sign.
  const shift = () => (Math.random() - 0.5) * step * 0.7;
  return digits.map((digit, index) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = `800 ${size}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(digit, cell / 2, size / 2, cell);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const points: Point[] = [];
    for (let y = step / 2; y < canvas.height; y += step) {
      for (let x = step / 2; x < canvas.width; x += step) {
        const alpha = data[(Math.floor(y) * canvas.width + Math.floor(x)) * 4 + 3]!;
        if (alpha > 110) {
          points.push({
            x: box.x + index * cell + x + shift(),
            y: box.middle - size / 2 + y + shift(),
          });
        }
      }
    }
    return points;
  });
}

const SHOWN_KEY = 'appwatch:fireworks-shown:v1';
let lastShown = '';

/** Whether this visit hasn't had this number yet. Reloading doesn't bring it back. */
export function isFirstShowing(number: string): boolean {
  if (lastShown === number) return false;
  lastShown = number;
  try {
    if (sessionStorage.getItem(SHOWN_KEY) === number) return false;
    sessionStorage.setItem(SHOWN_KEY, number);
  } catch {
    // Without storage, it shows again after a reload.
  }
  return true;
}

export interface FireworksScene {
  readonly lights: readonly Light[];
  /** Whether it is showing the number. */
  readonly spelling: boolean;
  /** Fire one from one spot on the visible page to another, in this many seconds. */
  shoot(from: Point, to: Point, seconds: number): void;
  /** Whether any of those are still in front of the page, and draw them there. */
  readonly hasNear: boolean;
  drawNear(ctx: CanvasRenderingContext2D): void;
  /** Start, with the number if it's the first time, or stop after the fade-out. */
  setActive(on: boolean): void;
  refreshTheme(): void;
  destroy(): void;
}

export function createFireworksScene(
  canvas: HTMLCanvasElement,
  occasion: Occasion,
): FireworksScene | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const show = createFireworks();
  let [width, height, ratio] = [0, 0, 1];
  let active = false;
  let frame = 0;
  let last = 0;
  /** How far the page is dimmed behind the number, 0 to 1. */
  let dim = 0;
  let backdrop = '#000';
  let stopTimer: ReturnType<typeof setTimeout> | undefined;

  function resize(): void {
    const [nextWidth, nextHeight] = [canvas.clientWidth, window.innerHeight];
    if (nextWidth === 0 || nextHeight === 0) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    [width, height] = [nextWidth, nextHeight];
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    show.resize(width, height);
  }

  function refreshTheme(): void {
    const theme = document.documentElement.getAttribute('data-theme');
    show.setStyle(styleFor(occasion, theme));
    backdrop = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  }

  function tick(time: number): void {
    const seconds = Math.min(MAX_STEP_S, Math.max(0, (time - last) / 1000));
    last = time;
    show.step(seconds);
    // Until the digits let go: rockets on their way, or sparks in their places.
    const holding = show.rockets.length > 0 || show.sparks.some(({ home }) => home);
    dim += (Number(show.spelling && holding) - dim) * ease(3.5, seconds);
    canvas.classList.toggle('is-front', show.spelling);
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx!.clearRect(0, 0, width, canvas.height);
    if (show.spelling) {
      ctx!.globalAlpha = dim * 0.72;
      ctx!.fillStyle = backdrop;
      ctx!.fillRect(0, 0, width, canvas.height);
      ctx!.globalAlpha = 1;
    }
    show.draw(ctx!);
    frame = requestAnimationFrame(tick);
  }

  function run(): void {
    if (frame || document.hidden) return;
    resize();
    const number = numberFor(occasion, new Date());
    if (isFirstShowing(`${occasion} ${number}`)) {
      const font = getComputedStyle(document.body).fontFamily;
      show.spell(digitShapes(number, width, height, font));
    }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function halt(): void {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  const listening = new AbortController();
  const onVisibility = () => {
    if (document.hidden) halt();
    else if (active) run();
  };
  document.addEventListener('visibilitychange', onVisibility, { signal: listening.signal });
  window.addEventListener('resize', () => active && resize(), { signal: listening.signal });
  refreshTheme();

  const scene: FireworksScene = {
    get lights() {
      return show.lights;
    },
    get spelling() {
      return show.spelling;
    },
    get hasNear() {
      return show.rockets.some((rocket) => nearness(rocket) > 0);
    },
    shoot: show.shoot,
    drawNear: show.drawNear,
    setActive(on) {
      active = on;
      clearTimeout(stopTimer);
      if (on) return run();
      stopTimer = setTimeout(() => {
        halt();
        show.clear();
        dim = 0;
        canvas.classList.remove('is-front');
        ctx.clearRect(0, 0, width, canvas.height);
      }, FADE_OUT_MS);
    },
    refreshTheme,
    destroy() {
      clearTimeout(stopTimer);
      halt();
      listening.abort();
    },
  };
  return scene;
}
