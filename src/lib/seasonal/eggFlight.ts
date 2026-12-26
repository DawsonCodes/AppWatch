/**
 * An egg that someone has found hops out of the grass, shows itself, and flies to
 * where the eggs are counted: Dan's basket if he can catch it, or the button at the
 * top of the page. Petals fly up where it was, with how many that makes.
 *
 * All of it is only pictures on top of the page, which has changed already.
 */

import { isPaintTheme, mayAnimate } from '../motion.ts';
import { EGG_PX, PETALS } from './eggs.ts';
import type { Point } from './fireworks.ts';

/** A place for an egg or a chick, by its middle, in px from the upper left corner of the page. */
export interface Perch extends Point {
  /** How many px one of its own units is there (see eggs.ts), and how it is turned, in radians. */
  size: number;
  angle: number;
}

/** Where it has to be, and how much later. */
export interface Landing extends Perch {
  seconds: number;
}

/** What someone has found, and where that was in the page. */
export interface Found extends Point {
  picture: Element;
  /** How it was turned, in degrees, and how many px of it were out of sight. */
  angle: number;
  deep: number;
}

const HOP_MS = 330;
/** It is in the air for as long as this, until it flies off. */
const SHOWS_MS = 560;
const FLIES_MS = 600;
const RISES = 34;
const GROWS = 1.85;
/** How much smaller it is on the button that counts them. */
const COUNTED = 0.75;
/** Without anywhere to go it only gets out of sight. */
const VANISHES_MS = 220;
const COUNT_MS = 1500;

export const mix = (from: number, to: number, part: number) => from + (to - from) * part;
export const easeOut = (part: number) => 1 - (1 - part) ** 3;
/** A bit too far, and back. */
export const springy = (part: number) => 1 + 2.7 * (part - 1) ** 3 + 1.7 * (part - 1) ** 2;

/** Move along a way that is worked out for every moment. MS Paint has fewer of them. */
function along(
  element: Element,
  duration: number,
  at: (time: number) => Keyframe,
  options: KeyframeAnimationOptions = {},
): Animation {
  const paint = isPaintTheme();
  const count = Math.max(1, Math.round(duration / (paint ? 75 : 25)));
  const frames = Array.from({ length: count + 1 }, (_, i) => ({
    ...at((duration * i) / count),
    ...(paint && { easing: 'step-end' }),
  }));
  return element.animate(frames, { duration, fill: 'both', ...options });
}

/** Puts something on top of the page, with its middle on this spot. */
export function onTop<T extends Element>(element: T, name: string, { x, y }: Point): HTMLElement {
  const holder = document.createElement('span');
  holder.className = `egg-aloft ${name}`;
  holder.setAttribute('aria-hidden', 'true');
  Object.assign(holder.style, { left: `${x}px`, top: `${y}px` });
  holder.append(element);
  document.body.append(holder);
  return holder;
}

/** Petals fly up from there, and fall. */
export function burst({ x, y }: Point, count: number, far: number): void {
  for (let i = 0; i < count; i++) {
    const petal = document.createElement('i');
    const holder = onTop(petal, 'egg-aloft--petal', { x, y });
    if (!mayAnimate(petal)) return holder.remove();
    petal.style.background = PETALS[i % PETALS.length]!;
    const angle = (i / count) * Math.PI * 2 + Math.random();
    const speed = far * (0.6 + 0.6 * Math.random());
    const turn = 200 + 500 * Math.random();
    const size = 0.7 + 0.6 * Math.random();
    const flight = along(petal, 700 + 300 * Math.random(), (time) => {
      const part = time / 1000;
      const slower = (1 - Math.exp(-4 * part)) / 4;
      const left = Math.cos(angle) * speed * 4 * slower;
      const top = Math.sin(angle) * speed * 4 * slower - 30 * part + 150 * part ** 2;
      return {
        transform: `translate(${left}px, ${top}px) rotate(${turn * part}deg) scale(${size})`,
        opacity: Math.min(1, 3 - 3.4 * part),
      };
    });
    flight.onfinish = () => holder.remove();
  }
}

/** How many that makes, for a moment. */
export function showCount(text: string, at: Point): void {
  const count = document.createElement('b');
  count.textContent = text;
  const holder = onTop(count, 'egg-aloft--count', at);
  if (!mayAnimate(count)) {
    setTimeout(() => holder.remove(), COUNT_MS);
    return;
  }
  const flight = along(count, COUNT_MS, (time) => {
    const [comes, goes] = [Math.min(1, time / 260), Math.max(0, time / COUNT_MS - 0.78) / 0.22];
    return {
      transform: `translateY(${-16 * easeOut(time / COUNT_MS)}px) scale(${springy(comes)})`,
      opacity: Math.min(1, comes * 2) * (1 - goes),
    };
  });
  flight.onfinish = () => holder.remove();
}

/** The button that counts them, if it can be seen. */
function findButton(): Landing | null {
  const icon = document.querySelector('.season-toggle--eggs svg');
  const at = icon?.getBoundingClientRect();
  if (!at || at.bottom < 0 || at.top > window.innerHeight) return null;
  return {
    x: at.left + at.width / 2 + window.scrollX,
    y: at.top + at.height / 2 + window.scrollY,
    ...{ seconds: (SHOWS_MS + FLIES_MS) / 1000, size: COUNTED * EGG_PX, angle: 0 },
  };
}

/** Lets it fly, and tells when it has landed. */
export function flyEgg(egg: Found, catcher: Landing | null, count: string, landed: () => void) {
  const { x, y, angle, deep } = egg;
  const picture = egg.picture.cloneNode(true) as SVGElement;
  const holder = onTop(picture, 'egg-aloft--egg', { x, y });
  showCount(count, { x, y: y - RISES - 34 });
  if (!mayAnimate(picture)) {
    holder.remove();
    return landed();
  }
  const goal = catcher ?? findButton();
  const total = goal ? goal.seconds * 1000 : SHOWS_MS + VANISHES_MS;
  const [dx, dy] = goal ? [goal.x - x, goal.y - y + RISES] : [0, 0];
  // Up and over, further when there is more of it.
  const arc = Math.min(90, 24 + 0.2 * Math.hypot(dx, dy));
  const turn = (dx < 0 ? -360 : 360) + ((goal?.angle ?? 0) * 180) / Math.PI;
  const lands = goal ? goal.size / EGG_PX : 0;
  const flight = along(picture, total, (time) => {
    const hop = springy(Math.min(1, time / HOP_MS));
    const part = Math.max(0, (time - SHOWS_MS) / (total - SHOWS_MS));
    const way = part ** 2 * (2.2 - 1.2 * part);
    // It falls into his basket from above.
    const [aside, down] = catcher ? [part ** 2 * (3 - 2 * part), part ** 2] : [way, way];
    const wobble = 9 * Math.sin((time / HOP_MS) * 3) * (1 - part);
    const up = RISES * hop + (goal ? 4 * arc * part * (1 - part) : 8 * part);
    const size = mix(mix(1, GROWS, easeOut(Math.min(1, time / HOP_MS))), lands, way);
    // What is below the ground stays out of sight until it has come up.
    const below = Math.max(0, deep - up);
    return {
      transform:
        `translate(${dx * aside}px, ${dy * down - up}px)` +
        ` rotate(${mix(angle, 0, Math.min(1, hop)) + wobble + turn * way}deg) scale(${size})`,
      clipPath: below > 0 ? `inset(-9px -9px ${below}px -9px)` : 'inset(-9px)',
    };
  });
  setTimeout(() => burst({ x, y: y - 6 }, 9, 46), HOP_MS * 0.4);
  flight.onfinish = () => {
    landed();
    // Until it can be seen where it has gone.
    requestAnimationFrame(() => requestAnimationFrame(() => holder.remove()));
  };
}
