/** What there is to see in the window, and where: it decides what may go in front of that. */

/** Pressing one of these is never about what is behind the page. */
export const CONTROLS =
  'a, button, input, select, textarea, label, summary, [role=radio], [role=tab], [role=menuitemradio], [tabindex="0"]';
const THINGS = `${CONTROLS}, img, svg`;
const CLEAR = /^(|transparent|rgba\(.*, 0\))$/;
/** Text has a bit of room around it, in px. */
const AROUND = { aside: 6, up: 2 };

export interface Area {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const isClear = (one: Element) => CLEAR.test(getComputedStyle(one).backgroundColor);

/** Whether what is behind the page can be seen there, and pressing it doesn't do anything else. */
export function isOpen(x: number, y: number, inFront = false): boolean {
  let one = document.elementFromPoint(x, y);
  if (one?.closest(CONTROLS)) return false;
  for (; one && !inFront && !one.matches('.layout, body'); one = one.parentElement) {
    if (!isClear(one)) return false;
  }
  return true;
}

/** Where the text, pictures, controls and boxes on the page are. All of it at once is quick. */
export function thingsOn(page: Element, except: Element): Area[] {
  const things: Area[] = [];
  const words = document.createRange();
  const isAway = ({ left, right, top, bottom }: Area) =>
    right < 0 || bottom < 0 || left > window.innerWidth || top > window.innerHeight;
  const visit = (one: Element) => {
    if (one === except) return;
    const box = one.getBoundingClientRect();
    // Without a box of its own it can still have something in it. Text in one of 1 px isn't there to see.
    const hasBox = box.width > 0 || box.height > 0;
    if (hasBox && (isAway(box) || (box.width <= 1 && box.height <= 1))) return;
    const { visibility, opacity } = getComputedStyle(one);
    if (visibility === 'hidden' || opacity === '0') return;
    if (hasBox && (one.matches(THINGS) || !isClear(one))) {
      things.push(box);
      return;
    }
    for (const node of one.childNodes) {
      if (node instanceof Element) visit(node);
      else if (node instanceof Text && node.data.trim()) {
        words.selectNodeContents(node);
        for (const { left, right, top, bottom } of words.getClientRects()) {
          things.push({
            ...{ left: left - AROUND.aside, right: right + AROUND.aside },
            ...{ top: top - AROUND.up, bottom: bottom + AROUND.up },
          });
        }
      }
    }
  };
  for (const one of page.children) visit(one);
  return things.filter((thing) => !isAway(thing));
}
