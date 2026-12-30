/**
 * AppWatch motion (JavaScript side).
 *
 * What only fades, or moves by itself, is plain CSS (see motion.css). What is
 * here has to know where something was before: the highlight of a switch, text
 * that folds out, a page that comes in from the side. Cards that move to another
 * place are in glide.ts, and an app's icon that goes along to its page in flight.ts.
 *
 * All of it is skipped under prefers-reduced-motion, and leaves nothing behind:
 * an animation that is over, or that someone interrupts, is as if it never was.
 */

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Whether to animate this at all. */
export function mayAnimate<T extends Element>(el: T | null): el is T {
  return el !== null && typeof el.animate === 'function' && !prefersReducedMotion();
}

/** The same movement in a few steps in MS Paint. */
export function eased(smooth: string, steps: number): string {
  return isPaintTheme() ? `steps(${steps}, end)` : smooth;
}

export const GLIDE = 'cubic-bezier(0.3, 0.8, 0.3, 1)';
const SETTLE = 'cubic-bezier(0.16, 1, 0.3, 1)';

/** Slide a switch's highlight from one option to the next, also when it was still moving. */
export function slideHighlight(from: HTMLElement, to: HTMLElement): void {
  if (!mayAnimate(to)) return;
  const [start, end] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
  for (const running of from.getAnimations()) running.cancel();
  if (start.width === 0 || end.width === 0) return;
  to.animate(
    [
      {
        transform: `translate(${start.left - end.left}px, ${start.top - end.top}px)`,
        width: `${start.width}px`,
      },
      { transform: 'none', width: `${end.width}px` },
    ],
    { duration: 280, easing: eased(GLIDE, 6) },
  );
}

/** Another view or platform comes in from the side on which its tab is (it fades in by itself). */
export function comeIn(el: HTMLElement | null, side: number): void {
  if (!mayAnimate(el) || side === 0) return;
  // No further than the edge of the page, or that would get wider for a moment.
  const room = document.documentElement.clientWidth - el.getBoundingClientRect().right;
  const from = side < 0 ? -24 : Math.min(24, Math.max(0, room));
  el.animate([{ transform: `translateX(${from}px)` }, { transform: 'none' }], {
    duration: 320,
    easing: eased(SETTLE, 5),
  });
}

/** Text that was this high folds out, or in again. */
export function unfold(el: HTMLElement, from: number): void {
  if (!mayAnimate(el)) return;
  for (const animation of el.getAnimations()) animation.cancel();
  const to = el.offsetHeight;
  // No further than anyone can see, or a long text would only flash by.
  const most = Math.min(from, to) + window.innerHeight;
  const [start, end] = [from, to].map((height) => Math.min(height, most));
  if (start === end) return;
  const duration = Math.min(380, 200 + Math.abs(start! - end!) * 0.3);
  el.animate(
    [start, end].map((height) => ({ height: `${height}px`, overflow: 'hidden' })),
    { duration, easing: eased(SETTLE, 6) },
  );
}

/** What is in it now is something else. */
export function fadeOver(el: HTMLElement): void {
  if (mayAnimate(el)) el.animate({ opacity: [0, 1] }, { duration: 240, easing: 'ease-out' });
}

/** Numbers and versions roll over when they change on the page. */
export function rollOver(el: HTMLElement): void {
  if (!mayAnimate(el)) return;
  const { top, bottom } = el.getBoundingClientRect();
  if (bottom < 0 || top > window.innerHeight) return;
  const running = el.getAnimations();
  // Again already, like while someone types: that would only flicker.
  if (running.length > 0) return running.forEach((animation) => animation.cancel());
  el.animate(
    [
      { opacity: 0, transform: 'translateY(55%)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 260, easing: eased(SETTLE, 4) },
  );
}

/** It goes away, and `then` it is gone. Unless something else has taken it off the page by then. */
export function leave(el: HTMLElement | null, then: () => void): void {
  if (!mayAnimate(el)) return then();
  const last = el.animate(
    { opacity: 0, translate: '0 10px' },
    { duration: 150, easing: eased('ease-in', 3), fill: 'forwards' },
  );
  last.onfinish = () => el.isConnected && then();
}

export function isPaintTheme(): boolean {
  return document.documentElement.getAttribute('data-theme') === 'ms-paint';
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
}
type StartViewTransition = (update: () => void) => ViewTransitionLike;

let themeTransition: ViewTransitionLike | null = null;

/** Theme change revealed as a growing circle from `origin` (stepped in MS Paint). */
export function themeReveal(update: () => void, origin: Element | null, toPaint: boolean): void {
  const start = (document as Document & { startViewTransition?: StartViewTransition })
    .startViewTransition;
  if (typeof start !== 'function' || prefersReducedMotion() || document.hidden) {
    update();
    return;
  }
  themeTransition?.skipTransition?.();
  const rect = origin?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 40;
  const y = rect ? rect.top + rect.height / 2 : 30;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  const root = document.documentElement;
  root.dataset.vt = 'theme';
  const vt = start.call(document, update);
  themeTransition = vt;
  vt.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: toPaint ? 720 : 620,
          easing: toPaint ? 'steps(9, end)' : 'cubic-bezier(0.65, 0, 0.25, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    })
    .catch(() => {});
  vt.finished
    .catch(() => {})
    .finally(() => {
      if (themeTransition === vt) {
        themeTransition = null;
        delete root.dataset.vt;
      }
    });
}

/** How many sparks fly off a star. */
const SPARKS = 7;

/** A star that is switched on turns with a pop, and sparks fly off it. Switched off it only dips. */
export function starPop(el: Element, watching: boolean): void {
  const star = el.firstElementChild;
  if (!mayAnimate(star)) return;
  for (const animation of el.getAnimations({ subtree: true })) animation.cancel();
  if (!watching) {
    star.animate([{ scale: '1' }, { scale: '0.78', offset: 0.4 }, { scale: '1' }], {
      duration: 260,
      easing: eased('ease-out', 4),
    });
    return;
  }
  // One fifth of a turn looks the same again.
  star.animate(
    [
      { scale: '0.6', rotate: '-72deg' },
      { scale: '1.32', rotate: '6deg', offset: 0.45 },
      { scale: '0.95', rotate: '0deg', offset: 0.72 },
      { scale: '1', rotate: '0deg' },
    ],
    { duration: 460, easing: eased('ease-out', 6) },
  );
  for (let i = 0; i < SPARKS; i++) {
    const spark = document.createElement('i');
    spark.className = 'spark';
    el.append(spark);
    const turn = `rotate(${((i + 0.5) / SPARKS) * 360}deg)`;
    const flight = spark.animate(
      [
        { opacity: 0, transform: `${turn} translateY(-5px) scale(0.6)` },
        { opacity: 1, transform: `${turn} translateY(-11px) scale(1)`, offset: 0.25 },
        { opacity: 1, transform: `${turn} translateY(-16px) scale(0.9)`, offset: 0.6 },
        { opacity: 0, transform: `${turn} translateY(-19px) scale(0.3)` },
      ],
      { duration: 520, delay: 90, easing: eased('ease-out', 6), fill: 'both' },
    );
    flight.onfinish = flight.oncancel = () => spark.remove();
  }
}

export type SeasonIcon =
  | 'snow'
  | 'leaves'
  | 'pumpkins'
  | 'turkey'
  | 'hearts'
  | 'eggs'
  | 'pranks'
  | 'balloons'
  | 'fireworks';

/** The button for the season does what is on it when it is switched on. */
export function seasonPop(el: Element | null, icon: SeasonIcon): void {
  if (!mayAnimate(el)) return;
  const steps = {
    // A sixth of a turn, and it looks the same again.
    snow: [
      { rotate: '-60deg', scale: '0.8' },
      { rotate: '8deg', scale: '1.1', offset: 0.6 },
    ],
    // Down from one side to the other.
    leaves: [
      { translate: '-5px -9px', rotate: '-50deg', opacity: 0 },
      { translate: '4px -3px', rotate: '26deg', opacity: 1, offset: 0.4 },
      { translate: '-2px 1px', rotate: '-12deg', offset: 0.72 },
    ],
    // It hops up and lands on its behind.
    pumpkins: [
      { scale: '1.2 0.7', translate: '0 3px' },
      { scale: '0.95 1.12', translate: '0 -6px', rotate: '-12deg', offset: 0.35 },
      { scale: '1.12 0.86', translate: '0 1px', rotate: '6deg', offset: 0.65 },
    ],
    // It struts, from one foot to the other.
    turkey: [
      { scale: '0.7 0.8', rotate: '-20deg' },
      { scale: '1.22 1.12', rotate: '14deg', translate: '2px -3px', offset: 0.3 },
      { scale: '1.12', rotate: '-12deg', translate: '-2px -1px', offset: 0.55 },
      { scale: '1.04', rotate: '7deg', translate: '1px -1px', offset: 0.78 },
    ],
    hearts: [
      { scale: '0.8' },
      { scale: '1.28', offset: 0.25 },
      { scale: '0.95', offset: 0.45 },
      { scale: '1.15', offset: 0.65 },
    ],
    // From one side to the other, like an egg does.
    eggs: [
      { scale: '0.8', rotate: '-24deg' },
      { scale: '1.22', rotate: '20deg', offset: 0.3 },
      { scale: '1.1', rotate: '-14deg', offset: 0.55 },
      { scale: '1.02', rotate: '7deg', offset: 0.78 },
    ],
    // They roll once around.
    pranks: [
      { scale: '0.75' },
      { scale: '1.3 1.05', rotate: '-14deg', offset: 0.3 },
      { scale: '1.05 1.25', rotate: '12deg', offset: 0.6 },
    ],
    // Up, and down again on its string.
    balloons: [
      { scale: '0.7', translate: '0 5px' },
      { scale: '1.12', translate: '0 -4px', rotate: '-8deg', offset: 0.4 },
      { scale: '1', translate: '0 1px', rotate: '5deg', offset: 0.7 },
    ],
    fireworks: [
      { scale: '0.2', opacity: 0.4 },
      { scale: '1.2', opacity: 1, offset: 0.55 },
    ],
  };
  el.animate([...steps[icon], { rotate: '0deg', scale: '1', translate: '0 0' }], {
    duration: 520,
    easing: eased('ease-out', 6),
  });
}
