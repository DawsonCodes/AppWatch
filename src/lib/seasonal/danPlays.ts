/**
 * What Dan does when he has nothing to do (see dan.ts). He stands or sits facing
 * us for all of it. Every spot is measured from where he stands, before he bends
 * his knees or sits down, and the first of two hands is the one on our left.
 */

import { drawPiece } from './danCake.ts';
import { drawBunny, drawPainted, drawSparkle, paintingTime, strokeAt } from './danEggs.ts';
import { drawFist, HAT_Y, INK, SKIN, SKIN_SHADE } from './danLooks.ts';
import type { Pose } from './danLooks.ts';
import { drawSpyglass, spyglassAt, SWINGING_S, swinging } from './danNight.ts';
import { drawBrush } from './danPaint.ts';
import { FEASTS } from './danFeasts.ts';
import { PRANKS } from './danPranks.ts';
import { SPOOKS } from './danSpooks.ts';
import { circle, smooth } from './drawing.ts';
import type { EggLook } from './eggs.ts';
import type { Point } from './fireworks.ts';
import { fillHeart } from './hearts.ts';
import { drawLeaf } from './leafShapes.ts';

export type Play =
  /** On the edge of something, with his legs over it. He may fall asleep there. */
  | 'sit'
  | 'nap'
  | 'juggle'
  | 'drink'
  | 'photo'
  | 'yoyo'
  | 'jacks'
  | 'dance'
  /** The news, with its pages, and anything small through a magnifying glass. */
  | 'read'
  | 'magnify'
  /** Rubbing his hands and blowing on them. */
  | 'warm'
  /** Lifting his hat for us. */
  | 'greet'
  /** Showing off his arms, where he is bigger than usual. */
  | 'flex'
  /** Blowing us two, on Valentine's Day. */
  | 'kiss'
  /** Both arms up, when all of the candles are out. */
  | 'cheer'
  /** A piece of the birthday cake. */
  | 'eat'
  /** At Easter: painting the egg that he is about to hide, and a bunny of chocolate. */
  | 'dye'
  | 'nibble'
  /** Behind a big leaf of a maple, in the fall. */
  | 'peekaboo'
  /** At night: a big yawn, and a look at the moon and the stars. */
  | 'yawn'
  | 'stargaze'
  /** His lantern, back and forth. */
  | 'swing'
  /** On Halloween (see danSpooks.ts): a ghost, candy, a spider, and another costume. */
  | 'haunt'
  | 'treat'
  | 'spider'
  | 'disguise'
  /** On Thanksgiving (see danFeasts.ts): pie, a football, and playing turkey. */
  | 'pie'
  | 'football'
  | 'gobble'
  /**
   * On April Fools' Day (see danPranks.ts): a can with something else in it, glasses with a nose,
   * a cushion that makes a noise, a pie to throw, and a banana.
   */
  | 'nuts'
  | 'disguised'
  | 'cushion'
  | 'creampie'
  | 'banana';

export type Hands = [Point | null, Point | null];
export type Face = Pick<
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
>;

/** What it depends on: whether it is cold, and which egg he paints. */
interface Now {
  winter: boolean;
  egg: EggLook;
}

export interface Game {
  /** How long he does it, at least and at most. */
  seconds: [least: number, most: number];
  /** He can do it sitting, too. */
  seated?: true;
  /** What is drawn isn't in his hands, but somewhere around him. */
  around?: true;
  /** `left` is how much longer he goes on. */
  hands(time: number, left: number, now: Now): Hands;
  face(time: number, now: Now): Partial<Face>;
  /** What he has in his hands. `grown` goes from 0 to 1 as he takes it out. */
  draw?(
    ctx: CanvasRenderingContext2D,
    time: number,
    hands: readonly [Point, Point],
    grown: number,
    now: Now,
  ): void;
}

/** From 0 before `from` to 1 after `to`. */
const rise = (time: number, from: number, to: number) =>
  smooth(Math.min(1, Math.max(0, (time - from) / (to - from))));
const wrap = (time: number, every: number) => ((time % every) + every) % every;
const mix = (from: Point, to: Point, part: number): Point => ({
  x: from.x + (to.x - from.x) * part,
  y: from.y + (to.y - from.y) * part,
});

// ------------------------------------------------------------------ Juggling

/** Once around for a ball: in one hand, over to the other, and back. */
const AROUND_S = 2.1;
const HELD_S = 0.42;
/** A hand catches the next one after this long. */
const CATCH_S = AROUND_S / 3;
const [OUTER, INNER, LOW, HIGH] = [17, 9, -37, 50];

function juggler(side: number, time: number): Point {
  const since = wrap(time - (side < 0 ? 0 : AROUND_S / 2), CATCH_S);
  // In with a ball, and out again without one.
  if (since < HELD_S) {
    const part = since / HELD_S;
    return { x: side * (OUTER + (INNER - OUTER) * part), y: LOW + 4 * Math.sin(part * Math.PI) };
  }
  const part = (since - HELD_S) / (CATCH_S - HELD_S);
  return { x: side * (INNER + (OUTER - INNER) * smooth(part)), y: LOW };
}

/** Where a ball is: in a hand, or in the air between them. */
export function juggled(ball: number, time: number): Point {
  const along = wrap(time + ball * CATCH_S, AROUND_S);
  const side = along < AROUND_S / 2 ? -1 : 1;
  const since = wrap(along, AROUND_S / 2);
  if (since < HELD_S) {
    const { x, y } = juggler(side, time);
    return { x, y: y - 4 };
  }
  const part = (since - HELD_S) / (AROUND_S / 2 - HELD_S);
  return {
    x: side * (INNER - (INNER + OUTER) * part),
    y: LOW - 4 - 4 * HIGH * part * (1 - part),
  };
}

// ------------------------------------------------------------------ The others

const SIP_S = 2.5;
/** Where his mouth is. */
const LIPS = { x: 0.4, y: -58.6 };
const sipping = (time: number) => {
  const now = wrap(time, SIP_S);
  return rise(now, 0.9, 1.35) - rise(now, 1.95, 2.35);
};

/** A mug goes all the way up before he tips it, and stays there until it is level again. */
const raising = (time: number) => {
  const now = wrap(time, SIP_S);
  return rise(now, 0.65, 1.05) - rise(now, 1.85, 2.25);
};
const tipping = (time: number) => {
  const now = wrap(time, SIP_S);
  return rise(now, 0.95, 1.35) - rise(now, 1.6, 1.9);
};
/** Aah! He keeps his eyes shut for a while after every sip. */
const enjoying = (time: number) => {
  const now = wrap(time - 1.6, SIP_S);
  return time < 1.6 ? 0 : rise(now, 0, 0.3) - rise(now, 0.95, 1.2);
};

/** The phone goes up, and these are the moments it flashes. */
const PICTURES = [1.9, 2.8];
export const holdingUp = (time: number) => rise(time, 0.9, 1.4) - rise(time, 3.4, 3.8);
const flashOf = (time: number) =>
  Math.max(...PICTURES.map((at) => (time < at ? 0 : Math.exp((at - time) * 8))));

/** The yo-yo goes down and up twice, then around, and down and up again. */
const YOYO_S = 1.1;
const SPIN_FROM = 1.5 * YOYO_S;
const SPIN_S = 1.7;
/** Where it is from his hand, and how far he holds that out: he doesn't want it in his face. */
function yoyoAt(time: number): Point & { out: number } {
  const spun = Math.min(SPIN_S, Math.max(0, time - SPIN_FROM));
  const long = 5 + 26 * Math.abs(Math.sin(((time - spun) / YOYO_S) * Math.PI)) ** 0.8;
  const angle = smooth(spun / SPIN_S) * Math.PI * 4;
  return {
    x: Math.sin(angle) * long * 0.5,
    y: Math.cos(angle) * long,
    out: Math.min(1, 2 * Math.sin((spun / SPIN_S) * Math.PI)),
  };
}

const JACK_S = 0.76;
/** How far his arms and legs are out, and how far off the ground he is. */
export const jackAt = (time: number) => ({
  out: 0.5 - 0.5 * Math.cos((time / JACK_S) * Math.PI * 2),
  hop: 5 * Math.abs(Math.sin((time / JACK_S) * Math.PI * 2)),
});

/** A beat, how many of them he goes on with a move, and how long he stands there at the end. */
const BEAT_S = 0.46;
const MOVE = 4;
const TADA_S = 0.8;
/** A short one, when he is happy with what he did: one move, and there he stands. */
export const JIG_S = BEAT_S * MOVE + TADA_S;
/** At least this long, with nothing but whole moves. */
export const jigOf = (seconds: number): number =>
  JIG_S + Math.max(0, Math.ceil((seconds - JIG_S) / (BEAT_S * MOVE))) * BEAT_S * MOVE;

interface Step {
  hands: [Point, Point];
  /** His hips to the right, his upper body leaning that way, and his knees bent. */
  hips: number;
  bend: number;
  bent: number;
  /** One finger out. */
  finger: number;
}

/** From one side (1) to the other and back in two beats, staying there for a moment. */
const swung = (beat: number) => Math.tanh(2.4 * Math.cos(beat * Math.PI)) / Math.tanh(2.4);

const MOVES: ((beat: number) => Step)[] = [
  // Both arms to one side, and his hips to the other.
  (beat) => {
    const side = swung(beat);
    const y = -25 - 3.5 * side ** 2;
    return {
      hands: [
        { x: 19 * side - 5.5, y: y - 2 * Math.max(0, -side) },
        { x: 19 * side + 5.5, y: y - 2 * Math.max(0, side) },
      ],
      ...{ hips: -3.4 * side, bend: 0.08 * side, finger: 0 },
      bent: 0.35 + 0.3 * Math.cos(beat * Math.PI * 2),
    };
  },
  // Pointing up to the sky and down across him, with his other hand on his hip.
  (beat) => {
    const up = 0.5 + 0.5 * swung(beat);
    const { x, y } = mix({ x: 9, y: -29 }, { x: -22, y: -76 }, up);
    return {
      hands: [
        { x: x - 34 * up * (1 - up), y },
        { x: 13 + 3 * up, y: -31 },
      ],
      ...{ hips: 6 * up - 3, bend: 0.06 - 0.15 * up, finger: 1 },
      bent: 0.7 * (1 - up),
    };
  },
  // Both hands up, as if he pushes the roof off.
  (beat) => {
    const up = 0.5 - 0.5 * Math.cos(beat * Math.PI * 2);
    const y = -63 - 13 * up;
    return {
      hands: [
        { x: -17.5, y },
        { x: 17.5, y },
      ],
      ...{ hips: 2.2 * swung(beat / 2), bend: -0.05 * swung(beat / 2), finger: 0 },
      bent: 0.95 * (1 - up),
    };
  },
];

/** Where he is in his dance. Which moves it has depends on how long he dances. */
export function danced(time: number, left: number): Step {
  if (left < TADA_S) {
    return {
      hands: [
        { x: -26, y: -66 },
        { x: 26, y: -66 },
      ],
      ...{ hips: 0, bend: 0, bent: 0.35 * rise(TADA_S - left, 0, 0.12) - 0.35, finger: 0 },
    };
  }
  const beat = time / BEAT_S;
  const first = Math.floor((time + left) * 7);
  return MOVES[(first + Math.floor(beat / MOVE)) % MOVES.length]!(beat);
}

/** This often he turns a page of his newspaper: he folds it shut, and opens it again. */
const PAGE_S = 4.6;
const folded = (time: number, left: number) => {
  const now = wrap(time, PAGE_S);
  const turning = rise(now, PAGE_S - 1.05, PAGE_S - 0.65) - rise(now, PAGE_S - 0.5, PAGE_S - 0.1);
  // It is folded when he takes it out, and before he puts it away.
  return Math.max(turning, 1 - rise(time, 0.3, 0.8), 1 - rise(left, 0.3, 0.8));
};
/** On every other page there is something that he has to look up for. */
const amazed = (time: number) => {
  const now = wrap(time, PAGE_S * 2);
  return rise(now, 2.2, 2.4) - rise(now, 3.2, 3.4);
};
/** A page is this wide, and this high at the fold. */
const PAGE = { wide: 19, high: 27 };

/** The magnifying glass goes up to his eye, and down again to look at something. */
const peering = (time: number) => rise(time, 0.2, 0.7) - rise(time, 4.3, 4.8);

/** He rubs his hands, and then blows on them. */
const WARM_S = 2.6;
const blowing = (time: number) =>
  rise(wrap(time, WARM_S), 1.45, 1.7) - rise(wrap(time, WARM_S), 2.35, 2.6);

/** How far he lifts his hat, and how much it hangs down on the side where he doesn't hold it. */
const lifting = (time: number) => rise(time, 0.35, 0.65) - rise(time, 1.3, 1.6);
export const hatLift = (time: number) => ({ up: 8 * lifting(time), lean: 0.24 * lifting(time) });
/** How far from the middle of its brim he holds it. */
const BRIM = 9.5;

/** Both arms up, which he pumps up twice, and then he makes himself as wide as he can. */
const PUMP_S = 0.8;
const PUMPED_S = 0.5 + 2 * PUMP_S;
const FLEX_S = PUMPED_S + 1.5;
export function flexed(time: number): { hands: [Point, Point]; bent: number; pump: number } {
  const wide = rise(time, PUMPED_S, PUMPED_S + 0.3);
  const now = time - 0.5;
  const pumps = now > 0 && now < 2 * PUMP_S ? Math.sin((now / PUMP_S) * Math.PI) ** 2 : 0;
  // Shaking with all of that strength.
  const shakes = wide * Math.sin(time * 41) * 0.5;
  const hand = (side: number) =>
    mix(
      { x: side * (17.5 - 3 * pumps), y: -63 - 2.5 * pumps },
      { x: side * (9.5 + shakes), y: -33 + shakes },
      wide,
    );
  return { hands: [hand(-1), hand(1)], bent: 0.3 * pumps + 0.75 * wide, pump: pumps };
}

/** Up they go, as high as he can, and he almost jumps. */
const CHEERS_S = 0.56;
export function cheered(time: number): { hands: [Point, Point]; bent: number } {
  const up = 0.5 - 0.5 * Math.cos((time / CHEERS_S) * Math.PI * 2);
  const hand = (side: number) => mix({ x: side * 14, y: -60 }, { x: side * 17, y: -77.5 }, up);
  return { hands: [hand(-1), hand(1)], bent: 0.75 - 1.15 * up };
}

/** A bite of cake: his fork takes it from the plate and to his mouth, and then he chews. */
const BITE_S = 2.3;
const BITES = 3;
const eating = (time: number) => {
  const now = wrap(time, BITE_S);
  return {
    bite: Math.min(BITES - 1, Math.floor(time / BITE_S)),
    now,
    down: rise(now, 0.1, 0.42) - rise(now, 0.55, 0.95),
    up: rise(now, 0.55, 0.95) - rise(now, 1.2, 1.5),
    chews: rise(now, 1.05, 1.2) - rise(now, 2.05, 2.25),
  };
};
/** Its tip is this far from his hand. */
const FORK = { x: -8.5, y: -3.4 };

/**
 * An egg gets its colors, and then he holds it up for us. It is in the hand on our left, and
 * this is how far the other one is from the tip of the brush.
 */
const PAINTS_FROM = 0.75;
const SHOWS_S = 2;
const BRUSH = { x: 13.4, y: 6.4 };
export const dyeTime = (egg: EggLook): number => PAINTS_FROM + paintingTime(egg) + SHOWS_S;
const showing = (time: number, egg: EggLook) => {
  const done = PAINTS_FROM + paintingTime(egg);
  return rise(time, done + 0.1, done + 0.5);
};
function dyeing(time: number, egg: EggLook): Point & { size: number; angle: number } {
  const shows = showing(time, egg);
  const { x, y } = mix({ x: -6.6, y: -44.6 }, { x: -20, y: -68 }, shows);
  // He turns it a bit while he paints, and to and fro to show it.
  const angle = 0.12 * Math.sin(time * 2.2) * (1 - shows) + 0.2 * Math.sin(time * 5) * shows;
  return { x, y, size: 0.82 + 0.16 * shows, angle };
}

/** A bite of each ear of a chocolate bunny. After the first one he has to feel for his own. */
const NIBBLES = [1.45, 5.55] as const;
const NIBBLED_S = 8.4;
/** That is also when those give a start. */
export const FLINCHES: readonly number[] = [...NIBBLES, 3.65, 3.95];
const nibbling = (time: number) => {
  const at = (bite: number) =>
    rise(time, bite - 0.42, bite - 0.08) - rise(time, bite + 0.1, bite + 0.5);
  const chewed = (bite: number) =>
    rise(time, bite + 0.12, bite + 0.3) - rise(time, bite + 1.3, bite + 1.5);
  const opened = (bite: number) =>
    rise(time, bite - 0.3, bite - 0.1) - rise(time, bite, bite + 0.1);
  return {
    first: at(NIBBLES[0]),
    second: at(NIBBLES[1]),
    chews: chewed(NIBBLES[0]) + chewed(NIBBLES[1]),
    opens: opened(NIBBLES[0]) + opened(NIBBLES[1]),
    // Are they still there?
    feels: rise(time, 3.05, 3.4) - rise(time, 4.3, 4.65),
    worried: rise(time, 2.95, 3.1) - rise(time, 4.05, 4.25),
  };
};

type Line = readonly (readonly [x: number, y: number])[];
/** What the newspaper is called, a letter in every square. */
const NEWS: readonly Line[] = [
  [
    [0, 1],
    [0, 0],
    [1, 1],
    [1, 0],
  ],
  [
    [1, 0],
    [0, 0],
    [0, 0.5],
    [0.8, 0.5],
    [0, 0.5],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [0.22, 1],
    [0.5, 0.3],
    [0.78, 1],
    [1, 0],
  ],
  [
    [1, 0],
    [0, 0],
    [0, 0.5],
    [1, 0.5],
    [1, 1],
    [0, 1],
  ],
];

/** His fingers around the edge of something at (x, y), from the left (-1) or the right. */
function drawFingers(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: number,
  size: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side * size, size);
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.roundRect(-3.4, -3.7, 4.6, 7.4, 2);
  ctx.fill();
  ctx.strokeStyle = SKIN_SHADE;
  ctx.lineWidth = 0.6;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  for (const between of [-1.8, 0, 1.8]) {
    ctx.moveTo(-3, between);
    ctx.lineTo(-0.4, between);
  }
  ctx.stroke();
  ctx.restore();
}

/** A cup with a lid and a straw. */
function drawCup(
  ctx: CanvasRenderingContext2D,
  time: number,
  [, hand]: readonly [Point, Point],
  grown: number,
): void {
  ctx.save();
  ctx.translate(hand.x - 1, hand.y - 1);
  ctx.scale(grown, grown);
  // The end of the straw bends over to his lips.
  const tip = mix(
    { x: -5.6, y: -12 },
    { x: LIPS.x - hand.x + 1, y: LIPS.y - hand.y + 1 },
    sipping(time),
  );
  ctx.strokeStyle = '#e0414d';
  ctx.lineWidth = 1.4;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0.6, -5);
  ctx.lineTo(-0.4, -9.8);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#ffd95e';
  ctx.beginPath();
  ctx.moveTo(-4.2, -4.6);
  ctx.lineTo(4.2, -4.6);
  ctx.lineTo(3.1, 6);
  ctx.lineTo(-3.1, 6);
  ctx.fill();
  ctx.fillStyle = '#ef7f3b';
  ctx.fillRect(-3.8, -1.2, 7.6, 3.4);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(-5, -6.4, 10, 2.4, 1);
  ctx.fill();
  drawFingers(ctx, 3.8, 1.4, 1, 0.78);
  ctx.restore();
}

const MUG = { wide: 5.3, high: 11 };
/** Where his hands are on it: around its side, and at its handle. */
const [AROUND, HANDLE] = [-5.2, 9];

/** Something hot, in both hands. We look into it, until he tips it and we see its bottom. */
function drawMug(
  ctx: CanvasRenderingContext2D,
  time: number,
  [far, near]: readonly [Point, Point],
  grown: number,
): void {
  const { wide, high } = MUG;
  const up = raising(time);
  const tilt = 0.65 * tipping(time) - 0.3 * (1 - up);
  const [away, upright] = [Math.sin(tilt), Math.cos(tilt)];
  const end = (high / 2) * upright;
  const oval = (y: number, less = 0) => {
    ctx.beginPath();
    ctx.ellipse(0, y, wide - less, (wide - less) * Math.abs(away), 0, 0, Math.PI * 2);
    ctx.fill();
  };

  ctx.save();
  ctx.translate((far.x + near.x - AROUND - HANDLE) / 2, (far.y + near.y) / 2);
  ctx.scale(grown, grown);
  ctx.strokeStyle = '#c23340';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(wide - 0.4, 0.2, 4.4, 4.7 * upright, 0, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = '#dd4450';
  ctx.fillRect(-wide, -end, 2 * wide, 2 * end);
  oval(-end);
  oval(end);
  // The stripe around it is bent as much as its ends are.
  const bend = -2 * wide * away;
  const [above, below] = [-1.5 * upright, 1.3 * upright];
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-wide, above);
  ctx.quadraticCurveTo(0, above + bend, wide, above);
  ctx.lineTo(wide, below);
  ctx.quadraticCurveTo(0, below + bend, -wide, below);
  ctx.fill();
  ctx.fillStyle = '#b52f3b';
  oval(away < 0 ? -end : end);
  if (away < 0) {
    ctx.fillStyle = '#6d412a';
    oval(-end + 0.25, 0.9);
  }
  drawFingers(ctx, AROUND + 0.2, 0.2, -1, 0.9);
  drawFingers(ctx, HANDLE + 0.2, 0.2, 1, 0.74);
  // It steams, except in his face.
  ctx.globalAlpha = 0.65 * (1 - up);
  ctx.strokeStyle = '#aab6c4';
  ctx.lineWidth = 1;
  ctx.lineCap = 'round';
  for (const at of [-2, 1.6]) {
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      ctx.lineTo(at + 1.3 * Math.sin(i * 0.9 - time * 4 + at), -7.5 - i * 1.3);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** His newspaper from the outside, as wide as his hands are apart. Its front page is on the right. */
function drawNewspaper(
  ctx: CanvasRenderingContext2D,
  [left, right]: readonly [Point, Point],
  grown: number,
): void {
  const half = Math.max(2, (right.x - left.x) / 2);
  const flat = Math.min(1, half / PAGE.wide);
  // The fold is closest to us.
  const away = 0.9 + 1.1 * (1 - flat);
  const [top, bottom] = [-PAGE.high / 2, PAGE.high / 2];
  ctx.save();
  ctx.translate((left.x + right.x) / 2, (left.y + right.y) / 2 - 1);
  ctx.scale(grown, grown);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  const rule = (color: string, size: number, ...lines: Line[]) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.beginPath();
    for (const line of lines) {
      line.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    }
    ctx.stroke();
  };
  /** Lines of text from one x to another, below each other. */
  const text = (from: number, to: number, y: number, count: number) =>
    rule(
      '#8f97a3',
      0.9,
      ...Array.from({ length: count }, (_, i): Line => [
        [from, y + i * 2.1],
        [to, y + i * 2.1],
      ]),
    );
  for (const side of [-1, 1]) {
    const edge = side * half;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.quadraticCurveTo(edge * 0.55, top - 1.3 * flat, edge, top + away);
    ctx.lineTo(edge, bottom - away);
    ctx.quadraticCurveTo(edge * 0.55, bottom - 1.3 * flat, 0, bottom);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? '#e4dfd1' : '#f8f5ec';
    ctx.fill();
    ctx.strokeStyle = '#7f8792';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.clip();
    ctx.scale(flat, 1);
    if (side < 0) {
      rule('#59616d', 2, [
        [-17, -9.6],
        [-5, -9.6],
      ]);
      text(-17, -10.4, -6.2, 4);
      text(-8.6, -2, -6.2, 8);
      // An ad for a launcher like his.
      ctx.fillStyle = '#ffdf9e';
      ctx.fillRect(-17, 2.6, 6.6, 7);
      const tube: Line = [
        [-15.9, 8.3],
        [-11.5, 3.9],
      ];
      rule('#ef7f3b', 2.8, tube);
      ctx.setLineDash([1.2, 1.4]);
      ctx.lineDashOffset = -1.4;
      rule('#ffffff', 2.8, tube);
      ctx.setLineDash([]);
    } else {
      rule(
        INK,
        1.25,
        ...NEWS.map((letter, i) =>
          letter.map(([x, y]) => [2.4 + i * 4 + x * 2.8, -10.6 + y * 4.4] as const),
        ),
      );
      rule('#59616d', 0.6, [
        [2, -4.2],
        [17, -4.2],
      ]);
      // Look who is on the front page.
      ctx.fillStyle = '#b5d2f5';
      ctx.fillRect(2, -2.6, 7.8, 8.4);
      ctx.fillStyle = '#3b7df0';
      ctx.fillRect(3.3, 4.2, 5.2, 1.6);
      ctx.fillStyle = SKIN;
      circle(ctx, 5.9, 2.2, 2.5);
      ctx.fillStyle = '#3b7df0';
      ctx.beginPath();
      ctx.arc(5.9, 1.7, 2.7, Math.PI, 0);
      ctx.fill();
      text(11.4, 17, -2.1, 4);
      text(2, 17, 7.9, 2);
    }
    ctx.restore();
    drawFingers(ctx, edge, 1.1, side, 1);
  }
  ctx.restore();
}

/** A kiss on one hand, which he holds out, and then blows it away. After that the same with both. */
const KISS_S = 2.2;
const OFF_S = 1.2;
/** Where that hand is, with his fingertips on his lips, and then held out. */
const AT_LIPS = { x: 5.4, y: -51.6 };
const PALM = { x: 16.5, y: -50.5 };
const kissing = (time: number) => {
  const now = Math.min(time, 2 * KISS_S - 0.001) % KISS_S;
  return { now, both: time >= KISS_S, out: rise(now, 0.72, 1.05), over: now > 1.9 };
};
/** Which way his fingers point then: up to his lips, and out to the side with what is on them. */
export function kissingHands(time: number): { near: number; far: number } {
  const { out } = kissing(time);
  const near = (Math.PI - 0.7) * (1 - out) + (1.5 * Math.PI - 0.25) * out;
  return { near, far: -near };
}
/** What flies off each hand: when, how big it gets, and how far to the side. */
const KISSES = [
  [0, 9.5, 1],
  [0.13, 6, 1.7],
  [0.24, 7, 0.35],
] as const;

/** A leaf that is as big as his face, and how far below its middle he holds it. */
const BIG_LEAF = 15.5;
const STEM = 19;
const PEEKABOO_S = 7;

/** He goes behind it, peeks out from there, and once more. Boo! */
function peekaboo(time: number): { hides: number; peeks: number; boo: number } {
  const boo = rise(time, 4.75, 4.9);
  const peeks =
    rise(time, 2.75, 2.95) - rise(time, 3.55, 3.7) + rise(time, 4.2, 4.3) - rise(time, 4.42, 4.5);
  return { hides: rise(time, 1.6, 1.95) * (1 - boo), peeks, boo };
}

/** Where the middle of it is, and how far he has turned it around on its stem. */
function leafIn(time: number): Point & { twirl: number } {
  const { hides, peeks, boo } = peekaboo(time);
  const spins = rise(time, 0.35, 0.8) * (1 - rise(time, 1.25, 1.6));
  const swings = boo * Math.sin((time - 4.8) * 9) * Math.exp(-(time - 4.8) * 1.4);
  const spot = mix({ x: 19, y: -61 }, { x: 0.5, y: -65.5 }, hides);
  return {
    x: spot.x + 15 * peeks + 2 * boo + 3 * swings,
    y: spot.y - 1.5 * boo,
    twirl: 1 - 2 * spins * Math.sin(Math.max(0, time - 0.35) * 7) ** 2,
  };
}

const YAWN_S = 3.9;

/** He stretches, forgets to cover his mouth at first, and rubs one of his eyes. */
function yawning(time: number) {
  return {
    opens: rise(time, 0.3, 0.8) - rise(time, 1.75, 2.1),
    stretch: rise(time, 0.25, 0.85) - rise(time, 1.8, 2.25),
    covers: rise(time, 0.85, 1.1) - rise(time, 1.95, 2.25),
    rubs: rise(time, 2.3, 2.55) - rise(time, 3.35, 3.7),
  };
}

const STARGAZE_S = 8;

/** Up with his spyglass, twice, and from one star to another. */
function gazing(time: number): [raised: number, up: number] {
  const raised =
    rise(time, 0.45, 0.95) - rise(time, 3, 3.35) + rise(time, 4.35, 4.75) - rise(time, 6.5, 6.9);
  return [raised, 0.72 + 0.24 * Math.sin(time * 1.5)];
}

export const GAMES: Record<Play, Game> = {
  ...SPOOKS,
  ...FEASTS,
  ...PRANKS,
  sit: {
    seconds: [3, 6],
    seated: true,
    hands: () => [
      { x: -12, y: -28 },
      { x: 12, y: -28 },
    ],
    face: (time) => ({ look: Math.sin(time * 1.1) * 0.8, gaze: 0.2, smile: 1.1 }),
  },
  nap: {
    seconds: [9, 16],
    seated: true,
    hands: () => [
      { x: -4, y: -31 },
      { x: 4, y: -30 },
    ],
    face: (time) => ({
      ...{ look: 0, eyes: 0, brows: 0.2, wide: 0.45, smile: 0.4 },
      open: 0.22 + 0.16 * Math.sin(time * 1.9),
    }),
    draw(ctx, time, _hands, grown) {
      ctx.strokeStyle = '#7d92b8';
      ctx.lineCap = ctx.lineJoin = 'round';
      for (let i = 0; i < 3; i++) {
        const part = wrap(time * 0.36 - i / 3, 1);
        if (time * 0.36 < i / 3) continue;
        const [x, y] = [13 + part * 13 + 2 * Math.sin(part * 7), -78 - part * 34];
        const size = 1.6 + part * 2.6;
        ctx.globalAlpha = Math.min(1, 3 * Math.sin(part * Math.PI)) * grown;
        ctx.lineWidth = 1.2 + part * 0.7;
        ctx.beginPath();
        ctx.moveTo(x - size, y - size);
        ctx.lineTo(x + size, y - size);
        ctx.lineTo(x - size, y + size);
        ctx.lineTo(x + size, y + size);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  },
  juggle: {
    seconds: [4, 6.5],
    hands: (time) => [juggler(-1, time), juggler(1, time)],
    face: (time) => ({
      look: Math.sin((time / CATCH_S) * Math.PI) * 0.7,
      ...{ gaze: 0.9, brows: 0.6, open: 0.25, wide: 0.7, eyes: 1.1 },
    }),
    draw(ctx, time, _hands, grown, { winter }) {
      const colors = winter ? ['#ffffff', '#ffffff', '#ffffff'] : ['#e0414d', '#ffffff', '#4a86f0'];
      colors.forEach((color, ball) => {
        const { x, y } = juggled(ball, time);
        ctx.fillStyle = '#a9b7c8';
        circle(ctx, x, y, 4 * grown);
        ctx.fillStyle = color;
        circle(ctx, x - 0.2, y - 0.3, 3.4 * grown);
      });
    },
  },
  drink: {
    seconds: [SIP_S * 2, SIP_S * 2],
    seated: true,
    // From a cup he drinks with a straw. A mug takes both hands, up to his mouth.
    hands(time, _left, { winter }) {
      if (!winter) return [null, mix({ x: 13, y: -35 }, { x: 10, y: -46.5 }, sipping(time))];
      // Its rim stays at his lips while he tips it.
      const y = -39.5 - 15.4 * raising(time) + 1.8 * tipping(time);
      return [
        { x: AROUND, y },
        { x: HANDLE, y },
      ];
    },
    face(time, { winter }) {
      const sip = winter ? raising(time) : sipping(time);
      const lips = { wide: 1 - 0.55 * sip, smile: 1.2 - sip };
      if (!winter)
        return { look: 0.3, gaze: -0.4, eyes: 1 - 0.95 * sip, brows: 0.5 * sip, ...lips };
      const good = enjoying(time);
      return {
        ...{ look: 0, gaze: -0.7 * (1 - good), eyes: 1 - 0.95 * Math.max(sip, good) },
        ...{ brows: 0.5 * sip + 0.7 * good, open: 0.5 * good, ...lips },
      };
    },
    draw: (ctx, time, hands, grown, { winter }) =>
      (winter ? drawMug : drawCup)(ctx, time, hands, grown),
  },
  photo: {
    seconds: [4.6, 4.6],
    seated: true,
    hands: (time) => {
      const up = holdingUp(time);
      return [
        mix({ x: -9, y: -31 }, { x: -17, y: -60 }, up),
        mix({ x: 13, y: -37 }, { x: 27, y: -62 }, up),
      ];
    },
    face: (time) => {
      const up = holdingUp(time);
      const wink = Number(PICTURES.some((at) => Math.abs(time - at) < 0.28));
      if (up < 0.5) return { look: 0.5, gaze: -0.8, eyes: 0.85, brows: 0.2, smile: 0.8 };
      return { look: 0, wink, brows: 0.7, open: 0.5, wide: 1.15, smile: 1.2 };
    },
    draw(ctx, time, [free, hand], grown) {
      const flash = flashOf(time);
      // Two fingers up.
      const long = 6.5 * holdingUp(time);
      drawFist(ctx, [free.x, free.y], { angle: -0.1, side: 1, thick: 0.5 }, 0, rise(long, 1, 4));
      if (long > 0.1) {
        ctx.strokeStyle = SKIN;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const side of [-0.42, 0.3]) {
          ctx.moveTo(free.x + side * 3, free.y - 1.5);
          ctx.lineTo(free.x + side * (3 + long), free.y - 1.5 - long);
        }
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(hand.x, hand.y - 3);
      ctx.scale(grown, grown);
      ctx.rotate(0.12);
      ctx.beginPath();
      ctx.roundRect(-4.3, -7, 8.6, 14, 1.8);
      ctx.fillStyle = '#2a303a';
      ctx.fill();
      ctx.strokeStyle = '#8f9bab';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.strokeStyle = '#6ea8fe';
      ctx.beginPath();
      ctx.arc(0, 1.6, 1.9, 0, Math.PI * 2);
      ctx.stroke();
      drawFingers(ctx, 4.6, 3, 1, 1);
      ctx.fillStyle = '#dfe7f1';
      circle(ctx, -2, -4.6, 1);
      if (flash > 0.05) {
        ctx.translate(-2, -4.6);
        ctx.globalAlpha = 0.45 * flash;
        ctx.fillStyle = '#cfe2ff';
        circle(ctx, 0, 0, 13 * flash + 3);
        ctx.globalAlpha = flash;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const far = (i % 2 === 0 ? 14 : 3.5) * (0.5 + 0.5 * flash);
          ctx.lineTo(Math.cos((i * Math.PI) / 8) * far, Math.sin((i * Math.PI) / 8) * far);
        }
        ctx.fill();
      }
      ctx.restore();
    },
  },
  yoyo: {
    seconds: [SPIN_S + 3 * YOYO_S, SPIN_S + 3 * YOYO_S],
    hands: (time) => {
      const { x, y, out } = yoyoAt(time);
      return [null, { x: 18 + 7 * out + x * 0.1, y: -47 + Math.hypot(x, y) * 0.12 }];
    },
    face: (time) => ({ look: 0.8, gaze: 0.7 - yoyoAt(time).y / 18, brows: 0.4, smile: 1.1 }),
    draw(ctx, time, [, hand], grown) {
      const { x, y } = yoyoAt(time);
      const at = { x: hand.x + x * grown, y: hand.y + y * grown };
      ctx.strokeStyle = '#98a3b1';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(hand.x, hand.y);
      ctx.lineTo(at.x, at.y);
      ctx.stroke();
      ctx.fillStyle = '#e0414d';
      circle(ctx, at.x, at.y, 4.2 * grown);
      ctx.fillStyle = '#ffd95e';
      circle(ctx, at.x + Math.cos(time * 25) * 0.8, at.y + Math.sin(time * 25) * 0.8, 1.7 * grown);
    },
  },
  jacks: {
    seconds: [JACK_S * 5, JACK_S * 5],
    hands: (time) => {
      const angle = 0.3 + 2.5 * jackAt(time).out;
      // With his arms stretched.
      const [x, y] = [6 + 30.5 * Math.sin(angle), -47.5 + 30.5 * Math.cos(angle)];
      return [
        { x: -x, y },
        { x, y },
      ];
    },
    face: (time) => ({
      ...{ look: 0, eyes: 0.85, brows: 0.3, frown: 0.4, wide: 0.7, smile: 0.7 },
      open: 0.15 + 0.4 * jackAt(time).out,
    }),
  },
  dance: {
    seconds: [JIG_S + BEAT_S * MOVE, JIG_S + BEAT_S * MOVE * 2],
    hands: (time, left) => danced(time, left).hands,
    face: (time) => ({
      ...{ look: 0.35 * swung(time / BEAT_S), gaze: 0.3, eyes: 0.55, brows: 0.75 },
      ...{ open: 0.55 + 0.25 * Math.sin(time * 9), wide: 1.1, smile: 1.15 },
    }),
  },
  read: {
    seconds: [PAGE_S * 2, PAGE_S * 3],
    seated: true,
    hands: (time, left) => {
      const shut = folded(time, left);
      const aside = PAGE.wide - 14.5 * shut;
      const y = -38.5 - 2 * shut + 1.8 * amazed(time) + 0.4 * Math.sin(time * 2.1);
      return [
        { x: -aside, y },
        { x: aside, y },
      ];
    },
    face: (time) => {
      const news = amazed(time);
      // Line by line, from his left to his right.
      const line = 0.7 - (wrap(time, 0.95) / 0.95) * 1.4;
      return {
        ...{ look: line * (1 - news), gaze: -0.9 + 0.9 * news, eyes: 0.9 + 0.4 * news },
        ...{ brows: 0.1 + 0.9 * news, open: 0.5 * news, wide: 1 - 0.35 * news, smile: 0.8 - news },
      };
    },
    draw: (ctx, _time, hands, grown) => drawNewspaper(ctx, hands, grown),
  },
  magnify: {
    seconds: [5, 5],
    hands: (time) => [null, mix({ x: 19, y: -36 }, { x: 14.5, y: -52 }, peering(time))],
    face: (time) => {
      const up = peering(time);
      return {
        ...{ look: Math.sin(time * 1.9) * 0.9, gaze: 0.1 - 0.5 * (1 - up), brows: 0.5 },
        ...{ eyes: 0.95, quirk: 0.8 * up, open: 0.15, wide: 0.6, smile: 0.7 },
      };
    },
    draw(ctx, time, [, hand], grown) {
      const up = peering(time);
      // Its handle is in his hand, and the glass in front of his eye.
      const glass = mix({ x: hand.x + 5, y: hand.y - 13 }, { x: 4.6, y: -63.4 }, up);
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.scale(grown, grown);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#7a5236';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo((glass.x - hand.x) * 0.5, (glass.y - hand.y) * 0.5);
      ctx.stroke();
      const handle = Math.atan2(glass.y - hand.y, glass.x - hand.x);
      drawFist(ctx, [0, 0], { angle: handle, side: 1, thick: 3 }, 0, 1);
      ctx.translate(glass.x - hand.x, glass.y - hand.y);
      ctx.fillStyle = up > 0.6 ? '#e8f3ff' : 'rgba(190, 220, 255, 0.45)';
      circle(ctx, 0, 0, 6.6);
      if (up > 0.6) {
        // What a big eye he has.
        const wide = (up - 0.6) / 0.4;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.6, 5 * wide, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#23272e';
        circle(ctx, Math.sin(time * 1.9) * 2.4, 0.2, 2.7 * wide);
        ctx.fillStyle = '#ffffff';
        circle(ctx, Math.sin(time * 1.9) * 2.4 - 0.9, -0.9, 0.8 * wide);
      }
      ctx.strokeStyle = '#d9a33a';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, 0, 6.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    },
  },
  warm: {
    seconds: [WARM_S * 2, WARM_S * 2],
    hands: (time) => {
      const blows = blowing(time);
      // Palm to palm in front of his chest, and then up to his mouth.
      const rub = Math.sin(time * 23) * 4.2 * (1 - blows);
      return [
        mix({ x: -2.8, y: -43 + rub }, { x: -3.6, y: -53.5 }, blows),
        mix({ x: 2.8, y: -43 - rub }, { x: 3.8, y: -53.5 }, blows),
      ];
    },
    face: (time) => {
      const blows = blowing(time);
      return {
        ...{ look: 0, gaze: -0.6, eyes: 0.85 - 0.5 * blows, brows: 0.4 + 0.3 * blows },
        ...{ frown: -0.3, open: 0.12 + 0.3 * blows, wide: 0.95 - 0.55 * blows, smile: 1 - blows },
      };
    },
    draw(ctx, time, [far, near], grown) {
      const blows = blowing(time);
      // Little lines next to his hands while he rubs them.
      ctx.strokeStyle = '#c4cfdd';
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      const quick = 0.5 + 0.5 * Math.sin(time * 23);
      ctx.globalAlpha = 0.85 * grown * (1 - blows);
      for (const side of [-1, 1]) {
        for (const [out, high] of [
          [9.5, 3.2],
          [12.5, 2],
        ] as const) {
          const y = -43 + side * (quick - 0.5) * 5;
          ctx.beginPath();
          ctx.moveTo(side * out, y - high);
          ctx.quadraticCurveTo(side * (out + 1.6), y, side * out, y + high);
          ctx.stroke();
        }
      }
      // His breath comes out between them.
      ctx.fillStyle = '#c4cfdd';
      const from = { x: (far.x + near.x) / 2, y: Math.min(far.y, near.y) - 2 };
      for (let i = 0; i < 6; i++) {
        const part = wrap(time * 1.1 + i / 6, 1);
        const side = i % 2 === 0 ? 1 : -1;
        ctx.globalAlpha = 0.55 * Math.sin(part * Math.PI) * grown * blows;
        circle(ctx, from.x + side * (6 + part * 13), from.y - part * 8, 1.2 + part * 2.8);
      }
      ctx.globalAlpha = 1;
    },
  },
  greet: {
    seconds: [1.9, 1.9],
    hands: (time) => {
      const { up, lean } = hatLift(time);
      return [{ x: -BRIM * Math.cos(lean), y: HAT_Y - up - BRIM * Math.sin(lean) }, null];
    },
    face: (time) => ({
      ...{ look: 0, brows: 0.8, smile: 1.2 },
      wink: Number(Math.abs(time - 1) < 0.25),
      open: 0.35 * rise(time, 0.3, 0.6),
    }),
  },
  flex: {
    seconds: [FLEX_S, FLEX_S],
    hands: (time) => flexed(time).hands,
    face: (time) => {
      if (time > PUMPED_S) {
        // Grrr! And a wink at the end.
        const over = rise(time, FLEX_S - 0.6, FLEX_S - 0.4);
        return {
          ...{ look: 0, eyes: 0.75 + 0.25 * over, wink: over, frown: 0.9 - 0.9 * over },
          ...{ brows: 0.6 * over, open: 0.55 - 0.3 * over, wide: 1.1, smile: 0.5 + 0.7 * over },
        };
      }
      // At one arm, and at the other.
      const look = time < 0.5 + PUMP_S ? -1 : 1;
      return { look, gaze: 0.2, eyes: 0.7, brows: 0.6, quirk: 0.6 * look, smile: 1.2 };
    },
    draw(ctx, time, _hands, grown) {
      // Little lines around his muscles.
      const { pump } = flexed(time);
      if (pump < 0.1) return;
      ctx.globalAlpha = grown * pump;
      ctx.strokeStyle = '#98a3b1';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const side of [-1, 1]) {
        for (const angle of [0.75, 1.2, 1.65]) {
          const [dx, dy] = [side * Math.sin(angle), Math.cos(angle)];
          const from = 5.5 + 2.5 * pump;
          ctx.moveTo(side * 21 + dx * from, -51 + dy * from);
          ctx.lineTo(side * 21 + dx * (from + 3.5), -51 + dy * (from + 3.5));
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    },
  },
  cheer: {
    seconds: [3 * CHEERS_S + 0.3, 3 * CHEERS_S + 0.3],
    hands: (time) => cheered(time).hands,
    face: () => ({ gaze: 0.5, eyes: 0.5, brows: 0.9, open: 0.8, wide: 1.2, smile: 1.25 }),
  },
  kiss: {
    seconds: [2 * KISS_S + 0.5, 2 * KISS_S + 0.5],
    hands: (time) => {
      const { both, out, over } = kissing(time);
      const hand = (side: number) =>
        over
          ? null
          : mix({ x: side * AT_LIPS.x, y: AT_LIPS.y }, { x: side * PALM.x, y: PALM.y }, out);
      return [both ? hand(-1) : null, hand(1)];
    },
    face: (time) => {
      const { now, both } = kissing(time);
      // Mwah! And again to blow it away.
      const lips = rise(now, 0.2, 0.42) - rise(now, 0.74, 0.9);
      const blows = rise(now, OFF_S - 0.16, OFF_S) - rise(now, OFF_S + 0.35, OFF_S + 0.55);
      const over = rise(now, OFF_S + 0.4, OFF_S + 0.6);
      return {
        ...{ look: both ? 0 : 0.45 * blows, gaze: -0.25 * blows, brows: 0.4 + 0.4 * over },
        ...{ eyes: 1 - 0.95 * lips - 0.3 * blows, open: 0.16 * lips + 0.3 * blows },
        ...{ wide: 1 - 0.68 * Math.max(lips, blows), smile: 1.2 - 1.2 * Math.max(lips, blows) },
        wink: Number(both && now > OFF_S + 0.45 && now < OFF_S + 0.85),
      };
    },
    draw(ctx, time, hands) {
      ctx.fillStyle = '#ff4f7e';
      for (const [start, index] of [
        [0, 1],
        [KISS_S, 0],
        [KISS_S, 1],
      ] as const) {
        const [off, side] = [time - start - OFF_S, index ? 1 : -1];
        for (const [late, size, aside] of KISSES) {
          // The first one is on his hand before that.
          const waits = late === 0 ? rise(off, -0.24, -0.04) : 0;
          const part = Math.max(0, off - late) / 1.35;
          if (part >= 1 || (part === 0 && waits === 0)) continue;
          const from = part === 0 ? hands[index] : { x: side * PALM.x, y: PALM.y };
          const up = 1 - (1 - part) ** 2;
          const x = from.x + side * (4 + 15 * aside) * up + 2.6 * Math.sin(part * 9 + size) * part;
          const grown =
            late === 0 ? waits * (0.72 + 0.28 * rise(part, 0, 0.3)) : rise(part, 0, 0.25);
          ctx.globalAlpha = 1 - rise(part, 0.62, 1);
          fillHeart(ctx, x, from.y - 5.5 - 46 * up, size * grown, 0.2 * Math.sin(part * 8 + size));
        }
      }
      ctx.globalAlpha = 1;
    },
  },
  eat: {
    seconds: [BITE_S * BITES + 0.3, BITE_S * BITES + 0.3],
    seated: true,
    hands: (time) => {
      const { down, up } = eating(time);
      const rests = { x: 15, y: -44 };
      // To what is left of the piece, and to his lips.
      const plate = { x: -3.5 - FORK.x, y: -44.5 - FORK.y };
      const mouth = { x: LIPS.x + 0.8 - FORK.x, y: LIPS.y - FORK.y };
      return [{ x: -8, y: -40 }, mix(mix(rests, plate, down), mouth, up)];
    },
    face: (time) => {
      const { down, up, chews, now } = eating(time);
      const chew = chews * (0.5 + 0.5 * Math.sin(now * 15));
      return {
        ...{ look: -0.7 * down, gaze: -0.9 * down - 0.4 * up, brows: 0.3 + 0.5 * up },
        // Mmh!
        ...{ eyes: 1 - 0.95 * chews, puff: chews * (0.55 + 0.25 * chew) },
        ...{ open: 0.5 * up * (1 - chews) + 0.12 * chew, wide: 1 - 0.3 * Math.max(up, chews) },
        smile: 1.2 - 0.5 * up,
      };
    },
    draw(ctx, time, [plate, hand], grown) {
      const { bite, now, up } = eating(time);
      ctx.save();
      ctx.translate(plate.x - 3, plate.y - 2.4);
      ctx.scale(grown, grown);
      drawPiece(ctx, 1 - (bite + rise(now, 0.4, 0.55)) / BITES);
      // From below, with his fingers over its edge.
      drawFist(ctx, [3, 2.7], { angle: 0, side: -1, thick: 1.6 }, 0, 1);
      ctx.restore();
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.scale(grown, grown);
      ctx.strokeStyle = '#8f9bab';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-FORK.x * 0.62, -FORK.y * 0.62);
      ctx.lineTo(FORK.x * 0.62, FORK.y * 0.62);
      for (const side of [-1.1, 0, 1.1]) {
        ctx.moveTo(FORK.x * 0.62, FORK.y * 0.62);
        ctx.lineTo(FORK.x * 0.78 + side * 0.4, FORK.y * 0.78 - side);
        ctx.lineTo(FORK.x + side * 0.4, FORK.y - side);
      }
      ctx.stroke();
      // What is on it, until it is in his mouth.
      if (now > 0.45 && up > 0 && now < 1.08) {
        ctx.fillStyle = '#8d5533';
        circle(ctx, FORK.x * 0.95, FORK.y - 0.8, 1.9);
        ctx.fillStyle = '#ff8fc0';
        circle(ctx, FORK.x * 0.95, FORK.y - 2, 1.4);
      }
      drawFist(ctx, [0, 0], { angle: Math.atan2(FORK.y, FORK.x), side: 1, thick: 1.4 }, 0, 1);
      ctx.restore();
    },
  },
  dye: {
    seconds: [7, 7],
    seated: true,
    hands: (time, _left, { egg }) => {
      const at = dyeing(time, egg);
      const shows = showing(time, egg);
      const tip = strokeAt(egg, time - PAINTS_FROM);
      const paints = {
        x: at.x + tip.x * at.size + BRUSH.x,
        y: at.y + tip.y * at.size + BRUSH.y,
      };
      // It waits next to the egg until he begins.
      const ready = rise(time, 0.4, PAINTS_FROM);
      const brush = mix({ x: 14, y: -38 }, paints, ready);
      return [{ x: at.x - 2.2, y: at.y + 8.4 * at.size }, mix(brush, { x: 15.5, y: -36 }, shows)];
    },
    face: (time, { egg }) => {
      const shows = showing(time, egg);
      const { x, index } = strokeAt(egg, time - PAINTS_FROM);
      // He squints at what he has done before he takes the next color.
      const squints = index > 0 && Math.abs(x) > 8 ? 0.4 : 0;
      if (shows > 0.4) {
        const proud = { eyes: 0.65, brows: 0.8, open: 0.5, wide: 1.15, smile: 1.25 };
        return { ...proud, look: 0, gaze: 0.2 };
      }
      return {
        ...{ look: -0.45 + 0.02 * x, gaze: -0.85, eyes: 0.95 - squints, brows: 0.25 },
        ...{ frown: 0.25, open: 0.14, wide: 0.55, smile: 0.9 },
      };
    },
    draw(ctx, time, [far, near], grown, { egg }) {
      const at = dyeing(time, egg);
      const shows = showing(time, egg);
      // It stays in his hand, wherever that is.
      const [x, y] = [far.x + 2.2, far.y - 8.4 * at.size];
      drawPainted(ctx, egg, time - PAINTS_FROM, { ...at, x, y, size: at.size * grown });
      drawFingers(ctx, x - 7 * at.size, y + 4.6 * at.size, -1, 0.72 * grown);
      const { color } = strokeAt(egg, time - PAINTS_FROM);
      const reach = mix(BRUSH, { x: 4, y: 13 }, shows);
      const tip = { x: near.x - reach.x, y: near.y - reach.y };
      drawBrush(ctx, near, tip, time < 0.6 ? null : color, grown);
      const handle = { angle: Math.atan2(-reach.y, -reach.x), side: -1 };
      drawFist(ctx, [near.x, near.y], handle, 0, grown);
      if (shows < 0.9) return;
      for (const [aside, up, late] of [
        [-13, 2, 0],
        [-9, 14, 0.44],
        [3, 17, 0.22],
        [-12, -9, 0.66],
      ] as const) {
        const now = wrap(time - late, 1.1);
        drawSparkle(
          ctx,
          x + aside,
          y - up,
          3.4 * Math.sin(Math.min(1, now / 0.5) * Math.PI) * grown,
        );
      }
    },
  },
  yawn: {
    seconds: [YAWN_S, YAWN_S],
    seated: true,
    hands: (time) => {
      const { stretch, covers, rubs } = yawning(time);
      const pats = 1.6 * Math.sin(time * 15) * covers;
      const mouth = mix({ x: 13, y: -31 }, { x: 5 + pats, y: -57 }, covers);
      const eye = { x: 6.4 + Math.sin(time * 13), y: -65.5 + Math.cos(time * 13) };
      return [
        stretch > 0.02 ? mix({ x: -13, y: -31 }, { x: -17, y: -76 }, stretch) : null,
        covers > 0.02 || rubs > 0.02 ? mix(mouth, eye, rubs) : null,
      ];
    },
    face: (time) => {
      const { opens, rubs } = yawning(time);
      return {
        look: 0,
        gaze: 0.35 * opens,
        eyes: Math.max(0, 0.6 - 0.8 * opens - 0.6 * rubs),
        brows: 0.1 + 0.8 * opens,
        open: 0.05 + 0.95 * opens,
        wide: 0.75,
        smile: 0.5 - 0.6 * opens,
      };
    },
  },
  stargaze: {
    seconds: [STARGAZE_S, STARGAZE_S],
    seated: true,
    hands: (time) => [{ x: -11, y: -31 }, spyglassAt(...gazing(time)).hand],
    face: (time) => {
      const [raised] = gazing(time);
      const wow = rise(time, 3.2, 3.5) * (1 - rise(time, 4.2, 4.4)) + rise(time, 6.7, 7);
      return {
        look: 0.55,
        gaze: 0.35 + 0.35 * wow,
        eyes: 1 + 0.3 * wow,
        wink: raised > 0.75 ? 1 : 0,
        brows: 0.4 + 0.6 * wow,
        open: 0.55 * wow,
        wide: 0.85,
        smile: 0.9,
      };
    },
    draw(ctx, time, [, hand], grown) {
      const { angle } = spyglassAt(...gazing(time));
      drawSpyglass(ctx, hand, angle, grown);
      drawFist(ctx, [hand.x, hand.y], { angle: -angle, side: 1, thick: 5.4 }, 0, grown);
    },
  },
  swing: {
    seconds: [SWINGING_S, SWINGING_S],
    // The one with his lantern goes along with that.
    hands: () => [null, null],
    face: (time) => {
      const { aside, up } = swinging(time);
      const wonders = Math.sin(Math.max(0, time - 3.5) * 3.4);
      return {
        look: 0.35 + 0.45 * aside + 0.3 * up * wonders,
        gaze: -0.45 * (1 - up) + 0.25 * up,
        eyes: 1 + 0.14 * up,
        brows: 0.25 + 0.5 * up,
        quirk: 0.5 * up,
        smile: 1 - 0.4 * up,
      };
    },
  },
  peekaboo: {
    seconds: [PEEKABOO_S, PEEKABOO_S],
    seated: true,
    hands: (time) => {
      const { x, y } = leafIn(time);
      return [null, { x, y: y + STEM }];
    },
    face: (time) => {
      const { hides, peeks, boo } = peekaboo(time);
      // At the leaf while it spins, and at us from behind it.
      const spins = 1 - rise(time, 1.5, 1.7);
      return {
        look: 0.75 * spins + 0.5 * peeks,
        gaze: -0.05 * spins,
        eyes: 1 + 0.12 * peeks - 0.35 * boo,
        brows: 0.4 + 0.5 * Math.max(peeks, boo),
        open: 0.15 * peeks + 0.8 * boo,
        wide: 1 - 0.25 * hides * (1 - boo) + 0.2 * boo,
        smile: 1 + 0.3 * boo,
      };
    },
    draw(ctx, time, [, hand], grown) {
      const { twirl } = leafIn(time);
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.scale(grown, grown);
      ctx.translate(0, -STEM);
      ctx.rotate(0.09 * Math.sin(time * 2.7));
      ctx.scale(BIG_LEAF * twirl, BIG_LEAF);
      // A red one of a maple.
      drawLeaf(ctx, 0, 3, twirl < 0);
      ctx.restore();
    },
  },
  nibble: {
    seconds: [NIBBLED_S, NIBBLED_S],
    seated: true,
    hands: (time) => {
      const { first, second, feels } = nibbling(time);
      const rests = { x: 15.5, y: -41 };
      // One of its ears to his lips, and then the other one, which is below that.
      const spot = mix(mix(rests, { x: 16, y: -46.7 }, first), { x: 20, y: -52.2 }, second);
      const wiggles = 0.8 * Math.sin(time * 21) * feels;
      return [feels > 0.02 ? { x: -8.8 + wiggles, y: -31 - 48 * feels } : null, spot];
    },
    face: (time) => {
      const { chews, opens, worried, feels } = nibbling(time);
      const chew = chews * (0.5 + 0.5 * Math.sin(time * 17));
      // At what is left of it, and then at us.
      const grins = rise(time, NIBBLED_S - 1.3, NIBBLED_S - 1.1);
      const relieved = feels * (1 - worried);
      return {
        look: 0.55 * (1 - worried) * (1 - grins) - 0.35 * worried,
        gaze: -0.55 * (1 - worried) * (1 - grins) + worried,
        eyes: 1 - 0.95 * chews + 0.3 * worried - 0.35 * relieved,
        brows: 0.35 + 0.55 * worried + 0.3 * chews,
        frown: -0.7 * worried,
        wink: Number(time > NIBBLED_S - 1 && time < NIBBLED_S - 0.55),
        puff: 0.5 * chews + 0.25 * chew,
        open: 0.75 * opens + 0.14 * chew + 0.3 * worried + 0.3 * Math.max(relieved, grins),
        wide: 1 - 0.3 * Math.max(chews, worried) + 0.1 * grins,
        smile: 1.15 - 1.3 * worried,
      };
    },
    draw(ctx, time, [, hand], grown) {
      const { first, second } = nibbling(time);
      const gone = (bite: number) => (time < bite ? 0 : 0.72);
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.scale(grown, grown);
      ctx.rotate(0.1 - 1.05 * Math.max(first, second));
      ctx.translate(-4.4, -3.6);
      drawBunny(ctx, [gone(NIBBLES[1]), gone(NIBBLES[0])]);
      drawFingers(ctx, 4.8, 3.6, 1, 0.8);
      ctx.restore();
      // Crumbs.
      ctx.fillStyle = '#a5663c';
      for (const bite of NIBBLES) {
        const since = time - bite;
        if (since < 0 || since > 0.6) continue;
        ctx.globalAlpha = Math.min(1, (0.6 - since) * 5);
        for (const [aside, up, size] of [
          [-14, 30, 1.1],
          [9, 42, 0.9],
          [20, 24, 1.2],
          [-5, 12, 0.8],
        ] as const) {
          const x = LIPS.x + 2 + aside * since;
          circle(ctx, x, LIPS.y + 1 - up * since + 190 * since ** 2, size);
        }
        ctx.globalAlpha = 1;
      }
    },
  },
};

export const isPlay = (doing: string): doing is Play => doing in GAMES;
