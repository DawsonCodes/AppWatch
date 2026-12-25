/**
 * What Dan does when he has nothing to do (see dan.ts). He stands or sits facing
 * us for all of it. Every spot is measured from where he stands, before he bends
 * his knees or sits down, and the first of two hands is the one on our left.
 */

import { circle, SKIN } from './danLooks.ts';
import type { Pose } from './danLooks.ts';
import type { Point } from './fireworks.ts';

export type Play =
  /** On the edge of something, with his legs over it. He may fall asleep there. */
  | 'sit'
  | 'nap'
  | 'juggle'
  | 'drink'
  | 'photo'
  | 'yoyo'
  | 'jacks'
  /** The news, with its pages, and anything small through a magnifying glass. */
  | 'read'
  | 'magnify'
  /** Rubbing his hands and blowing on them. */
  | 'warm'
  /** Lifting his hat for us. */
  | 'greet';

type Hands = [Point | null, Point | null];
type Face = Pick<
  Pose,
  'look' | 'gaze' | 'eyes' | 'wink' | 'brows' | 'frown' | 'open' | 'wide' | 'smile'
>;

interface Game {
  /** How long he does it, at least and at most. */
  seconds: [least: number, most: number];
  /** He can do it sitting, too. */
  seated?: true;
  hands(time: number): Hands;
  face(time: number): Partial<Face>;
  /** What he has in his hands. `grown` goes from 0 to 1 as he takes it out. */
  draw?(
    ctx: CanvasRenderingContext2D,
    time: number,
    hands: readonly [Point, Point],
    grown: number,
    winter: boolean,
  ): void;
}

const smooth = (part: number) => part * part * (3 - 2 * part);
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
const sipping = (time: number) => {
  const now = wrap(time, SIP_S);
  return rise(now, 0.9, 1.35) - rise(now, 1.95, 2.35);
};

/** The phone goes up, and these are the moments it flashes. */
const PICTURES = [1.9, 2.8];
const holdingUp = (time: number) => rise(time, 0.9, 1.4) - rise(time, 3.4, 3.8);
const flashOf = (time: number) =>
  Math.max(...PICTURES.map((at) => (time < at ? 0 : Math.exp((at - time) * 8))));

/** The yo-yo goes down and up twice, then around, and down and up again. */
const YOYO_S = 1.1;
const SPIN_FROM = 1.5 * YOYO_S;
const SPIN_S = 1.7;
function yoyoAt(time: number): { long: number; angle: number } {
  const spun = Math.min(SPIN_S, Math.max(0, time - SPIN_FROM));
  const down = Math.abs(Math.sin(((time - spun) / YOYO_S) * Math.PI));
  return { long: 5 + 26 * down ** 0.8, angle: smooth(spun / SPIN_S) * Math.PI * 4 };
}

const JACK_S = 0.76;
/** How far his arms and legs are out, and how far off the ground he is. */
export const jackAt = (time: number) => ({
  out: 0.5 - 0.5 * Math.cos((time / JACK_S) * Math.PI * 2),
  hop: 5 * Math.abs(Math.sin((time / JACK_S) * Math.PI * 2)),
});

/** He turns a page of his newspaper this often. */
const PAGE_S = 3.4;
const turning = (time: number) => rise(wrap(time, PAGE_S), PAGE_S - 0.7, PAGE_S - 0.05);

/** The magnifying glass goes up to his eye, and down again to look at something. */
const peering = (time: number) => rise(time, 0.2, 0.7) - rise(time, 4.3, 4.8);

/** He rubs his hands, and then blows on them. */
const WARM_S = 2.6;
const blowing = (time: number) =>
  rise(wrap(time, WARM_S), 1.45, 1.7) - rise(wrap(time, WARM_S), 2.35, 2.6);

/** How far he lifts his hat. */
export const hatLift = (time: number) => 12 * (rise(time, 0.35, 0.65) - rise(time, 1.3, 1.6));

export const GAMES: Record<Play, Game> = {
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
    draw(ctx, time, _hands, grown, winter) {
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
    hands: (time) => [null, mix({ x: 13, y: -35 }, { x: 7.5, y: -56 }, sipping(time))],
    face: (time) => {
      const sip = sipping(time);
      return { look: 0.3, gaze: -0.4, eyes: 1 - 0.95 * sip, brows: 0.5 * sip, smile: 1.2 - sip };
    },
    draw(ctx, time, [, hand], grown, winter) {
      const sip = sipping(time);
      ctx.save();
      ctx.translate(hand.x - 1, hand.y - 1);
      ctx.scale(grown, grown);
      if (winter && sip < 0.9) {
        ctx.strokeStyle = '#aab6c4';
        ctx.lineWidth = 1;
        ctx.lineCap = 'round';
        for (const at of [-2, 1.6]) {
          ctx.globalAlpha = 0.65 * (1 - sip);
          ctx.beginPath();
          for (let i = 0; i <= 8; i++) {
            ctx.lineTo(at + 1.3 * Math.sin(i * 0.9 - time * 4 + at), -6.5 - i * 1.3);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.rotate(-0.6 * sip);
      if (winter) {
        ctx.strokeStyle = '#c23340';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(4.4, 0.2, 2.5, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        ctx.fillStyle = '#dd4450';
        ctx.fillRect(-4.5, -4.8, 9, 9.8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-4.5, -1.2, 9, 2.4);
        ctx.fillStyle = '#6d412a';
        ctx.fillRect(-3.7, -4.8, 7.4, 1.3);
      } else {
        ctx.strokeStyle = '#e0414d';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0.5, 2);
        ctx.lineTo(-2.2, -9.5);
        ctx.stroke();
        ctx.fillStyle = '#ffd95e';
        ctx.fillRect(-4, -4, 8, 9);
        ctx.fillStyle = '#ffeeb0';
        ctx.fillRect(-4, -5.5, 8, 2);
      }
      ctx.restore();
    },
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
      const { long, angle } = yoyoAt(time);
      return [null, { x: 18 + Math.sin(angle) * 2, y: -47 + long * 0.12 }];
    },
    face: (time) => {
      const { long, angle } = yoyoAt(time);
      return { look: 0.8, gaze: 0.7 - (Math.cos(angle) * long) / 18, brows: 0.4, smile: 1.1 };
    },
    draw(ctx, time, [, hand], grown) {
      const { long, angle } = yoyoAt(time);
      const at = {
        x: hand.x + Math.sin(angle) * long * grown,
        y: hand.y + Math.cos(angle) * long * grown,
      };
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
  read: {
    seconds: [PAGE_S * 2, PAGE_S * 3],
    seated: true,
    hands: (time) => {
      const page = Math.sin(turning(time) * Math.PI);
      return [
        { x: -13, y: -38 },
        { x: 13 - 9 * page, y: -38 - 5 * page },
      ];
    },
    face: (time) => {
      // Line by line, and now and then he can't believe it.
      const news = rise(wrap(time, PAGE_S * 2), 2.1, 2.3) - rise(wrap(time, PAGE_S * 2), 3.3, 3.5);
      return {
        ...{ look: (wrap(time, 0.8) / 0.8) * 1.3 - 0.65, gaze: -0.8, eyes: 0.85 + 0.45 * news },
        ...{ brows: 0.1 + 0.9 * news, open: 0.5 * news, wide: 1 - 0.35 * news, smile: 0.8 - news },
      };
    },
    draw(ctx, time, [far, near], grown) {
      const turned = turning(time);
      ctx.save();
      ctx.translate((far.x + 13 + (near.x - 13 + 9 * Math.sin(turned * Math.PI))) / 2, far.y + 1);
      ctx.scale(grown, grown);
      /** A page from the fold to `edge`, which is further down when it isn't flat. */
      const page = (edge: number, paper: string, printed: boolean) => {
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(edge, -9.6);
        ctx.lineTo(edge, 8);
        ctx.lineTo(0, 9.6);
        ctx.closePath();
        ctx.fillStyle = paper;
        ctx.fill();
        ctx.strokeStyle = '#8d96a3';
        ctx.lineWidth = 0.7;
        ctx.stroke();
        if (!printed || Math.abs(edge) < 3) return;
        const at = (part: number, y: number) => [edge * part, y - 1.6 * part] as const;
        ctx.strokeStyle = '#7b8696';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const y of [-0.5, 2, 4.5, 7]) {
          ctx.moveTo(...at(0.14, y));
          ctx.lineTo(...at(y === 7 ? 0.6 : 0.86, y));
        }
        ctx.stroke();
        ctx.strokeStyle = edge < 0 ? '#e0414d' : '#3b7df0';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(...at(0.16, -4.2));
        ctx.lineTo(...at(0.84, -4.2));
        ctx.stroke();
      };
      page(-14, '#f4f1e8', true);
      page(14, '#f4f1e8', true);
      // The one he turns goes over from the right to the left.
      if (turned > 0.02 && turned < 0.98) page(14 * Math.cos(turned * Math.PI), '#e6e1d3', false);
      ctx.restore();
      ctx.fillStyle = SKIN;
      circle(ctx, far.x, far.y, 2.6 * grown);
      circle(ctx, near.x, near.y, 2.6 * grown);
    },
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
    hands: (time) => [{ x: -9.5, y: -74.5 - hatLift(time) }, null],
    face: (time) => ({
      ...{ look: 0, brows: 0.8, smile: 1.2 },
      wink: Number(Math.abs(time - 1) < 0.25),
      open: 0.35 * rise(time, 0.3, 0.6),
    }),
  },
};

export const isPlay = (doing: string): doing is Play => doing in GAMES;
