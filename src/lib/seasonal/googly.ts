/**
 * The googly eyes on the app icons on April Fools' Day. Their pupils are loose: they follow the
 * mouse, or a finger, and otherwise Dan. When the page is scrolled they rattle around.
 */

import type { Point } from './fireworks.ts';

/** A pupil. Its place is in units of the room that it has: 1 away from the middle is the edge. */
export interface Pupil extends Point {
  vx: number;
  vy: number;
}

/** How much it is pulled to where it looks, and how soon it stops wobbling. */
const PULL = 150;
const DRAG = 8.5;
/** It bounces off the edge with this much of its speed. */
const BOUNCE = 0.5;
/** An icon that moves by its own size throws them about this much. */
const RATTLE = 13;
const FASTEST = 26;
/** With nothing to look at they hang down. */
const HANGS: Point = { x: 0.08, y: 0.86 };
/** Something as close as this many times the size of an icon isn't quite at the edge of their view. */
const NEAR = 0.9;

/** Which way to look from the middle of an icon of that size. */
export function lookAt(from: Point, size: number, at: Point | null): Point {
  if (!at) return HANGS;
  const [dx, dy] = [at.x - from.x, at.y - from.y];
  const far = Math.hypot(dx, dy);
  if (far < 1) return { x: 0, y: 0 };
  const out = 0.94 * Math.min(1, far / (size * NEAR));
  return { x: (dx / far) * out, y: (dy / far) * out };
}

/** Move a pupil on. `jolt` is how far its icon has just moved, in units of its size. */
export function stepPupil(pupil: Pupil, to: Point, jolt: Point, seconds: number): void {
  const push = (pull: number, at: number, speed: number, moved: number) => {
    const next = speed + ((pull - at) * PULL - speed * DRAG) * seconds - moved * RATTLE;
    return Math.max(-FASTEST, Math.min(FASTEST, next));
  };
  pupil.vx = push(to.x, pupil.x, pupil.vx, jolt.x);
  pupil.vy = push(to.y, pupil.y, pupil.vy, jolt.y);
  pupil.x += pupil.vx * seconds;
  pupil.y += pupil.vy * seconds;
  const far = Math.hypot(pupil.x, pupil.y);
  if (far <= 1) return;
  const [nx, ny] = [pupil.x / far, pupil.y / far];
  Object.assign(pupil, { x: nx, y: ny });
  const out = pupil.vx * nx + pupil.vy * ny;
  if (out <= 0) return;
  pupil.vx -= (1 + BOUNCE) * out * nx;
  pupil.vy -= (1 + BOUNCE) * out * ny;
}

const isStill = (pupil: Pupil, to: Point) =>
  Math.hypot(pupil.vx, pupil.vy) < 0.05 && Math.hypot(pupil.x - to.x, pupil.y - to.y) < 0.01;

/** One icon with its two eyes. */
interface Face {
  icon: Element;
  pupils: { element: HTMLElement; at: Pupil; shown: string }[];
  /** Where it was on the screen. */
  was: Point | null;
}

export interface Stare {
  /** Both of its pupils move from now on, whenever it is in view. Gives what stops that. */
  add(icon: Element, pupils: readonly HTMLElement[]): () => void;
  destroy(): void;
}

/** The mouse is interesting for this long after it has moved, and a finger for as long as that. */
const MOUSE_MS = 3500;
const TOUCH_MS = 1800;
const MAX_STEP_S = 0.04;
/** While only Dan moves, every other frame is enough. */
const CALM_MS = 30;

/** `findDan` gives where he is on the screen. */
export function createStare(findDan: () => Point | null): Stare {
  const faces = new Map<Element, Face>();
  const seen = new Set<Face>();
  let look: (Point & { until: number }) | null = null;
  let [frame, last] = [0, 0];

  function tick(time: number): void {
    frame = requestAnimationFrame(tick);
    const follows = look !== null && time < look.until;
    if (!follows && time - last < CALM_MS) return;
    const seconds = Math.min(MAX_STEP_S, Math.max(0, (time - last) / 1000));
    last = time;
    const at = follows ? look : findDan();
    // All of the reading first, or the browser would have to work out the page over and over.
    const spots = [...seen].map((face) => {
      const { left, top, width, height } = face.icon.getBoundingClientRect();
      return { face, width, x: left + width / 2, y: top + height / 2 };
    });
    for (const { face, width, x, y } of spots) {
      if (width === 0) continue;
      const { was } = face;
      const jolt = was ? { x: (x - was.x) / width, y: (y - was.y) / width } : { x: 0, y: 0 };
      face.was = { x, y };
      const to = lookAt({ x, y }, width, at);
      for (const { at: pupil } of face.pupils) {
        if (isStill(pupil, to) && jolt.x === 0 && jolt.y === 0) continue;
        // In small steps: it is quick.
        for (let i = 0; i < 2; i++) {
          const part = { x: jolt.x / 2, y: jolt.y / 2 };
          stepPupil(pupil, to, part, seconds / 2);
        }
      }
      for (const pupil of face.pupils) {
        const { x: aside, y: down } = pupil.at;
        const next = `translate(${(aside * 100).toFixed(0)}%, ${(down * 100).toFixed(0)}%)`;
        if (next === pupil.shown) continue;
        pupil.element.style.transform = next;
        pupil.shown = next;
      }
    }
  }

  const listening = new AbortController();
  const onPointer = (event: PointerEvent) => {
    const lasts = event.pointerType === 'mouse' ? MOUSE_MS : TOUCH_MS;
    look = { x: event.clientX, y: event.clientY, until: performance.now() + lasts };
  };
  for (const name of ['pointermove', 'pointerdown'] as const) {
    window.addEventListener(name, onPointer, { passive: true, signal: listening.signal });
  }
  const views = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const face = faces.get(target);
      if (!face) continue;
      face.was = null;
      if (isIntersecting) seen.add(face);
      else seen.delete(face);
    }
    const runs = seen.size > 0;
    if (runs && !frame) frame = requestAnimationFrame(tick);
    if (runs || !frame) return;
    cancelAnimationFrame(frame);
    frame = 0;
  });

  return {
    add(icon, elements) {
      const pupils = elements.map((element) => ({
        element,
        at: { ...HANGS, vx: 0, vy: 0 },
        shown: '',
      }));
      const face: Face = { icon, pupils, was: null };
      faces.set(icon, face);
      views.observe(icon);
      return () => {
        views.unobserve(icon);
        faces.delete(icon);
        seen.delete(face);
      };
    },
    destroy() {
      cancelAnimationFrame(frame);
      frame = 0;
      listening.abort();
      views.disconnect();
      faces.clear();
      seen.clear();
    },
  };
}
