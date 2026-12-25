/**
 * Cards that glide to their new places when others come or go: after a filter, a
 * search, another order, or a check that brought news. The ones that go fade out
 * where they were, and new ones come up.
 *
 * The page itself changes at once. Only what someone sees moves, for a moment, so
 * everything can be pressed right away and nothing can end up in the wrong place.
 */

import type { RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { eased, GLIDE, mayAnimate } from './motion.ts';

const GLIDE_MS = 340;
const COMES_MS = 260;
const GOES_MS = 130;
/** When cards come up one after another, the last ones don't take longer than this many. */
const AT_ONCE = 14;
/** When the cards are where they belong again. */
let settled = 0;

/** Whether cards are on their way. Where they are right now is not where they belong. */
export const isGliding = (): boolean => performance.now() < settled;

/** Where cards are on the screen, and pictures of the ones that are about to go. */
export interface Places {
  cards: Map<string, DOMRect>;
  leaving: { picture: HTMLElement; at: DOMRect }[];
}

const cardsIn = (grid: Element) => [...grid.children] as HTMLElement[];
const inView = ({ top, bottom }: DOMRect) => bottom > 0 && top < window.innerHeight;

/** A picture of something on the page, to show on top of it. */
export function pictureOf(element: HTMLElement): HTMLElement {
  const picture = element.cloneNode(true) as HTMLElement;
  for (const one of [picture, ...picture.querySelectorAll('[id]')]) one.removeAttribute('id');
  for (const img of picture.querySelectorAll('img')) {
    // It has been loaded already.
    img.loading = 'eager';
    img.decoding = 'sync';
  }
  delete picture.dataset.key;
  // Dan may be standing on it.
  Object.assign(picture.style, { translate: '', rotate: '' });
  picture.classList.add('picture');
  picture.setAttribute('aria-hidden', 'true');
  picture.inert = true;
  return picture;
}

/** Remember where everything is, just before only the cards in `staying` are left. */
export function placesOf(grid: HTMLElement, staying: ReadonlySet<string>): Places {
  const places: Places = { cards: new Map(), leaving: [] };
  if (!mayAnimate(grid)) return places;
  for (const card of cardsIn(grid)) {
    const at = card.getBoundingClientRect();
    const key = card.dataset.key ?? '';
    places.cards.set(key, at);
    if (!staying.has(key) && inView(at)) places.leaving.push({ picture: pictureOf(card), at });
  }
  return places;
}

/** Something new comes up. */
function comeUp(element: Element, delay: number): void {
  element.animate(
    [
      { opacity: 0, transform: 'translateY(14px) scale(0.985)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: COMES_MS, delay, easing: eased('ease-out', 4), fill: 'backwards' },
  );
}

/** They fade out where they were. The ones from before that are gone by then. */
let gone: HTMLElement[] = [];
function goAway(leaving: Places['leaving']): void {
  for (const picture of gone) picture.remove();
  gone = leaving.map(({ picture, at: { left, top, width, height } }) => {
    Object.assign(picture.style, {
      ...{ left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` },
    });
    document.body.append(picture);
    const fading = picture.animate(
      { opacity: 0, transform: 'scale(0.96)' },
      { duration: GOES_MS, easing: eased('ease-in', 3), fill: 'forwards' },
    );
    fading.onfinish = () => picture.remove();
    return picture;
  });
}

/** The grid has changed. What is or was in view goes from where it was to where it is. */
export function glide(grid: HTMLElement, before: Places): void {
  if (!mayAnimate(grid)) return;
  const cards = cardsIn(grid);
  // Whoever was still on the way starts from there.
  for (const card of cards) {
    for (const animation of card.getAnimations()) {
      if (!(animation instanceof CSSTransition)) animation.cancel();
    }
  }
  const places = cards.map((card) => card.getBoundingClientRect());
  let moves = before.leaving.length > 0;
  cards.forEach((card, index) => {
    const now = places[index]!;
    const was = before.cards.get(card.dataset.key ?? '');
    const seen = was !== undefined && inView(was);
    if (!inView(now)) {
      if (seen) before.leaving.push({ picture: pictureOf(card), at: was });
      return;
    }
    const [x, y] = seen ? [was.left - now.left, was.top - now.top] : [0, 0];
    if (seen && Math.abs(x) < 1 && Math.abs(y) < 1) return;
    moves = true;
    if (!seen) return comeUp(card, GOES_MS / 2);
    card.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
      duration: GLIDE_MS,
      easing: eased(GLIDE, 6),
    });
  });
  goAway(before.leaving);
  if (moves) settled = performance.now() + GLIDE_MS;
}

/** What is in view comes up one after another. */
export function cascade(elements: Iterable<Element>, stepMs: number): void {
  let count = 0;
  for (const element of elements) {
    if (!mayAnimate(element)) return;
    if (inView(element.getBoundingClientRect())) comeUp(element, count * stepMs);
    if (count < AT_ONCE) count++;
  }
}

/**
 * For an element whose children come and go: when that or their order changes, they
 * glide to their new places. `order` has the `data-key` of every child.
 */
export function useGlide<T extends HTMLElement>(order: readonly string[]): RefObject<T> {
  const grid = useRef<T>(null);
  const before = useRef<Places | null>(null);
  const now = order.join('\n');
  const shown = useRef(now);
  // What is on the page is still what it was.
  if (grid.current && now !== shown.current)
    before.current = placesOf(grid.current, new Set(order));

  useLayoutEffect(() => {
    shown.current = now;
    if (before.current && grid.current) glide(grid.current, before.current);
    before.current = null;
  }, [now]);
  return grid;
}
