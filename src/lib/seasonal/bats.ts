/**
 * The bats of Halloween. Some of them flutter around behind the page all the time. A swarm comes
 * in once, forms the word BOO! in front of it, and bursts towards us. They also fly out of
 * pumpkins (see Pumpkins.tsx), and some follow Dan when he rides on his broom.
 * Nothing runs while the tab is hidden or they are off.
 */

import { createBatPainter } from './batShapes.ts';
import type { BatPainter, BatTint } from './batShapes.ts';
import { digitsOf, isFirstShowing } from './digits.ts';
import type { Digit } from './digits.ts';
import { during, mix } from './drawing.ts';
import type { Point } from './fireworks.ts';

/** One bat per this many square pixels behind the page. */
const AREA_PER_BAT = 88_000;
const MOST = 18;
const LEAST = 5;
export const batCount = (width: number, height: number) =>
  Math.round(Math.min(MOST, Math.max(LEAST, (width * height) / AREA_PER_BAT)));

const MAX_STEP_S = 0.05;
/**
 * Pixels per CSS pixel. The word is as sharp as the screen, and bats that fly by don't have to be:
 * that is a whole window to paint, every time.
 */
const [SHARP, QUICK] = [2, 1.5] as const;
const FADE_OUT_MS = 450;
const TAU = Math.PI * 2;
/** They leave and come back this far outside the edges. */
const MARGIN = 40;
/** They keep away from the pointer. */
const SHY = 120;

const WORD = 'BOO!';
/** How long a bat takes to its place in the word, how much later the next letter is, and how long all of it stays. */
const COMES_S = 1.75;
const LETTER_S = 0.26;
const STAYS_S = 2.5;
/** It pulls back before it bursts, for this long. */
const WINDS_UP_S = 0.28;
const BURSTS_S = 1.05;
/** How many follow Dan. */
const ESCORT = 5;

interface Bat extends Point {
  vx: number;
  vy: number;
  size: number;
  /** Where its wings are, and how many beats it has per second. */
  beat: number;
  rate: number;
  tint: number;
}

/** One behind the page, on its way to somewhere. */
interface Roamer extends Bat {
  goal: Point;
  /** For how long it still means to go there, and how much it glides. */
  left: number;
  glides: number;
}

/** One in front of it that flies away, or after Dan. */
interface Near extends Bat {
  age: number;
  /** When it is gone, or null if it follows him: that place behind him then. */
  lasts: number | null;
  place: Point;
}

/** One that is a part of the word. */
interface Speller extends Point {
  from: Point;
  /** Where it goes through on its way. */
  first: Point;
  then: Point;
  delay: number;
  time: number;
  size: number;
  beat: number;
  rate: number;
  tint: number;
  /** Which way it goes in the end. */
  out: Point;
}

/** The hole in the middle of a letter: an eye looks out of it. */
interface Eye extends Point {
  wide: number;
  high: number;
}

export interface BatStyle {
  /** From the ones that are lit up from below to those further up. */
  tints: readonly BatTint[];
  roams: BatTint;
  backdrop: string;
  eye: { color: string; edge: string; pupil: string };
}

const DARK: BatStyle = {
  tints: ['#ff9d45', '#f58a63', '#d587a6', '#b18ae0', '#a48bff'].map((color) => ({
    color,
    eyes: '#2a1440',
  })),
  roams: { color: '#6c5c9c', eyes: '#ffb04a' },
  backdrop: '#131518',
  eye: { color: '#ffd24a', edge: '#ff8a1f', pupil: '#1a0f26' },
};
const LIGHT: BatStyle = {
  tints: ['#dd5f0c', '#bf4a34', '#8f3c63', '#64348a', '#4a2f96'].map((color) => ({
    color,
    eyes: '#ffe2b0',
  })),
  roams: { color: '#7d6ba6', eyes: '#fff0cf' },
  backdrop: '#f5f6f8',
  eye: { color: '#ffc531', edge: '#e06a00', pupil: '#24123a' },
};
const PAINT: BatStyle = {
  tints: [{ color: '#000000', eyes: '#ffff00' }],
  roams: { color: '#000000', eyes: '#ff0000' },
  backdrop: '#c0c0c0',
  eye: { color: '#ffff00', edge: '#ff8000', pupil: '#000000' },
};
export const batStyle = (theme: string | null): BatStyle =>
  theme === 'ms-paint' ? PAINT : theme === 'light' ? LIGHT : DARK;

/** Where the word goes: a bit above the middle, as big as it can be. */
export function wordBox(width: number, height: number) {
  const cell = Math.min((width * 0.92) / WORD.length, height * 0.5, 330);
  return { x: (width - cell * WORD.length) / 2, cell, middle: height * 0.42 };
}

/** Places next to each other for bats that are `size` wide, all over a letter. */
export function placesIn(letter: Digit, size: number, random: () => number): Point[] {
  const [across, down] = [size * 0.62, size * 0.47];
  const places: Point[] = [];
  let row = 0;
  for (let y = letter.top; y < letter.top + letter.height; y += down, row++) {
    for (let x = letter.left + (row % 2 ? across / 2 : 0); x < letter.left + letter.width;) {
      if (letter.has(x, y)) {
        const loose = size * 0.09;
        places.push({ x: x + (random() - 0.5) * loose, y: y + (random() - 0.5) * loose });
      }
      x += across;
    }
  }
  return places;
}

/** The hole in the middle of a letter, if it has one there. */
export function holeIn({ left, top, width, height, has }: Digit): Eye | null {
  const [x, y] = [left + width / 2, top + height / 2];
  const reach = (dx: number, dy: number, most: number) => {
    for (let far = 0; far < most; far++) if (has(x + dx * far, y + dy * far)) return far;
    return null;
  };
  const sides = [reach(-1, 0, width / 2), reach(1, 0, width / 2)];
  const ends = [reach(0, -1, height / 2), reach(0, 1, height / 2)];
  if ([...sides, ...ends].some((far) => far === null || far < 2)) return null;
  const [[a, b], [c, d]] = [sides, ends] as [[number, number], [number, number]];
  return { x: x + (b - a) / 2, y: y + (d - c) / 2, wide: a + b, high: c + d };
}

export interface BatScene {
  /** Whether the word is in front of the page. */
  readonly spelling: boolean;
  /** Let some of them fly up from that spot of the window. */
  release(x: number, y: number, count: number): void;
  /** Some follow him there while he rides on his broom, or leave him (null). `way` is where he goes. */
  escort(leader: (Point & { way: number }) | null): void;
  /** Let them fly (or go on with that), with the word if it's the first time, or stop after the fade-out. */
  setActive(on: boolean): void;
  refreshTheme(): void;
  destroy(): void;
}

/** `canvas` is behind the page, and `front` in front of it. */
export function createBatScene(
  canvas: HTMLCanvasElement,
  front: HTMLCanvasElement,
  random: () => number = Math.random,
): BatScene | null {
  const [ctx, over] = [canvas.getContext('2d'), front.getContext('2d')];
  if (!ctx || !over) return null;
  const between = (least: number, most: number) => least + random() * (most - least);

  let [width, height, ratio] = [0, 0, 1];
  let style = DARK;
  let pixels = false;
  let painter: BatPainter = createBatPainter(false);
  let active = false;
  let frame = 0;
  let last = 0;
  const roamers: Roamer[] = [];
  let nears: Near[] = [];
  let word: { bats: Speller[]; eyes: Eye[]; time: number; all: number; middle: Point } | null =
    null;
  let leader: (Point & { way: number }) | null = null;
  let pointer: (Point & { time: number }) | null = null;
  let dim = 0;
  let frontUsed = false;
  let stopTimer: ReturnType<typeof setTimeout> | undefined;

  /** Anywhere, but more often in the upper half, where there is more to see of them. */
  const somewhere = (): Point => ({
    x: between(-MARGIN, width + MARGIN),
    y: height * (0.04 + 0.86 * random() ** 1.35),
  });

  function newRoamer(anywhere: boolean): Roamer {
    const start = somewhere();
    if (!anywhere) start.x = random() < 0.5 ? -MARGIN : width + MARGIN;
    const size = between(15, 30);
    return {
      ...{ ...start, vx: 0, vy: 0, size, goal: somewhere(), left: between(2, 6), glides: 0 },
      ...{ beat: random(), rate: between(5.2, 6.8) * Math.sqrt(22 / size), tint: 0 },
    };
  }

  function roam(bat: Roamer, seconds: number, now: number): void {
    bat.left -= seconds;
    const [dx, dy] = [bat.goal.x - bat.x, bat.goal.y - bat.y];
    const far = Math.hypot(dx, dy) || 1;
    if (bat.left < 0 || far < 50) {
      bat.goal = somewhere();
      bat.left = between(3, 8);
    }
    // The smaller ones are further away, and seem to be slower.
    const fast = 40 + 3.4 * bat.size;
    let [ax, ay] = [(dx / far) * fast - bat.vx, (dy / far) * fast * 0.75 - bat.vy];
    let hurry = 1.5;
    if (pointer && now - pointer.time < 1500) {
      const [awayX, awayY] = [bat.x - pointer.x, bat.y - pointer.y];
      const away = Math.hypot(awayX, awayY) || 1;
      if (away < SHY) {
        const push = 420 * (1 - away / SHY);
        ax += (awayX / away) * push;
        ay += (awayY / away) * push;
        hurry = 4;
      }
    }
    bat.vx += ax * hurry * seconds;
    bat.vy += ay * hurry * seconds;
    // On the way down it stops flapping now and then.
    const rests = bat.vy > 14 ? 1 : 0;
    bat.glides += (rests - bat.glides) * (1 - Math.exp(-4 * seconds));
    bat.beat += bat.rate * (1 - 0.72 * bat.glides) * seconds;
    // Every beat lifts it a bit, and it zigzags.
    const lift = Math.cos(bat.beat * TAU) * 16 * (1 - bat.glides);
    const weave = Math.sin(now * 0.0021 + bat.size * 9) * 34;
    bat.x += bat.vx * seconds;
    bat.y += (bat.vy + lift + weave) * seconds;
  }

  /** From below, around the page and to their places, letter by letter. */
  function spell(): void {
    const box = wordBox(width, height);
    const font = getComputedStyle(document.body).fontFamily;
    const letters = digitsOf(WORD, box, font);
    const size = Math.max(9, box.cell * 0.094);
    const middle = { x: width / 2, y: box.middle };
    const top = box.middle - box.cell * 0.55;
    const bats = letters.flatMap((letter, index) => {
      const side = index < WORD.length / 2 ? -1 : 1;
      return placesIn(letter, size, random).map((place): Speller => {
        const spread = between(-0.16, 0.16) * width;
        const low = between(20, 160);
        const angle = Math.atan2(place.y - middle.y, place.x - middle.x) + between(-0.35, 0.35);
        const fast = between(0.55, 1.25) * Math.max(width, height);
        const lit = (place.y - top) / (box.cell * 1.1) + between(-0.13, 0.13);
        return {
          ...place,
          from: { x: middle.x + side * width * 0.3 + spread, y: height + low },
          first: { x: middle.x + side * width * between(0.5, 0.75), y: height * between(0.3, 0.6) },
          then: { x: middle.x - side * between(0, 0.35) * width, y: between(-0.25, 0.1) * height },
          delay: index * LETTER_S + between(0, 0.45),
          time: COMES_S * between(0.88, 1.12),
          size: size * between(0.9, 1.15),
          ...{ beat: random(), rate: between(5.5, 8) },
          tint: Math.round((1 - Math.min(1, Math.max(0, lit))) * (style.tints.length - 1)),
          out: { x: Math.cos(angle) * fast, y: Math.sin(angle) * fast },
        };
      });
    });
    if (bats.length === 0) return;
    const eyes = letters.map(holeIn).filter((eye, i) => eye !== null && WORD[i] === 'O') as Eye[];
    const formed = (WORD.length - 1) * LETTER_S + 0.45 + COMES_S * 1.12;
    word = { bats, eyes, time: 0, all: formed + STAYS_S, middle };
  }

  function drawWord(target: CanvasRenderingContext2D): void {
    if (!word) return;
    const { bats, eyes, time, all, middle } = word;
    const burst = time - all;
    const winds = during(burst, -WINDS_UP_S, 0);
    const out = Math.max(0, burst) / BURSTS_S;
    // Fast at first, and slower the closer they are to us.
    const gone = 1 - (1 - Math.min(1, out)) ** 2.2;
    target.globalAlpha = 1 - during(out, 0.55, 1);
    for (const bat of bats) {
      const part = Math.min(1, Math.max(0, (time - bat.delay) / bat.time));
      if (part === 0) continue;
      const done = 1 - (1 - part) ** 1.9;
      const on = 1 - done;
      const curve = (axis: 'x' | 'y') =>
        bat.from[axis] * on ** 3 +
        3 * bat.first[axis] * done * on ** 2 +
        3 * bat.then[axis] * done ** 2 * on +
        bat[axis] * done ** 3;
      const beat = bat.beat + bat.rate * time;
      const loose = part === 1 ? 1 : 0;
      const hovers = Math.cos(beat * TAU) * 0.055 * bat.size * loose;
      const near = 1 - 0.07 * winds;
      const x = middle.x + (curve('x') - middle.x) * near + bat.out.x * gone;
      const y = middle.y + (curve('y') + hovers - middle.y) * near + bat.out.y * gone;
      const size = bat.size * (1 + 1.1 * (1 - done)) * (1 + 3.4 * gone);
      const lean = part < 1 ? 0.5 * on * Math.sin(bat.beat * 9 + time * 4) : 0;
      painter.draw(target, style.tints[bat.tint] ?? style.tints[0]!, x, y, size, beat, lean);
    }
    target.globalAlpha = 1;
    for (const eye of eyes) drawEye(target, eye, time - all);
  }

  /** It opens once the word is there, looks to one side and to the other, blinks, and stares at us. */
  function drawEye(target: CanvasRenderingContext2D, eye: Eye, left: number): void {
    const since = left + STAYS_S;
    const blink = Math.abs(since - 1.5) < 0.09 ? Math.abs(since - 1.5) / 0.09 : 1;
    const open = during(since, 0.05, 0.3) * blink * (1 - during(left, -0.1, 0.04));
    if (open < 0.02) return;
    const [wide, high] = [eye.wide * 0.34, eye.high * 0.36 * open];
    const looks =
      0.42 * (during(since, 0.5, 0.62) - 2 * during(since, 0.95, 1.1) + during(since, 1.55, 1.7));
    const shape = (more: number) => {
      target.beginPath();
      target.moveTo(eye.x, eye.y - high - more);
      target.quadraticCurveTo(eye.x + (wide + more) * 2, eye.y, eye.x, eye.y + high + more);
      target.quadraticCurveTo(eye.x - (wide + more) * 2, eye.y, eye.x, eye.y - high - more);
    };
    target.save();
    target.fillStyle = style.eye.edge;
    shape(eye.wide * 0.055);
    target.fill();
    target.fillStyle = style.eye.color;
    shape(0);
    target.fill();
    target.clip();
    target.fillStyle = style.eye.pupil;
    target.beginPath();
    const stare = 1 + 0.5 * during(since, 1.6, 1.75);
    target.ellipse(eye.x + looks * wide, eye.y, wide * 0.3 * stare, eye.high * 0.24, 0, 0, TAU);
    target.fill();
    target.restore();
  }

  function stepNear(bat: Near, seconds: number, now: number): void {
    bat.age += seconds;
    bat.beat += bat.rate * seconds;
    if (bat.lasts === null && leader) {
      // After him, each to its own place.
      const goal = {
        x: leader.x - leader.way * bat.place.x + Math.sin(now * 0.004 + bat.place.y) * 9,
        y: leader.y + bat.place.y + Math.sin(now * 0.0057 + bat.place.x) * 11,
      };
      const [dx, dy] = [goal.x - bat.x, goal.y - bat.y];
      const far = Math.hypot(dx, dy) || 1;
      const fast = Math.min(760, far * 4.6);
      const turns = 1 - Math.exp(-7 * seconds);
      bat.vx += ((dx / far) * fast - bat.vx) * turns;
      bat.vy += ((dy / far) * fast - bat.vy) * turns;
    } else {
      bat.vy -= 90 * seconds;
      bat.vx += Math.sin(now * 0.006 + bat.size * 7) * 190 * seconds;
    }
    bat.x += bat.vx * seconds;
    bat.y += (bat.vy + Math.cos(bat.beat * TAU) * 22) * seconds;
  }

  /** What is in front of the page: the word, and those that have something to do there. */
  function drawFront(): void {
    const spelling = word !== null;
    const needed = spelling || nears.length > 0 || dim > 0.01;
    if (!needed && !frontUsed) return;
    const fine = Math.min(ratio, spelling || dim > 0.01 ? SHARP : QUICK);
    const [wide, high] = [Math.round(width * fine), Math.round(height * fine)];
    if (needed && (front.width !== wide || front.height !== high)) {
      Object.assign(front, { width: wide, height: high });
    }
    over!.setTransform(1, 0, 0, 1, 0, 0);
    over!.clearRect(0, 0, front.width, front.height);
    over!.setTransform(fine, 0, 0, fine, 0, 0);
    over!.imageSmoothingEnabled = !pixels;
    if (dim > 0.01) {
      over!.globalAlpha = dim * 0.78;
      over!.fillStyle = style.backdrop;
      over!.fillRect(0, 0, width, height);
      over!.globalAlpha = 1;
    }
    drawWord(over!);
    for (const bat of nears) {
      const fades = bat.lasts === null ? 1 : Math.min(1, (bat.lasts - bat.age) * 2.2);
      over!.globalAlpha = Math.max(0, Math.min(1, bat.age * 9) * fades);
      const tint = pixels ? style.roams : style.tints[bat.tint]!;
      const lean = Math.max(-0.5, Math.min(0.5, bat.vx / 700));
      const grown = Math.min(1, 0.35 + bat.age * 3);
      painter.draw(over!, tint, bat.x, bat.y, bat.size * grown, bat.beat, lean);
    }
    over!.globalAlpha = 1;
    frontUsed = needed;
    front.hidden = !needed;
  }

  function resize(): void {
    const [nextWidth, nextHeight] = [canvas.clientWidth, window.innerHeight];
    if (nextWidth === 0 || nextHeight === 0) return;
    ratio = pixels ? 1 : window.devicePixelRatio || 1;
    const before = width;
    [width, height] = [nextWidth, nextHeight];
    const fine = Math.min(ratio, QUICK);
    const [wide, high] = [Math.round(width * fine), Math.round(canvas.clientHeight * fine)];
    if (canvas.width !== wide || canvas.height !== high) {
      Object.assign(canvas, { width: wide, height: high });
    }
    // The word would be in the wrong place.
    if (word && before !== width) word = null;
    const count = batCount(width, height);
    while (roamers.length < count) roamers.push(newRoamer(false));
    roamers.length = count;
  }

  function draw(): void {
    const fine = Math.min(ratio, QUICK);
    ctx!.setTransform(fine, 0, 0, fine, 0, 0);
    ctx!.clearRect(0, 0, width, canvas.height);
    ctx!.imageSmoothingEnabled = !pixels;
    for (const bat of roamers) {
      ctx!.globalAlpha = pixels ? 1 : mix(0.55, 1, (bat.size - 15) / 15);
      const lean = Math.max(-0.45, Math.min(0.45, bat.vx / 420));
      painter.draw(ctx!, style.roams, bat.x, bat.y, bat.size, bat.beat, lean);
    }
    ctx!.globalAlpha = 1;
    drawFront();
  }

  function tick(time: number): void {
    const seconds = Math.min(MAX_STEP_S, Math.max(0, (time - last) / 1000));
    last = time;
    for (const bat of roamers) roam(bat, seconds, time);
    for (const bat of nears) stepNear(bat, seconds, time);
    nears = nears.filter(({ age, lasts }) => lasts === null || age < lasts);
    if (word) {
      word.time += seconds;
      if (word.time > word.all + BURSTS_S) word = null;
    }
    const holds = word !== null && word.time < word.all;
    dim += (Number(holds) - dim) * (1 - Math.exp(-3.5 * seconds));
    draw();
    frame = requestAnimationFrame(tick);
  }

  function run(): void {
    if (frame || document.hidden) return;
    resize();
    if (width > 0 && isFirstShowing(`halloween ${new Date().getFullYear()}`)) spell();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function halt(): void {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function clear(): void {
    [word, nears, leader, dim] = [null, [], null, 0];
    drawFront();
    ctx!.setTransform(1, 0, 0, 1, 0, 0);
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
  }

  function refreshTheme(): void {
    const theme = document.documentElement.getAttribute('data-theme');
    style = batStyle(theme);
    pixels = theme === 'ms-paint';
    painter = createBatPainter(pixels);
    for (const bat of [...nears, ...(word?.bats ?? [])]) {
      bat.tint = Math.min(bat.tint, style.tints.length - 1);
    }
    if (frame) resize();
  }

  const listening = new AbortController();
  const quietly = { passive: true, signal: listening.signal };
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) halt();
      else if (active) run();
    },
    quietly,
  );
  window.addEventListener('resize', () => active && resize(), quietly);
  window.addEventListener(
    'pointermove',
    ({ clientX: x, clientY: y, timeStamp: time }) => (pointer = { x, y, time }),
    quietly,
  );
  refreshTheme();

  return {
    get spelling() {
      return word !== null && word.time < word.all;
    },
    release(x, y, count) {
      if (!frame) return;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.62 + between(-0.22, 0.22);
        const fast = between(150, 250);
        nears.push({
          ...{ x, y, vx: Math.cos(angle) * fast, vy: Math.sin(angle) * fast },
          ...{ size: between(17, 27), beat: random(), rate: between(6.5, 9), age: -0.05 * i },
          tint: Math.floor(random() * style.tints.length),
          ...{ lasts: between(1.5, 2.3), place: { x: 0, y: 0 } },
        });
      }
    },
    escort(next) {
      if (next && !leader && frame) {
        const { way } = next;
        for (let i = 0; i < ESCORT; i++) {
          // From behind him, out of view.
          const x = Math.max(-MARGIN, Math.min(width + MARGIN, next.x - way * between(320, 560)));
          nears.push({
            ...{ x, y: next.y - between(-30, 240), vx: way * 260, vy: 0, size: between(15, 23) },
            ...{ beat: random(), rate: between(6.5, 8.5), age: 0, lasts: null },
            tint: Math.floor(random() * style.tints.length),
            place: { x: 48 + 17 * i + between(-5, 5), y: -34 + (i % 3) * 25 + between(-6, 6) },
          });
        }
      }
      leader = next;
      if (next) return;
      for (const bat of nears) if (bat.lasts === null) bat.lasts = bat.age + between(1.1, 2);
    },
    setActive(on) {
      active = on;
      clearTimeout(stopTimer);
      if (on) return run();
      word = null;
      // They go on while the canvas fades out (see .bats in components.css).
      stopTimer = setTimeout(() => {
        halt();
        clear();
      }, FADE_OUT_MS);
    },
    refreshTheme,
    destroy() {
      clearTimeout(stopTimer);
      halt();
      listening.abort();
      clear();
    },
  };
}
