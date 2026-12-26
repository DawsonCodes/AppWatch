/**
 * The last egg of a hunt hatches. It hops out of the grass like the others, but then
 * it wobbles and gets cracks, until a chick looks out of it. That flies to Dan's head,
 * wherever he goes in the meantime, or to the logo when he isn't around.
 *
 * All of it is only pictures on top of the page, until the chick is where it belongs.
 */

import { isPaintTheme, mayAnimate } from '../motion.ts';
import type { Found, Perch } from './eggFlight.ts';
import { burst, easeOut, mix, onTop, showCount, springy } from './eggFlight.ts';
import { CHICK_HIGH, EGG_PX } from './eggs.ts';
import type { Point } from './fireworks.ts';

const HOP_MS = 360;
const RISES = 52;
const GROWS = 2.5;
/** It wobbles three times, more and more, and gets another crack every time. */
const SHAKES = [
  { from: 560, lasts: 330, far: 8 },
  { from: 1010, lasts: 330, far: 12 },
  { from: 1450, lasts: 380, far: 18 },
] as const;
const OPENS_MS = 1830;
/** The chick looks around from what is left of its egg. Longer, when Dan isn't there yet. */
const LOOKS_MS = 1000;
const WAITS_MS = 3400;
/** It is a bit smaller than its egg, and looks out this far, in units of the egg. */
const CHICK_PART = 0.86;
const LOOKS_OUT = 4.2;
/** So long is it in the air: at least, and for every px of its way up to a limit. */
const FLIES_MS = 1050;
const FLIES_PER_PX = 0.9;
const FLIES_LONGER_MS = 900;
const PAINT_MS = 75;
const DEGREES = 180 / Math.PI;

/** Where the egg breaks, from one side to the other. */
const CRACK = [-9.6, -6.6, -3.9, -0.9, 2, 4.8, 7.2, 9.6].map(
  (x, i) => [x, [0.6, -2, 1.3, -1.8, 1.4, -1.7, 1, -0.6][i]!] as const,
);
/** The same in its picture, which goes from (-9, -12) to (9, 11). */
const EDGE = CRACK.map(([x, y]) =>
  [(x + 9) / 18, (y + 12) / 23].map((part) => `${(part * 100).toFixed(1)}%`).join(' '),
);

/** Between the ears of the logo, in its own units. The second chick is on top of the first one. */
export const ON_LOGO = { x: 15.6, y: -0.6, size: 0.56, most: 2 };

/** Where the next chick goes there, when there are this many already. */
export function perchOnLogo(before: number): Perch | null {
  const logo = document.querySelector('.brand .logo')?.getBoundingClientRect();
  if (!logo) return null;
  const { x, y, size, most } = ON_LOGO;
  const unit = logo.width / 32;
  const up = CHICK_HIGH * size * Math.min(most - 1, before);
  return {
    x: logo.left + x * unit + window.scrollX,
    y: logo.top + (y - up) * unit + window.scrollY,
    ...{ size: size * unit, angle: 0 },
  };
}

/** The egg with a crack, along which it is going to break. */
function crackedOne(picture: Element): { half: SVGElement; crack: SVGElement } {
  const half = picture.cloneNode(true) as SVGElement;
  const crack = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  crack.setAttribute('d', `M${CRACK.map((at) => at.join(' ')).join('L')}`);
  crack.setAttribute('pathLength', '1');
  crack.setAttribute('class', 'egg__crack');
  // Within the shape of the egg.
  half.querySelector('g')?.append(crack);
  return { half, crack };
}

interface Hatching {
  /** Its picture. */
  chick: SVGElement;
  /** What is shown next to the egg. */
  count: string;
  /** How many chicks there are already. */
  before: number;
  /** Dan looks at what is there. Gives where the chick can sit, or null while there is no such place. */
  watch: (at: Point | null) => Perch | null;
  opened: () => void;
  landed: () => void;
}

export function hatchEgg(egg: Found, { chick, count, before, watch, opened, landed }: Hatching) {
  const { x, y, angle, deep } = egg;
  showCount(count, { x, y: y - RISES - 44 });
  if (!mayAnimate(egg.picture)) {
    opened();
    return landed();
  }
  // Until it opens, the upper one is all of it.
  const [top, bottom] = [crackedOne(egg.picture), crackedOne(egg.picture)];
  const all = document.createElement('span');
  all.append(top.half, chick, bottom.half);
  const holder = onTop(all, 'egg-aloft--hatching', { x, y });
  const wings = [...chick.querySelectorAll<SVGElement>('.chick__wing')];
  bottom.half.style.clipPath = `polygon(${[...EDGE, '130% 130%', '-30% 130%'].join()})`;
  for (const one of [chick, bottom.half]) one.style.visibility = 'hidden';

  const paint = isPaintTheme();
  const began = performance.now();
  let isOpen = false;
  /** When it flew off, from where, for how long, and to where. */
  let flight: { at: number; from: Perch; lasts: number; goal: Perch } | null = null;
  /** What there is to look at. */
  let spot: Point = { x, y };

  const put = (half: SVGElement, [aside, down]: [number, number], turn: number, size: number) => {
    half.style.transform = `translate(${aside}px, ${down}px) rotate(${turn}deg) scale(${size})`;
  };

  /** Until it opens: gives how high it is, and how big. */
  function wobble(time: number): { up: number; size: number } {
    const hop = Math.min(1, time / HOP_MS);
    const [up, size] = [RISES * springy(hop), mix(1, GROWS, easeOut(hop))];
    if (isOpen) return { up, size };
    let turn = mix(angle, 0, hop);
    let cracked = 0;
    for (const { from, lasts, far } of SHAKES) {
      const part = Math.min(1, Math.max(0, (time - from) / lasts));
      turn += far * Math.sin(part * Math.PI * 6) * Math.sin(part * Math.PI);
      cracked += Math.min(1, part * 2.5) / SHAKES.length;
    }
    // Around its lower end.
    const [tilt, high] = [turn / DEGREES, 8 * EGG_PX * size];
    put(top.half, [Math.sin(tilt) * high, (1 - Math.cos(tilt)) * high - up], turn, size);
    top.crack.style.strokeDashoffset = `${1 - cracked}`;
    // What is below the ground stays out of sight until it has come up.
    const below = Math.max(0, deep - up);
    top.half.style.clipPath = below > 0 ? `inset(-9px -9px ${below}px -9px)` : '';
    return { up, size };
  }

  /** Where the chick is once it has left its egg, and how much its wings are up. */
  function fly(time: number, { at, from, lasts, goal }: NonNullable<typeof flight>) {
    const part = Math.min(1, (time - at) / lasts);
    const way = part ** 2 * (3 - 2 * part);
    const over = Math.min(120, 46 + 0.12 * Math.hypot(goal.x - from.x, goal.y - from.y));
    const flutter = 5 * Math.sin((time - at) / 52) * Math.sin(part * Math.PI);
    const leans = 0.3 * Math.sign(goal.x - from.x) * Math.sin(part * Math.PI);
    return {
      part,
      flap: Math.sin((time - at) / 38) ** 2 * Math.min(1, 8 * (1 - part)),
      is: {
        x: mix(from.x, goal.x, way),
        y: mix(from.y, goal.y, way) - over * 4 * part * (1 - part) + flutter,
        size: mix(from.size, goal.size, way),
        angle: mix(from.angle, goal.angle, way) + leans,
      },
    };
  }

  const frame = (now: number) => {
    // The hunt was turned off.
    if (!holder.isConnected) return void watch(null);
    const time = paint ? Math.floor((now - began) / PAINT_MS) * PAINT_MS : now - began;
    const perch = watch(spot);
    const { up, size } = wobble(time);
    const since = time - OPENS_MS;
    spot = { x, y: y - up };
    if (since < 0) return requestAnimationFrame(frame);
    if (!isOpen) {
      isOpen = true;
      for (const one of [chick, bottom.half]) one.style.visibility = '';
      top.half.style.clipPath = `polygon(${[...EDGE, '130% -30%', '-30% -30%'].join()})`;
      burst({ x, y: y - up - 6 }, 26, 96);
      opened();
    }

    // Its upper part flies off, and the rest falls down once nobody is in it.
    const gone = since / 1000;
    put(top.half, [-62 * gone, 470 * gone ** 2 - 190 * gone - up], -310 * gone, size);
    top.half.style.opacity = `${1 - Math.max(0, gone - 0.55) / 0.3}`;
    const left = flight ? (time - flight.at) / 1000 : 0;
    const looks = Math.sin(since / 210) * Math.min(1, since / 400);
    put(bottom.half, [10 * left, 430 * left ** 2 - 40 * left - up], looks * 3 + 70 * left, size);
    bottom.half.style.opacity = `${1 - Math.max(0, left - 0.4) / 0.25}`;

    const own = EGG_PX * size;
    let at: Perch = {
      ...{ x: x + looks * 1.5, angle: looks * 0.11 },
      y: y - up - LOOKS_OUT * own * springy(Math.min(1, since / 340)),
      size: own * CHICK_PART * springy(Math.min(1, since / 260)),
    };
    let flap = since < 620 ? Math.sin(since / 48) ** 2 : 0;
    if (!flight && since > LOOKS_MS) {
      const goal = perch ?? (since > WAITS_MS ? perchOnLogo(before) : null);
      const way = goal ? Math.hypot(goal.x - at.x, goal.y - at.y) : 0;
      const lasts = FLIES_MS + Math.min(FLIES_LONGER_MS, way * FLIES_PER_PX);
      if (goal) flight = { at: time, from: at, lasts, goal };
    }
    let isThere = false;
    if (flight) {
      flight.goal = perch ?? flight.goal;
      const { is, part, ...moves } = fly(time, flight);
      [at, flap, isThere] = [is, moves.flap, part === 1];
    }
    spot = at;
    // Its picture has 2 px for every unit (see eggs.css).
    chick.style.transform =
      `translate(${at.x - x}px, ${at.y - y}px)` + ` rotate(${at.angle}rad) scale(${at.size / 2})`;
    for (const wing of wings) wing.style.transform = `rotate(${-108 * flap}deg)`;
    if (!isThere) return requestAnimationFrame(frame);
    landed();
    // Until it can be seen where it sits now.
    return requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        holder.remove();
        watch(null);
      }),
    );
  };
  frame(began);
}
