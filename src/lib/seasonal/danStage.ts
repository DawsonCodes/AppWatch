/**
 * Puts Dan on the page (see dan.ts): finds out what he can walk on, moves that
 * when he does, and draws him on a small canvas that goes wherever he goes. That
 * canvas is part of the page, so he scrolls along with what he stands on.
 */

import { createDan } from './dan.ts';
import type { Floor, Wall, World, Yard } from './dan.ts';
import { OUTFITS } from './danLooks.ts';
import type { Visit } from './danLooks.ts';
import type { FireworksScene, Point } from './fireworks.ts';
import type { Feel, Give, Piece, Row } from './ground.ts';
import { atRest, createRow, FEELS } from './ground.ts';
import type { SnowScene } from './snow.ts';
import { COLUMN_PX } from './snowPile.ts';

/** What he can walk on. */
interface Place {
  selector: string;
  feel: Feel;
  charm: number;
  /** As wide as this around it. */
  inside?: string;
}

const PLACES: readonly Place[] = [
  { selector: '.view-tabs, .platform-tabs, .search', feel: FEELS.tiles, charm: 2.5 },
  { selector: '.categories .tabs__item', feel: FEELS.tiles, charm: 0.5 },
  { selector: '.filters .chip, .filters .dropdown__button', feel: FEELS.tiles, charm: 0.4 },
  { selector: '.card, .forecast, .section, .expected__item, .since', feel: FEELS.tiles, charm: 1 },
  { selector: '.release', feel: FEELS.tiles, charm: 1, inside: '.timeline__list' },
  { selector: '.version', feel: FEELS.tiles, charm: 1, inside: '.section' },
];
/** Words of which every letter gives way (see Letters.tsx). */
const WORDS = '.intro__title, .app-hero__name, .site-footer__brand';
/** What the fireworks go off behind. */
const PANELS = '.card, .section, .forecast, .timeline__list, .since, .site-header';

/** How big he is: smaller on a phone, and bigger in the footer, where he has room. */
const SIZE = 0.94;
const PHONE_SIZE = 0.8;
const FOOTER_SIZE = 1.4;
const PHONE = 600;
/** He keeps this far from the ends of a floor. */
const TOES = 11;
/** Pieces at about the same height with less than this between them are one floor. */
const GAP = 26;
const LEVEL = 3;
const MIN_FLOOR = 44;
/** Ground narrower than this, next to the words of the footer, isn't worth jumping down to. */
const MIN_GROUND = 150;
/** Only what is this close to the visible part of the page counts. */
const NEARBY = 500;
/** He is drawn on a canvas of this size, and stands here on it. */
const CANVAS = { width: 640, height: 400, x: 320, y: 285 };
/** And the launcher on one of its own, when he has left it somewhere. */
const LEFT = { width: 240, height: 230, x: 120, y: 112 };
/** After a pause (hidden tab, slow frame) he goes on, not jumps. */
const MAX_STEP_S = 0.05;
/** How often to look at the page again, and for how long all the time after it changed. */
const LOOK_MS = 250;
const CHANGING_MS = 500;
const POINTER_MS = 2500;
/** His feet sink into the snow this much of the way. */
const SINKS = 0.55;

/** A box with a flat top. */
export interface Box {
  key: unknown;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Group boxes into rows: next to each other, with their tops at the same height. */
export function inRows(boxes: readonly Box[]): Box[][] {
  const rows: Box[][] = [];
  for (const box of [...boxes].sort((a, b) => a.top - b.top || a.left - b.left)) {
    const row = rows.find((one) => {
      const last = one.at(-1)!;
      const gap = box.left - last.right;
      return Math.abs(last.top - box.top) <= LEVEL && gap < GAP && gap > -GAP;
    });
    if (row) row.push(box);
    else rows.push([box]);
  }
  return rows;
}

/** The sides of the boxes in a row that he can climb. */
export function wallsOf(row: readonly Box[]): Wall[] {
  return row.flatMap(({ left, right, bottom }, index) => {
    const before = row[index - 1];
    const next = row[index + 1];
    return [
      ...(!before || left - before.right > 6 ? [{ x: left, side: -1, bottom }] : []),
      ...(!next || next.left - right > 6 ? [{ x: right, side: 1, bottom }] : []),
    ];
  });
}

export interface DanScene {
  refreshTheme(): void;
  destroy(): void;
}

/**
 * Bring him to life. `stage` covers the whole page. In it are his canvas, one
 * for the launcher when he has `left` it somewhere, and `sky`, which covers the visible
 * part of the page for the rockets that he has just fired.
 */
export function createDanScene(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  left: HTMLCanvasElement,
  sky: HTMLCanvasElement,
  visit: Visit,
  findShow: () => FireworksScene | null,
  findSnow: () => SnowScene | null,
  onCrown: () => void,
): DanScene | null {
  const page = stage.parentElement;
  const [ctx, leftCtx, skyCtx] = [canvas, left, sky].map((one) => one.getContext('2d'));
  const ruler = document.createElement('canvas').getContext('2d');
  if (!ctx || !leftCtx || !skyCtx || !ruler || !page) return null;
  let frame = 0;
  let last = 0;
  let pixels = false;
  let floors: Floor[] = [];
  let rows: { row: Row; feel: Feel }[] = [];
  let lookedAt = -Infinity;
  let changedAt = -Infinity;
  let origin = { x: 0, y: 0 };
  let scrolling = 0;
  let pointer: (Point & { time: number }) | null = null;
  let skyUsed = false;
  /** How far everything that he has touched has given way. */
  const gives = new Map<Element, Give>();
  /** How far below the top of a letter's box its shape starts. */
  let shapes = new WeakMap<Element, number>();

  const dan = createDan((from, to, seconds) =>
    findShow()?.shoot(onScreen(from), onScreen(to), seconds),
  );
  const onScreen = ({ x, y }: Point): Point => ({ x: x + origin.x, y: y + origin.y });

  function giveOf(element: Element): Give {
    let give = gives.get(element);
    if (!give) {
      give = atRest();
      gives.set(element, give);
    }
    return give;
  }

  /** Where an element is on the page when nothing pushes it down. */
  function boxOf(element: Element): Box {
    const { left, right, top, bottom, width } = element.getBoundingClientRect();
    const give = gives.get(element);
    // Tipping over makes its box a little higher on both sides.
    const [down, tip] = give && width > 0 ? [give.offset, Math.abs(give.lean)] : [0, 0];
    return {
      key: element,
      left: left - origin.x,
      right: right - origin.x,
      top: top - origin.y - down + tip,
      bottom: bottom - origin.y - down - tip,
    };
  }

  function shapeOf(letter: Element): number {
    let above = shapes.get(letter);
    if (above === undefined) {
      const { fontWeight, fontSize, fontFamily } = getComputedStyle(letter);
      ruler!.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      const size = ruler!.measureText(letter.textContent);
      const line = size.fontBoundingBoxAscent + size.fontBoundingBoxDescent;
      const height = (letter as HTMLElement).offsetHeight;
      above = (height - line) / 2 + size.fontBoundingBoxAscent - size.actualBoundingBoxAscent;
      shapes.set(letter, above);
    }
    return above;
  }

  const piece = ({ key, left, right, top }: Box): Piece => ({
    ...{ key, left, right, top },
    give: giveOf(key as Element),
  });

  function floorOf(boxes: readonly Box[], feel: Feel, size: number, charm: number): Floor | null {
    const [first, end] = [boxes[0]!, boxes.at(-1)!];
    if (end.right - first.left < MIN_FLOOR) return null;
    const row = createRow(boxes.map(piece), feel, size);
    rows.push({ row, feel });
    return {
      left: first.left + TOES * size,
      right: end.right - TOES * size,
      y: Math.min(...boxes.map(({ top }) => top)),
      ...{ size, row, charm },
      walls: wallsOf(boxes),
    };
  }

  /** The letters of a title, or of the footer. */
  function wordsOf(element: Element, size: number): Floor | null {
    const boxes: Box[] = [];
    for (const letter of element.querySelectorAll('.letter')) {
      const box = boxOf(letter);
      const line = boxes[0];
      // A long name can go on below. He only walks on the first line.
      if (line && box.top - shapeOf(line.key as Element) > line.top + 8) continue;
      // He steps over the gaps at the height of the letter before.
      const gap = /[\s·]/.test(letter.textContent);
      box.top = gap && boxes.length > 0 ? boxes.at(-1)!.top : box.top + shapeOf(letter);
      boxes.push(box);
    }
    if (boxes.length === 0) return null;
    const floor = floorOf(boxes, FEELS.letters, size, 3);
    return floor && { ...floor, walls: [] };
  }

  /** Find out where everything is. */
  function look(): void {
    const size = window.innerWidth < PHONE ? PHONE_SIZE : SIZE;
    const view = { top: -origin.y - NEARBY, bottom: -origin.y + window.innerHeight + NEARBY };
    const isNear = ({ top, bottom, left, right }: Box) =>
      right > left && bottom > view.top && top < view.bottom;
    const before = rows;
    rows = [];
    const found: (Floor | null)[] = [];

    for (const { selector, feel, charm, inside } of PLACES) {
      const boxes: Box[] = [];
      for (const element of page!.querySelectorAll(selector)) {
        const box = boxOf(element);
        if (!isNear(box)) continue;
        const around = element.closest(inside ?? '.categories')?.getBoundingClientRect();
        if (around && inside) {
          Object.assign(box, { left: around.left - origin.x, right: around.right - origin.x });
        } else if (around) {
          // Scrolled out of the row of categories.
          const [left, right] = [around.left - origin.x, around.right - origin.x];
          if (box.left < left - 2 || box.right > right + 2) continue;
        }
        boxes.push(box);
      }
      for (const row of inRows(boxes)) found.push(floorOf(row, feel, size, charm));
    }

    const words: { floor: Floor; element: Element }[] = [];
    for (const element of page!.querySelectorAll(WORDS)) {
      if (!isNear(boxOf(element))) continue;
      const inFooter = element.matches('.site-footer__brand');
      const floor = wordsOf(element, inFooter ? (size * FOOTER_SIZE) / SIZE : size);
      if (floor) words.push({ floor, element });
      found.push(floor);
      if (inFooter) found.push(groundOf(element.closest('.site-footer')!, floor, size));
    }

    floors = found.filter((floor) => floor !== null);
    for (const { floor, element } of words) findCorner(floor, element);
    const snow = findSnow()?.yard;
    if (snow) snowOn(snow);

    // What isn't there any more gets back to how it was.
    const kept = new Set(rows.flatMap(({ row }) => row.pieces.map(({ key }) => key)));
    for (const { key } of before.flatMap(({ row }) => row.pieces)) {
      if (kept.has(key)) continue;
      gives.delete(key as Element);
      place(key as HTMLElement, atRest(), 1);
    }
  }

  /** The bottom of the page, next to the words of the footer. */
  function groundOf(footer: Element, words: Floor | null, size: number): Floor | null {
    const box = boxOf(footer);
    const inner = footer.querySelector('.site-footer__inner');
    if (!inner) return null;
    const { left, right } = boxOf(inner);
    const gap = parseFloat(getComputedStyle(inner).paddingRight) || 0;
    const links = [...footer.querySelectorAll('.site-footer__links > *')].map(boxOf);
    const from = Math.max(left + gap, words?.right ?? 0, ...links.map((link) => link.right)) + 40;
    if (right - gap - from < MIN_GROUND) return null;
    const flat = { key: footer, left: from, right: right - gap, top: box.bottom - 4 };
    const row = createRow([{ ...flat, give: atRest() }], FEELS.solid, 1);
    const big = (size * FOOTER_SIZE) / SIZE;
    return {
      left: from,
      right: right - gap,
      y: flat.top,
      size: big,
      row,
      walls: [],
      charm: 1,
      flat: true,
    };
  }

  /** Where he can lean on the end of a word, with his feet on what is below it. */
  function findCorner(words: Floor, element: Element): void {
    const letters = element.querySelectorAll('.letter');
    const end = letters[letters.length - 1];
    if (!end) return;
    const { right, bottom } = boxOf(end);
    const top = words.row.pieces.at(-1)!.top;
    for (const floor of floors) {
      const shoulder = floor.y - 43 * floor.size;
      const x = right + 15 * floor.size;
      if (floor === words || shoulder < top - 4 || shoulder > bottom - 2) continue;
      if (x < floor.left || x > floor.right) continue;
      floor.lean = { x, side: -1 };
      return;
    }
  }

  /** The snow that lies on one of the floors: he sinks into it, and leaves footprints. */
  function snowOn({ x, y, width, pile, balls }: NonNullable<SnowScene['yard']>): void {
    const [left, top] = [x - origin.x, y - origin.y];
    const floor = floors.find(
      (one) => Math.abs(one.y - top) < 12 && one.left < left + width && one.right > left,
    );
    if (!floor) return;
    const { row } = floor;
    const depthAt = (at: number) => pile.heights[Math.round((at - left) / COLUMN_PX)] ?? 0;
    const depth = pile.heights.reduce((sum, height) => sum + height, 0) / pile.heights.length;
    const yard: Yard = { x: left, y: top, width, depth: depth || 0, balls };
    floor.yard = yard;
    floor.row = {
      pieces: row.pieces,
      step: row.step,
      heightAt: (at) => row.heightAt(at) - depthAt(at) * SINKS,
      press(at, weight) {
        row.press(at, weight);
        if (depthAt(at) < 1) return;
        pile.tread(at - left, Math.min(0.5, 0.05 * weight));
        // Landing in it throws some up.
        if (weight > 3 && pile.bits.length < 30) {
          pile.scatter(at - left, -depthAt(at), (Math.random() - 0.5) * 160, 2);
        }
      },
    };
  }

  /** Push something on the page down, and tip it over. */
  function place(element: HTMLElement, { offset, lean }: Give, width: number): void {
    const still = Math.abs(offset) + Math.abs(lean) < 0.02;
    const { style } = element;
    const angle = (Math.atan2(lean, width / 2) * 180) / Math.PI;
    const [translate, rotate] = still
      ? ['', '']
      : [`0 ${offset.toFixed(2)}px`, `${angle.toFixed(3)}deg`];
    if (style.translate !== translate) style.translate = translate;
    if (style.rotate !== rotate) style.rotate = rotate;
  }

  function movePieces(seconds: number): void {
    for (const { row, feel } of rows) {
      if (feel === FEELS.solid) continue;
      row.step(seconds);
      const { pieces } = row;
      pieces.forEach(({ key, give, left, right }, index) => {
        if (feel !== FEELS.letters) return place(key as HTMLElement, give, right - left);
        // Letters tip over a little towards the ones that are lower.
        const before = pieces[index - 1]?.give.offset ?? give.offset;
        const after = pieces[index + 1]?.give.offset ?? give.offset;
        place(key as HTMLElement, { ...give, lean: (after - before) * 0.026 }, 2);
      });
    }
  }

  /** Anywhere on the visible page, but rather where it can be seen than behind the cards. */
  function findTarget(): Point {
    const highest = dan.y + origin.y - 120 * dan.size;
    const open = (x: number, y: number) =>
      Number(!document.elementFromPoint(x, y)?.closest(PANELS));
    let best = { x: 0, y: 0, room: -1 };
    for (let tries = 0; tries < 8; tries++) {
      const x = window.innerWidth * (0.04 + Math.random() * 0.92);
      const y = Math.min(highest, window.innerHeight * (0.06 + Math.random() * 0.7));
      const room =
        open(x, y) + open(x - 60, y) + open(x + 60, y) + open(x, y - 60) + open(x, y + 60);
      if (room > best.room) best = { x, y, room };
    }
    return { x: best.x - origin.x, y: best.y - origin.y };
  }

  /** Where the logo's hat goes, if it doesn't have one yet (see SantaHat in Icons.tsx). */
  function findCrown(): World['crown'] {
    const logo = visit === 'december' ? page!.querySelector('.site-header .logo') : null;
    if (!logo || logo.querySelector('.logo__hat')) return null;
    const { left, top, width } = logo.getBoundingClientRect();
    const unit = width / 32;
    return {
      x: left - origin.x + 8.5 * unit,
      y: top - origin.y + 3.5 * unit,
      size: unit * 0.91,
      angle: -Math.PI / 9,
      put: onCrown,
    };
  }

  function refreshTheme(): void {
    pixels = document.documentElement.getAttribute('data-theme') === 'ms-paint';
    shapes = new WeakMap();
    lookedAt = -Infinity;
  }

  /** Make every pixel either solid or empty, without soft edges. */
  function harden(target: CanvasRenderingContext2D): void {
    const { width, height } = target.canvas;
    const image = target.getImageData(0, 0, width, height);
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i]! > 95 ? 255 : 0;
    target.putImageData(image, 0, 0);
  }

  /** Draw something of this size at this spot on the page, or hide its canvas. */
  function paint(
    target: CanvasRenderingContext2D,
    box: typeof CANVAS,
    at: (Point & { size: number }) | null,
    drawIt: () => void,
  ): void {
    const surface = target.canvas;
    if (surface.hidden && !at) return;
    // MS Paint draws him small and blows him up, which makes hard pixels.
    const screen = Math.min(window.devicePixelRatio || 1, 2);
    const ratio = pixels ? ((at?.size ?? 1) > 1.1 ? 0.5 : 1) : screen;
    const [width, height] = [box.width * ratio, box.height * ratio];
    if (surface.width !== width || surface.height !== height) {
      surface.width = width;
      surface.height = height;
    }
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.clearRect(0, 0, width, height);
    surface.hidden = !at;
    if (!at) return;
    const [left, top] = [Math.round(at.x - box.x), Math.round(at.y - box.y)];
    surface.style.transform = `translate(${left}px, ${top}px)`;
    target.setTransform(ratio, 0, 0, ratio, -left * ratio, -top * ratio);
    drawIt();
    if (pixels) harden(target);
  }

  function draw(): void {
    paint(leftCtx!, LEFT, dan.left, () => dan.drawLeft(leftCtx!, OUTFITS[visit]));
    paint(ctx!, CANVAS, dan.doing === 'away' ? null : dan, () => dan.draw(ctx!, OUTFITS[visit]));
  }

  /** His rockets start in front of the page, where he is. */
  function drawSky(show: FireworksScene | null): void {
    const needed = show?.hasNear ?? false;
    if (!needed && !skyUsed) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const [width, height] = [
      Math.round(sky.clientWidth * ratio),
      Math.round(sky.clientHeight * ratio),
    ];
    if (sky.width !== width || sky.height !== height) {
      sky.width = width;
      sky.height = height;
    }
    skyCtx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    skyCtx!.clearRect(0, 0, sky.clientWidth, sky.clientHeight);
    if (needed) show!.drawNear(skyCtx!);
    skyUsed = needed;
  }

  function tick(time: number): void {
    const passed = Math.max(0, (time - last) / 1000);
    const seconds = Math.min(MAX_STEP_S, passed);
    last = time;
    const { left, top } = stage.getBoundingClientRect();
    if (passed > 0) scrolling = Math.abs(top - origin.y) < 1 ? 0 : (top - origin.y) / passed;
    origin = { x: left, y: top };
    const interval = time - changedAt < CHANGING_MS ? 0 : LOOK_MS;
    if (time - lookedAt >= interval || scrolling !== 0) {
      look();
      lookedAt = time;
    }
    const show = findShow();
    dan.step(seconds, {
      floors,
      view: { top: -top, bottom: -top + window.innerHeight },
      findTarget: show && !show.spelling ? findTarget : null,
      quiet: visit === 'december',
      crown: findCrown(),
      scrolling,
      pointer:
        pointer && time - pointer.time < POINTER_MS
          ? { x: pointer.x - left, y: pointer.y - top }
          : null,
    });
    movePieces(seconds);
    draw();
    drawSky(show);
    frame = requestAnimationFrame(tick);
  }

  const listening = new AbortController();
  const quietly = { passive: true, signal: listening.signal };
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    pointer = { x: event.clientX, y: event.clientY, time: performance.now() };
  };
  window.addEventListener('pointermove', onMove, quietly);
  const changed = () => {
    changedAt = performance.now();
  };
  window.addEventListener('resize', changed, quietly);
  const sizes = new ResizeObserver(changed);
  sizes.observe(page);
  const contents = new MutationObserver(changed);
  contents.observe(page.querySelector('main') ?? page, { childList: true, subtree: true });
  void document.fonts.ready.then(refreshTheme);
  refreshTheme();
  last = performance.now();
  // A hidden tab gets no frames.
  frame = requestAnimationFrame(tick);

  return {
    refreshTheme,
    destroy() {
      cancelAnimationFrame(frame);
      listening.abort();
      sizes.disconnect();
      contents.disconnect();
      findSnow()?.yard?.balls.all.forEach((ball) => findSnow()?.yard?.balls.leave(ball));
      for (const element of gives.keys()) place(element as HTMLElement, atRest(), 1);
    },
  };
}
