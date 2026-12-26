/** Where on the page snow and leaves can lie, and Dan can do something with them. */

/** Where something can settle: the top edge of a box, in px on the visible page. */
export interface Ledge {
  /** Each place keeps what is on it while another page is open. */
  name: string;
  /** The CSS variable with its corner radius. */
  corner: string;
  /** Free space above it, in px: nothing on it gets any higher. */
  room?: number;
  /** What is right above it, as a selector: what is on it is behind that. */
  under: string;
  x: number;
  y: number;
  width: number;
}

/** No page has more than one of these. */
const LEDGES = [
  {
    name: 'search',
    selector: '.search',
    corner: '--radius-sm',
    under: '.intro__title, .year-link',
  },
  {
    name: 'next-update',
    selector: '.forecast',
    corner: '--radius-lg',
    room: 18,
    under: '.platform-tabs',
  },
  {
    name: 'year',
    selector: '.year-page__body > .section',
    corner: '--radius',
    room: 18,
    under: '.year-page__head h1, .year-page__head .filters > *',
  },
];

/** The one that the page has right now. */
export function findLedge(): Ledge | null {
  for (const { selector, ...ledge } of LEDGES) {
    const box = document.querySelector(selector)?.getBoundingClientRect();
    if (box) return { ...ledge, x: box.x, y: box.y, width: box.width };
  }
  return null;
}
