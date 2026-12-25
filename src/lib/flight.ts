/**
 * An app's icon and name go along when its page opens, from its card to the top of
 * the page, and back to the card when it closes.
 *
 * The pages themselves switch at once. What flies are pictures on top of them, and
 * the real ones show up when those have landed.
 */

import { useLayoutEffect, useRef } from 'preact/hooks';
import { pictureOf } from './glide.ts';
import { eased, mayAnimate } from './motion.ts';

const FLIGHT_MS = 400;
const EASING = 'cubic-bezier(0.25, 0.85, 0.25, 1)';

/** What shows an app on the list: its card, an update of it, or that one is expected. */
const ON_LIST = '.card, .release, .expected__item';
/** And in a year of updates: its place, a day with an update of it, or a record. */
const APPS = `${ON_LIST}, .rank, .wall__app, .record`;
const NAMES =
  '.card__link, .release__name, .expected__name, .rank__name, .record__name, .app-hero__name';
const PAGES = '.app-page, .list-page, .year-page';

/** The icon or the name of an app, as it is on the screen right now. */
interface Part {
  element: HTMLElement;
  at: DOMRect;
  /** The size of its letters, or of the whole icon. */
  size: number;
}

interface Seen {
  icon: Part;
  /** Unless that doesn't fit on one line. */
  name: Part | null;
}

/** What is in the air. */
let aloft: { [part in keyof Seen]?: HTMLElement } = {};

function nameIn(app: Element): Part | null {
  const element = app.querySelector<HTMLElement>(NAMES);
  if (!element) return null;
  const text = document.createRange();
  text.selectNodeContents(element.querySelector('.letters') ?? element);
  const at = text.getBoundingClientRect();
  const size = parseFloat(getComputedStyle(element).fontSize);
  const room = element.closest('.card__name, .expected__name') ?? element;
  const fits = at.height < size * 1.9 && room.scrollWidth <= room.clientWidth + 1;
  return at.width > 0 && fits ? { element, at, size } : null;
}

function lookAt(app: Element | null): Seen | null {
  const element = app?.querySelector<HTMLElement>('.app-icon');
  if (!app || !element) return null;
  const at = element.getBoundingClientRect();
  const visible = at.width > 0 && at.bottom > 0 && at.top < window.innerHeight;
  return visible ? { icon: { element, at, size: at.width }, name: nameIn(app) } : null;
}

const away = (a: DOMRect, b: DOMRect) => Math.hypot(a.left - b.left, a.top - b.top);

/** Where this app is on the list: the one that is the closest to `at`, if it can be seen. */
function findOnList(key: string, at: DOMRect | null): Seen | null {
  const seen = [...document.querySelectorAll<HTMLElement>(APPS)]
    .filter((app) => app.dataset.key === key)
    .map(lookAt)
    .filter((one) => one !== null);
  if (at) seen.sort((a, b) => away(a.icon.at, at) - away(b.icon.at, at));
  return seen[0] ?? null;
}

/** If it was still in the air, it goes on from there. */
function catchUp(seen: Seen | null): Seen | null {
  for (const part of ['icon', 'name'] as const) {
    const [flying, one] = [aloft[part], seen?.[part]];
    if (flying && one) {
      const at = flying.getBoundingClientRect();
      Object.assign(one, { at, size: (one.size * at.height) / flying.offsetHeight });
    }
    flying?.remove();
  }
  aloft = {};
  return seen;
}

/** From where it was to where it is, growing or shrinking on the way. */
function fly(part: keyof Seen, picture: HTMLElement, from: Part, to: Part): void {
  const { left, top, width, height } = to.at;
  // It scrolls along with the page.
  Object.assign(picture.style, {
    ...{ left: `${left + window.scrollX}px`, top: `${top + window.scrollY}px` },
    ...{ width: `${width}px`, height: `${height}px` },
  });
  picture.classList.add('picture', 'picture--aloft');
  document.body.append(picture);
  aloft[part] = picture;
  const scale = from.size / to.size;
  const x = from.at.left - left;
  const y = from.at.top + from.at.height / 2 - top - (height / 2) * scale;
  const flight = picture.animate(
    [{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: 'none' }],
    { duration: FLIGHT_MS, easing: eased(EASING, 7), fill: 'forwards' },
  );
  // The real one is out of sight until then, whatever happens not for longer than this.
  const hidden = to.element.animate({ opacity: [0, 0] }, 2 * FLIGHT_MS);
  flight.onfinish = () => {
    hidden.cancel();
    picture.remove();
    if (aloft[part] === picture) delete aloft[part];
  };
}

/** The name as it is where it lands. */
function nameTag({ element, at }: Part): HTMLElement {
  const tag = document.createElement('span');
  const letters = element.querySelector('.letters');
  if (letters) tag.append(letters.cloneNode(true));
  else tag.textContent = element.textContent;
  const { fontFamily, fontSize, fontWeight, letterSpacing, color } = getComputedStyle(element);
  Object.assign(tag.style, { fontFamily, fontSize, fontWeight, letterSpacing, color });
  tag.style.lineHeight = `${at.height}px`;
  tag.setAttribute('aria-hidden', 'true');
  return tag;
}

/**
 * Lets the app that is open (its key, or null on the list) fly along. The page has
 * to be scrolled to where it belongs before this is used.
 */
export function useFlight(open: string | null): void {
  const shown = useRef(open);
  /** Where it was before the page switched. */
  const from = useRef<Seen | null>(null);
  /** Which of the ones on the list was pressed, and where that was. */
  const pressed = useRef<HTMLElement | null>(null);
  const place = useRef<DOMRect | null>(null);

  useLayoutEffect(() => {
    const press = ({ target }: MouseEvent) => {
      pressed.current = target instanceof Element ? target.closest<HTMLElement>(APPS) : null;
    };
    document.addEventListener('click', press, true);
    return () => document.removeEventListener('click', press, true);
  }, []);

  if (open !== shown.current) {
    // What is on the page is still what it was.
    if (open === null) from.current = catchUp(lookAt(document.querySelector('.app-hero')));
    else if (shown.current === null) {
      const own = pressed.current?.dataset.key === open ? lookAt(pressed.current) : null;
      from.current = catchUp(own ?? findOnList(open, null));
      place.current = from.current?.icon.at ?? null;
    }
  }

  useLayoutEffect(() => {
    const [start, last] = [from.current, shown.current];
    from.current = null;
    shown.current = open;
    if (!start || !mayAnimate(start.icon.element)) return;
    const find = () =>
      open !== null
        ? lookAt(document.querySelector('.app-hero'))
        : last !== null
          ? findOnList(last, place.current)
          : null;
    const page = find()?.icon.element.closest<HTMLElement>(PAGES);
    if (!page) return;
    // The page itself doesn't move, or it would land next to its place.
    for (const animation of page.getAnimations()) animation.cancel();
    page.animate({ opacity: [0, 1] }, { duration: 260, easing: eased('ease-out', 4) });
    const end = find()!;
    fly('icon', pictureOf(start.icon.element), start.icon, end.icon);
    if (!start.name || !end.name) return;
    fly('name', nameTag(end.name), start.name, end.name);
    // It mostly comes from below, so the line under it waits until it is past.
    const under = page.querySelector('.app-hero__dev');
    under?.animate(
      { opacity: [0, 1] },
      { delay: FLIGHT_MS * 0.9, duration: 180, easing: eased('ease-out', 3), fill: 'backwards' },
    );
  }, [open]);
}
