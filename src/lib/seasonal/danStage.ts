/**
 * Puts Dan on the page (see dan.ts): finds out what he can walk on, moves that
 * when he does, and draws him on a small canvas that goes wherever he goes. That
 * canvas is part of the page, so he scrolls along with what he stands on.
 */

import { isGliding } from '../glide.ts';
import { PAINT_COLORS } from '../paintColors.ts';
import type { PaintColor } from '../paintColors.ts';
import type { Tip } from '../tips.ts';
import { birthdayTip, createMemory, foolsTip, turkeyTip, URGENT } from '../tips.ts';
import { createDan, POINTS_FROM, REACH, TALL, wallAt } from './dan.ts';
import type {
  Errand,
  Floor,
  Gourd,
  Meadow,
  Nest,
  Stretch,
  Studio,
  Table,
  Wall,
  World,
  Yard,
} from './dan.ts';
import type { BatScene } from './bats.ts';
import { DAYS } from './danDays.ts';
import { dressedFor, OUTFITS } from './danLooks.ts';
import type { Outfit, Visit } from './danLooks.ts';
import { createPaper } from './danPaint.ts';
import { picturesFor } from './danPictures.ts';
import { wipe } from './drawing.ts';
import type { Landing, Perch } from './eggFlight.ts';
import type { FireworksScene, Point } from './fireworks.ts';
import type { Feel, Give, Piece, Row } from './ground.ts';
import { atRest, createRow, FEELS, nearestPiece } from './ground.ts';
import type { LeafScene } from './leaves.ts';
import { ON_LOGO } from './logoHats.ts';
import { createLooseLetters } from './looseLetters.ts';
import { isOpen, thingsOn } from './onScreen.ts';
import type { Area } from './onScreen.ts';
import { ageOf } from './season.ts';
import type { SnowScene } from './snow.ts';
import { createSplat } from './splat.ts';
import type { Splat } from './splat.ts';
import type { Turkey } from './turkey.ts';

/** How far below the top of a letter's box its shape starts, and has its middle. */
interface Shape {
  above: number;
  middle: number;
}

/** What he can walk on. */
interface Place {
  selector: string;
  feel: Feel;
  charm: number;
  /** As wide as this around it. */
  inside?: string;
  /** Here he has room on less than usual, in px. */
  least?: number;
}

const PLACES: readonly Place[] = [
  { selector: '.view-tabs, .platform-tabs, .search', feel: FEELS.tiles, charm: 2.5 },
  { selector: '.categories .tabs__item', feel: FEELS.tiles, charm: 0.5 },
  { selector: '.filters .chip, .filters .dropdown__button', feel: FEELS.tiles, charm: 0.4 },
  { selector: '.card, .forecast, .section, .expected__item, .since', feel: FEELS.tiles, charm: 1 },
  { selector: '.release', feel: FEELS.tiles, charm: 1, inside: '.timeline__list' },
  { selector: '.version', feel: FEELS.tiles, charm: 1, inside: '.section' },
  { selector: '.rank__bar', feel: FEELS.tiles, charm: 0.4 },
  { selector: '.wall__app', feel: FEELS.tiles, charm: 0.4 },
  { selector: '.record :is(.app-icon, .record__icon)', feel: FEELS.tiles, charm: 0.3, least: 30 },
];
/** Whose columns he climbs, and jumps along. */
const CHARTS = '.year-page .chart__plot';
/** Those that glide to other places (see glide.ts). */
const LOOSE = '.grid > *, .rank__bar, .wall__app';
/** Words of which every letter gives way (see Letters.tsx). */
const WORDS = '.intro__title, .app-hero__name, .site-footer__brand';
/** What the fireworks go off behind. */
const PANELS = '.card, .section, .forecast, .timeline__list, .since, .site-header';

/** How big he is: smaller on a phone, and bigger in the footer, where he has room. */
const SIZE = 0.94;
const PHONE_SIZE = 0.8;
const FOOTER_SIZE = 1.4;
/** How far above his feet his face is. */
const HEAD_UP = 62;
/** Hats that are higher than the others, by so much. */
const HIGHER: { [hat in Outfit['hat']]?: number } = { ears: 14, witch: 20, turkey: 11, beanie: 6 };
const PHONE = 600;
/** He keeps this far from the ends of a floor, but never further than this much of it. */
const TOES = 11;
const TOES_PART = 0.3;
/** Pieces at about the same height with less than this between them are one floor. */
const GAP = 26;
const LEVEL = 3;
const MIN_FLOOR = 44;
/** The column of a chart has room for both of his feet, and for his hands if it is this much higher than the next one. */
const MIN_COLUMN = 18;
const EDGE_FREE = 22;
/** The side of anything thinner than this isn't a wall. */
const MIN_WALL = 20;
/** Ground narrower than this, next to the words of the footer, isn't worth jumping down to. */
const MIN_GROUND = 150;
/** Between the ground and the colors of MS Paint, and between his pictures and anything else. */
const BESIDE_COLORS = 24;
const AROUND_PICTURES = 9;
/** Nobody waits for longer than this until he paints with the color that they have picked. */
const PICK_MS = 25_000;
/** Only what is this close to the visible part of the page counts. */
const NEARBY = 500;
/** A canvas of this size, and where he stands on it. */
interface Sheet extends Point {
  width: number;
  height: number;
}

/** He is drawn on one that is no bigger than it has to be: all of it is painted for every frame. */
const sheetFor = (size: number, { side, up, down } = REACH): Sheet => ({
  width: 2 * Math.ceil(side * size),
  // Even, for the big pixels of MS Paint.
  height: 2 * Math.ceil(((up + down) * size) / 2),
  x: Math.ceil(side * size),
  y: Math.ceil(up * size),
});
/** That is when his hat or anything else flies around, and for the launcher with its smoke. */
const WIDE_SHEET: Sheet = { width: 640, height: 400, x: 320, y: 285 };
/** And the launcher on one of its own, when he has left it somewhere. */
const LEFT: Sheet = { width: 240, height: 230, x: 120, y: 112 };
/** The same for his cake, with the light and the smoke of its candles. */
const AROUND_CAKE = { side: 56, up: 104, down: 8 };
/** What is less far above the floor isn't in its way. */
const FLUSH = 5;
/** What he says about it is about this big. */
const CAKE_BUBBLE = { width: 150, height: 36 };
/** What nothing hits because it is behind the header. */
const HEADER = 60;
/** On April Fools' Day he has something to say as soon as he has been there for this long. */
const SETTLED_MS = 3500;
/** He comes in with it after the number. That begins this soon once the sky is there, or never. */
const NUMBER_MS = 400;
const SKY_MS = 8000;
/** Where what he rides on waits on a title: on the letter that is the closest to here. */
const SHELF_AT = 0.42;
/** Fast screens don't need all of their frames for him, and nobody watches him sleep that closely. */
const FRAME_MS = 9.5;
const DOZING_FRAME_MS = 45;
/** After a pause (hidden tab, slow frame) he goes on, not jumps. */
const MAX_STEP_S = 0.05;
/** How often to look at the page again, and for how long all the time after it changed. */
const LOOK_MS = 250;
const CHANGING_MS = 500;
const POINTER_MS = 2500;
/** When he first has something to tell: he takes his launcher and waves before he goes. */
const FIRST_TIP_S = 3;
/** How long he keeps quiet after that, and how much longer every time. */
const BETWEEN_TIPS_S = [30, 42] as const;
const QUIETER_S = 14;
/** The same for an app that someone watches. */
const SOON_S = 10;
/** He doesn't talk to himself: nobody has touched the page for this long. */
const ALONE_MS = 60_000;
/** He says it for this long, and longer when there is more to read. */
const SAYS_S = 3.4;
const SAYS_PER_LETTER_S = 0.045;
/** He was interrupted, but it could be read. */
const SAID_S = 2.6;
/** When he hasn't managed to get there by now, he forgets about it for a while. */
const GIVES_UP_S = 28;
/** He doesn't hold his arm up for longer than this, even with the mouse on his bubble. */
const HOLDS_ON_S = 30;
/** Only what is this close to something he can stand on can be pointed at. */
const POINTS_TO = 240;
/** Between his bubble, him, and the edges of the page. */
const BUBBLE_GAP = 12;
/** It can come this much closer to his hat, when the header would hide a bit of it otherwise. */
const CLOSER = 7;
const EDGE = 16;
/** It is hardly ever wider or higher than this (see .dan-says). */
const BUBBLE = { width: 258, height: 60 };
/** From his middle to something next to him that he doesn't cover. */
const BESIDE = 32;
/** How high the letters in the name of an app are, at most. */
const NAME = 30;
/** Next to the text in it, and for the arrow that says it can be pressed. */
const PADDING = 15;
const ARROW = 17;

/** His feet sink into the snow this much of the way. */
const SINKS = 0.55;
/** How high a snowman is, with his hat and the snow that he stands on. */
const SNOWMAN = 68;
/** How high a pile of leaves gets, and what lies on top of it. */
const PILE = 46;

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
  // From the left to the right, as the one that he stands on can be a little lower.
  for (const box of [...boxes].sort((a, b) => a.left - b.left || a.top - b.top)) {
    const row = rows.find((one) => {
      const last = one.at(-1)!;
      const gap = box.left - last.right;
      return Math.abs(last.top - box.top) <= LEVEL && gap < GAP && gap > -GAP;
    });
    if (row) row.push(box);
    else rows.push([box]);
  }
  return rows.sort(([a], [b]) => a!.top - b!.top || a!.left - b!.left);
}

/** The sides of the boxes in a row that he can climb. */
export function wallsOf(row: readonly Box[]): Wall[] {
  return row.flatMap(({ left, right, top, bottom }, index) => {
    if (bottom - top < MIN_WALL) return [];
    const before = row[index - 1];
    const next = row[index + 1];
    return [
      ...(!before || left - before.right > 6 ? [{ x: left, side: -1, bottom }] : []),
      ...(!next || next.left - right > 6 ? [{ x: right, side: 1, bottom }] : []),
    ];
  });
}

/** The same for one of the columns of a chart, from the left to the right. The next one can be in the way. */
export function sidesOf(columns: readonly Box[], index: number): Wall[] {
  const column = columns[index]!;
  return wallsOf([column]).filter(({ side }) => {
    const next = columns[index + side];
    return !next || next.top - column.top >= EDGE_FREE;
  });
}

/** What is left of a stretch without these. */
export function without(stretch: Stretch, taken: readonly Stretch[]): Stretch[] {
  return taken.reduce(
    (rest, { left, right }) =>
      rest
        .flatMap((one) => [
          { left: one.left, right: Math.min(one.right, left) },
          { left: Math.max(one.left, right), right: one.right },
        ])
        .filter((one) => one.right > one.left),
    [stretch],
  );
}

export interface DanScene {
  refreshTheme(): void;
  /** Say this as soon as he can, or never mind. */
  tell(tip: Tip | null): void;
  /**
   * An egg that someone has found comes from there, in px from the upper left corner of the
   * page. Gives where it lands in his basket, or null if he can't catch it now.
   */
  catchEgg(from: Point): Landing | null;
  /** Something is about to hatch there, or has. Gives where it can sit on his head, if he is around. */
  watch(at: Point | null): Perch | null;
  /** Where his head is on the screen, if he is there. */
  where(): Point | null;
  destroy(): void;
}

interface Props {
  /** Covers the whole page. In it is everything else. */
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  /** For the launcher when he has left it somewhere. */
  left: HTMLCanvasElement;
  /** And for his cake. */
  cake: HTMLCanvasElement;
  /** Covers the visible part of the page, for the rockets that he has just fired. */
  sky: HTMLCanvasElement;
  /** For the turkey of Thanksgiving, behind him. */
  bird: HTMLCanvasElement;
  /** What he says. */
  bubble: HTMLAnchorElement;
}

interface Surroundings {
  visit: Visit;
  findShow: () => FireworksScene | null;
  findSnow: () => SnowScene | null;
  findLeaves: () => LeafScene | null;
  findBats: () => BatScene | null;
  /** Whether it is dark where the visitor is. */
  findNight: () => boolean;
  findTips: () => readonly Tip[];
  /** What there is to do for him in the egg hunt, while there is one. */
  findGarden: () => Omit<Meadow, 'nests'> | null;
  /** The pumpkins of Halloween, for him to light them. */
  findPumpkins: () => { light(id: string): void } | null;
  /** He has put the hat on the logo. */
  onCrown: () => void;
}

/** Something he is about to tell, or telling. */
interface Telling {
  tip: Tip;
  errand: Errand;
  /** For how long he has meant to, and has been saying it. */
  age: number;
  said: number;
}

type Side = 'top' | 'left' | 'right';
interface Size {
  width: number;
  height: number;
}

/** Bring him to life. */
export function createDanScene(
  { stage, canvas, left, cake, bird, sky, bubble }: Props,
  {
    visit,
    findShow,
    findSnow,
    findLeaves,
    findBats,
    findNight,
    findTips,
    findGarden,
    findPumpkins,
    onCrown,
  }: Surroundings,
): DanScene | null {
  const day = DAYS[visit];
  const page = stage.parentElement;
  const [ctx, leftCtx, cakeCtx, birdCtx, skyCtx] = [canvas, left, cake, bird, sky].map((one) =>
    one.getContext('2d'),
  );
  const ruler = document.createElement('canvas').getContext('2d');
  if (!ctx || !leftCtx || !cakeCtx || !birdCtx || !skyCtx || !ruler || !page) return null;
  let frame = 0;
  let last = 0;
  let pixels = false;
  let floors: Floor[] = [];
  /** `tall` is how high the columns of a chart are, which don't go down but get shorter. */
  let rows: { row: Row; feel: Feel; tall?: number }[] = [];
  let lookedAt = -Infinity;
  let changedAt = -Infinity;
  /** Where the zero of everything about him is on the screen, and where that is on the stage. */
  let origin = { x: 0, y: 0 };
  let shift = { x: 0, y: 0 };
  /** How big the window was the last time, and until when the page may still move because of that. */
  let fits = '';
  let settlesAt = -Infinity;
  let scrolling = 0;
  let pointer: (Point & { time: number }) | null = null;
  const memory = createMemory();
  let telling: Telling | null = null;
  /** How much he has said, how long until he has something to say again, and when he last looked for it. */
  let told = 0;
  let quietFor = FIRST_TIP_S;
  let sinceTip = 0;
  let soughtAt = -Infinity;
  /** When someone last did something. */
  let touchedAt = performance.now();
  /** What is in his bubble, and how big that is. */
  let shown: (Size & { errand: Errand; side: Side; closer: number }) | null = null;
  /** How far everything that he has touched has given way. */
  const gives = new Map<Element, Give>();
  let shapes = new WeakMap<Element, Shape>();
  /** Where he paints in MS Paint, what is on the wall there, and the color that someone has picked. */
  let studio: Studio | null = null;
  let wall: HTMLCanvasElement | null = null;
  let pick: { color: PaintColor; time: number } | null = null;
  const paper = createPaper();
  /** It is a download of its own: on any other day nobody needs it. */
  let turkey: Turkey | null = null;
  /** Which part of the sky has feathers or corn on it, in px of its canvas. */
  let littered: Area | null = null;
  /** On AppWatch's birthday: where a cake has room, as long as nothing has changed. */
  const age = day.cake ? ageOf(new Date()) : 0;
  let tables: { floors: readonly Floor[]; all: Table[] } | null = null;
  /** The grass of the egg hunt that he can walk through, and the pumpkins of Halloween. */
  let nests: (Nest & { element: HTMLElement })[] = [];
  let gourds: Gourd[] = [];
  /** Since when he waits for the sky, and since when that is there. */
  const began = performance.now();
  let skyAt: number | null = null;

  /** What he says is above his hat, and that one may have the ears of a bunny, or be a witch's. */
  const hatted = TALL + (HIGHER[OUTFITS[visit].hat] ?? 0);
  const dan = createDan(
    (from, to, seconds, size) => findShow()?.shoot(onScreen(from), onScreen(to), seconds, size),
    Math.random,
    { ...day, candles: age },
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
    const home = loose?.homeOf(element);
    const { left, right, top, bottom, width } = home
      ? { ...home, width: 0 }
      : element.getBoundingClientRect();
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
    return shapeIn(letter).above;
  }

  function shapeIn(letter: Element): Shape {
    let shape = shapes.get(letter);
    if (shape === undefined) {
      const { fontWeight, fontSize, fontFamily } = getComputedStyle(letter);
      ruler!.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      const size = ruler!.measureText(letter.textContent);
      const line = size.fontBoundingBoxAscent + size.fontBoundingBoxDescent;
      const height = (letter as HTMLElement).offsetHeight;
      const base = (height - line) / 2 + size.fontBoundingBoxAscent;
      shape = {
        above: base - size.actualBoundingBoxAscent,
        middle: base + (size.actualBoundingBoxDescent - size.actualBoundingBoxAscent) / 2,
      };
      shapes.set(letter, shape);
    }
    return shape;
  }

  /** Letters that turn over when he lands on their title, on April Fools' Day. */
  const loose = day.pranks
    ? createLooseLetters(
        (letter) => shapeIn(letter).middle,
        (letter) => {
          const { left, right, top, bottom } = boxOf(letter);
          return {
            ...{ left: left + origin.x, right: right + origin.x },
            ...{ top: top + origin.y, bottom: bottom + origin.y },
          };
        },
      )
    : null;
  /** The pie that he has thrown at us. */
  let splat: Splat | null = null;

  /** It hits the glass next to him, where nothing of it is off the screen, and in front of all. */
  function throwPie(at: Point, size: number): void {
    const from = onScreen(at);
    const [wide, high] = [window.innerWidth, window.innerHeight];
    const radius = Math.min(125, wide * 0.24, high * 0.2);
    const reach = 1.15 * radius;
    const me = onScreen(dan);
    const side = me.x < wide / 2 ? 1 : -1;
    const far = Math.max(1.45, Math.random() * 2.2) * radius + 22 * size;
    const to = {
      x: Math.min(wide - reach, Math.max(reach, me.x + side * far)),
      y: Math.min(high - reach, Math.max(reach + HEADER, me.y - radius * (0.2 + Math.random()))),
    };
    sky.style.zIndex = '1';
    splat = createSplat(from, { to, size, radius });
  }

  const piece = ({ key, left, right, top }: Box): Piece => ({
    ...{ key, left, right, top },
    give: giveOf(key as Element),
  });

  function floorOf(
    boxes: readonly Box[],
    feel: Feel,
    size: number,
    charm: number,
    { least = MIN_FLOOR, tall }: { least?: number | undefined; tall?: number } = {},
  ): Floor | null {
    const [first, end] = [boxes[0]!, boxes.at(-1)!];
    const width = end.right - first.left;
    if (width < least) return null;
    const toes = Math.min(TOES * size, width * TOES_PART);
    const row = createRow(boxes.map(piece), feel, size);
    rows.push({ row, feel, ...(tall && { tall }) });
    return {
      left: first.left + toes,
      right: end.right - toes,
      y: Math.min(...boxes.map(({ top }) => top)),
      ...{ size, row, charm },
      walls: wallsOf(boxes),
    };
  }

  /** The columns of a chart, and what they stand on. */
  function chartOf(chart: Element, size: number): Floor[] {
    const axis = chart.querySelector('.chart__axis');
    const base = axis && floorOf([boxOf(axis)], FEELS.solid, size, 0.8);
    if (!base) return [];
    // What gets shorter doesn't go down at its lower end.
    const boxes = [...chart.querySelectorAll('.chart__bar')].map(boxOf);
    const columns = boxes.map((box) => ({ ...box, bottom: base.y }));
    const floors = columns.map((column, index): Floor | null => {
      const tall = column.bottom - column.top;
      const lowest = Math.min(FEELS.columns.lowest, (tall * 0.4) / size);
      const own = { ...FEELS.columns, lowest };
      const floor = floorOf([column], own, size, 0.6, { least: MIN_COLUMN, tall });
      return floor && { ...floor, chart, loose: true, walls: sidesOf(columns, index) };
    });
    return [{ ...base, chart, flat: true }, ...floors.filter((floor) => floor !== null)];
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

  /** Where what he rides on waits for him on a title. */
  function shelfOn({ row }: Floor): number {
    const letters = row.pieces.filter(({ key }) => /\S/.test((key as Element).textContent));
    const [first, last] = [row.pieces[0]!, row.pieces.at(-1)!];
    const spot = first.left + (last.right - first.left) * SHELF_AT;
    const middles = letters.map(({ left, right }) => (left + right) / 2);
    return middles.sort((a, b) => Math.abs(a - spot) - Math.abs(b - spot))[0] ?? spot;
  }

  /** The window has another size, or someone has zoomed. Everything on the page may be elsewhere. */
  function isResized(time: number): boolean {
    const { innerWidth, innerHeight, devicePixelRatio } = window;
    const size = [innerWidth, innerHeight, devicePixelRatio].join(' ');
    if (size !== fits) settlesAt = fits ? time + CHANGING_MS : -Infinity;
    fits = size;
    return time < settlesAt;
  }

  /** The same place on something that has moved, and may be wider or narrower now. */
  function carried(x: number, from: Stretch, to: Stretch): number {
    if (x <= from.left) return to.left + x - from.left;
    if (x >= from.right) return to.right + x - from.right;
    return to.left + ((x - from.left) / (from.right - from.left)) * (to.right - to.left);
  }

  /** What he stands on has moved with the page, so he and all that he is doing move with it. */
  function keepUp(): void {
    if (dan.doing === 'away') return look();
    const holds = dan.holdsOn;
    const [x, y] = [holds?.x ?? dan.x, dan.y];
    const pieces = () => floors.flatMap(({ row }) => row.pieces);
    const awayFrom = ({ left, right, top }: Piece) =>
      Math.hypot(Math.max(left - x, 0, x - right), top - y);
    // While he falls, that is whatever is closest.
    const before = holds
      ? pieces().find(({ key }) => key === holds.key)
      : pieces().sort((a, b) => awayFrom(a) - awayFrom(b))[0];
    look();
    if (!before) return;
    const after = pieces().find(({ key }) => key === before.key);
    // It is out of view, or not there any more.
    if (!after) return dan.leave();
    const [dx, dy] = [carried(x, before, after) - x, after.top - before.top].map(Math.round);
    if (!dx && !dy) return;
    shift = { x: shift.x + dx!, y: shift.y + dy! };
    origin = { x: origin.x + dx!, y: origin.y + dy! };
    scrolling = 0;
    look();
  }

  /** Find out where everything is. */
  function look(): void {
    const size = window.innerWidth < PHONE ? PHONE_SIZE : SIZE;
    const view = { top: -origin.y - NEARBY, bottom: -origin.y + window.innerHeight + NEARBY };
    const isNear = ({ top, bottom, left, right }: Box) =>
      right > left && bottom > view.top && top < view.bottom;
    const before = rows;
    rows = [];
    studio = null;
    const found: (Floor | null)[] = [];

    for (const { selector, feel, charm, inside, least } of PLACES) {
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
      for (const row of inRows(boxes)) {
        const floor = floorOf(row, feel, size, charm, { least });
        if (floor && (row[0]!.key as Element).matches(LOOSE)) floor.loose = true;
        found.push(floor);
      }
    }

    for (const chart of page!.querySelectorAll(CHARTS)) {
      if (isNear(boxOf(chart))) found.push(...chartOf(chart, size));
    }

    const words: { floor: Floor; element: Element }[] = [];
    for (const element of page!.querySelectorAll(WORDS)) {
      if (!isNear(boxOf(element))) continue;
      const inFooter = element.matches('.site-footer__brand');
      const floor = wordsOf(element, inFooter ? (size * FOOTER_SIZE) / SIZE : size);
      if (floor && inFooter) floor.big = true;
      else if (floor && day.rides) floor.shelf = shelfOn(floor);
      if (floor) words.push({ floor, element });
      found.push(floor);
      if (!inFooter) continue;
      const footer = element.closest('.site-footer')!;
      const colors = pixels ? colorsOf(footer, size) : null;
      const grounds = groundsOf(footer, floor, colors, size);
      found.push(colors, ...grounds);
      if (colors) studio = studioOf(footer, colors, floor ? [floor, ...grounds] : grounds);
    }

    floors = found.filter((floor) => floor !== null);
    for (const { floor, element } of words) findCorner(floor, element);
    const snow = day.snow && findSnow()?.yard;
    if (snow) snowOn(snow);
    const leaves = day.leaves && findLeaves()?.yard;
    if (leaves) leavesOn(leaves);
    nests = day.eggs && findGarden() ? findNests() : [];
    gourds = day.spooks && findPumpkins() ? findGourds() : [];
    // Scrolled away.
    if (telling && !aimAt(telling)) drop();

    // What isn't there any more gets back to how it was.
    const kept = new Set(rows.flatMap(({ row }) => row.pieces.map(({ key }) => key)));
    for (const { key } of before.flatMap(({ row }) => row.pieces)) {
      if (kept.has(key)) continue;
      gives.delete(key as Element);
      place(key as HTMLElement, atRest(), 1);
    }
  }

  /** The part of the footer between the edges of the page, and what is written there. */
  function insideOf(footer: Element): (Stretch & { written: Box[] }) | null {
    const inner = footer.querySelector('.site-footer__inner');
    if (!inner) return null;
    const { left, right } = boxOf(inner);
    const gap = parseFloat(getComputedStyle(inner).paddingRight) || 0;
    const written = [...footer.querySelectorAll('.letter, .site-footer__links > *')].map(boxOf);
    return { left: left + gap, right: right - gap, written };
  }

  /** The bottom of the page, next to the words of the footer, and to the colors if there are any. */
  function groundsOf(
    footer: Element,
    words: Floor | null,
    colors: Floor | null,
    size: number,
  ): Floor[] {
    const inside = insideOf(footer);
    const tray = footer.querySelector('.paint-palette');
    if (!inside) return [];
    const { bottom } = boxOf(footer);
    const ends = inside.written.map((box) => box.right);
    const all = {
      left: Math.max(inside.left, words?.right ?? 0, ...ends) + 40,
      right: inside.right,
    };
    const taken = (colors?.row.pieces ?? []).map((one) => ({
      left: one.left - BESIDE_COLORS,
      right: one.right + BESIDE_COLORS,
    }));
    const big = (size * FOOTER_SIZE) / SIZE;
    return without(all, taken)
      .filter(({ left, right }) => right - left >= MIN_GROUND)
      .map(({ left, right }) => {
        // The one on the right is still there in the other themes, which have no colors.
        const key = right === all.right ? footer : tray;
        const y = bottom - 4;
        const row = createRow([{ key, left, right, top: y, give: atRest() }], FEELS.solid, 1);
        return { left, right, y, size: big, big: true, row, walls: [], charm: 1, flat: true };
      });
  }

  /** The colors of MS Paint, which he can walk on. */
  function colorsOf(footer: Element, size: number): Floor | null {
    const boxes = [...footer.querySelectorAll('.paint-palette__chip')].map(boxOf);
    if (boxes.length !== PAINT_COLORS.length) return null;
    const floor = floorOf(boxes, FEELS.keys, (size * FOOTER_SIZE) / SIZE, 2);
    return floor && { ...floor, big: true, flat: true, walls: [] };
  }

  /** What he needs to paint: these colors, and some free wall that he can get at from a floor. */
  function studioOf(footer: Element, colors: Floor, others: readonly Floor[]): Studio | null {
    const canvas = footer.querySelector<HTMLCanvasElement>('.paint-wall');
    const inside = insideOf(footer);
    if (!canvas || !inside) return null;
    if (canvas !== wall) paper.clear();
    wall = canvas;
    const box = boxOf(canvas);
    paper.fit(Math.round(box.right - box.left), Math.round(box.bottom - box.top));
    const main = page!.querySelector('main');
    // Under the last cards there is some free wall, too.
    const spare = main ? parseFloat(getComputedStyle(main).paddingBottom) || 0 : 0;
    const above = main ? boxOf(main).bottom - spare + AROUND_PICTURES : -Infinity;
    const pieces = colors.row.pieces;
    const covered = [...inside.written, ...pieces.map((one) => ({ ...one, bottom: Infinity }))];
    const walls = [colors, ...others].flatMap((floor) => {
      const { bottom, ...wall } = wallAt(floor);
      const top = Math.max(above, box.top, wall.top);
      const taken = covered
        .filter(({ key }) => !floor.row.pieces.some((one) => one.key === key))
        .filter((one) => one.top < bottom + AROUND_PICTURES && one.bottom > top - AROUND_PICTURES)
        .map(({ left, right }) => ({
          left: left - AROUND_PICTURES,
          right: right + AROUND_PICTURES,
        }));
      return without(inside, taken).map((free) => ({ ...free, top, bottom, floor }));
    });
    const middleOf = ({ left, right }: Stretch) => (left + right) / 2;
    return {
      colors,
      colorAt: (x) => PAINT_COLORS[pieces.indexOf(nearestPiece(pieces, x)!)]!,
      whereIs: (color) => middleOf(pieces[PAINT_COLORS.indexOf(color)]!),
      ...{ walls, paper, corner: { x: box.left, y: box.top } },
      pictures: picturesFor(visit, ageOf(new Date())),
      likes: ({ best }) => best?.includes(visit) ?? false,
      get pick() {
        return pick?.color ?? null;
      },
      take() {
        const color = pick?.color ?? null;
        pick = null;
        return color;
      },
    };
  }

  /** What he has painted, and the drops that are flying around. */
  function stepPaper(time: number, seconds: number): void {
    if (pick && (!studio || time - pick.time > PICK_MS)) pick = null;
    if (!wall) return;
    if (!pixels) paper.clear();
    paper.step(seconds);
    const { width, height } = paper;
    if (wall.width !== width || wall.height !== height) Object.assign(wall, { width, height });
    const target = wall.getContext('2d');
    if (target) paper.draw(target);
    if (!pixels) wall = null;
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

  /** What he could stand on there. If whoever has just jumped on it has pushed it down, it is lower. */
  const floorUnder = (x: number, bottom: number) =>
    floors.find(
      (one) => one.left < x && one.right > x && Math.abs(one.row.heightAt(x) - bottom) < 6,
    );

  /** Where a pumpkin stands on something that he can stand on, too (see Stand in Pumpkins.tsx). */
  const findGourds = (): Gourd[] =>
    [...page!.querySelectorAll<HTMLElement>('.pumpkin')].flatMap((element) => {
      const { left, right, bottom } = boxOf(element);
      const x = (left + right) / 2;
      const floor = floorUnder(x, bottom);
      if (!floor) return [];
      const size = Number(element.style.getPropertyValue('--size')) || 1;
      const { pumpkin: id = '' } = element.dataset;
      return { ...{ id, x, floor, size }, lit: element.classList.contains('is-lit') };
    });

  /** Where grass grows on something that he can stand on (see Tuft in EggHunt.tsx). */
  function findNests(): typeof nests {
    return [...page!.querySelectorAll<HTMLElement>('.nest')].flatMap((element) => {
      const { left, bottom } = boxOf(element);
      const { place = '', egg = '' } = element.dataset;
      const [inside = 0, deep = 0, angle = 0] = egg.split(' ').map(Number);
      const x = left + inside;
      const floor = floorUnder(x, bottom);
      if (!floor) return [];
      const free = !element.querySelector('.egg');
      return { ...{ place, x, deep, floor, element, free }, angle: (angle * Math.PI) / 180 };
    });
  }

  /** It moves when he goes through it. */
  function rustle(before: number): void {
    if (Math.abs(dan.x - before) < 0.3) return;
    for (const { element, x, floor } of nests) {
      if (Math.abs(floor.y - dan.y) > 2 || Math.abs(x - dan.x) > 18 * dan.size) continue;
      element.classList.add('is-rustling');
    }
  }

  /** The snow that lies on one of the floors: he sinks into it, and leaves footprints. */
  function snowOn({ x, y, width, under, pile, balls }: NonNullable<SnowScene['yard']>): void {
    const [left, top] = [x - origin.x, y - origin.y];
    const floor = floors.find(
      (one) => Math.abs(one.y - top) < 12 && one.left < left + width && one.right > left,
    );
    if (!floor) return;
    const { row } = floor;
    const depthAt = (at: number) => pile.depthAt(at - left);
    const depth = pile.heights.reduce((sum, height) => sum + height, 0) / pile.heights.length;
    const above = [...page!.querySelectorAll(under)]
      .map(boxOf)
      .filter(({ bottom }) => bottom > top - SNOWMAN * floor.size);
    const open = without({ left, right: left + width }, above);
    const yard: Yard = { x: left, y: top, width, depth: depth || 0, depthAt, balls, open };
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

  /** The leaves that lie on one of the floors. */
  function leavesOn({ x, y, width, under, leaves }: NonNullable<LeafScene['yard']>): void {
    const [left, top] = [x - origin.x, y - origin.y];
    const floor = floors.find(
      (one) => Math.abs(one.y - top) < 12 && one.left < left + width && one.right > left,
    );
    if (!floor) return;
    const above = [...page!.querySelectorAll(under)]
      .map(boxOf)
      .filter(({ bottom }) => bottom > top - PILE * floor.size);
    const open = without({ left, right: left + width }, above);
    floor.bed = { x: left, y: top, width, leaves, open };
  }

  /** He kicks some of them up on his way through, and more when he jumps into them. */
  let scuffed = 0;
  let wasUp = false;
  function scuff(before: number): void {
    const up = dan.doing === 'jump' || dan.doing === 'fall';
    const lands = wasUp && !up;
    wasUp = up;
    if (up || ['rake', 'buried', 'away'].includes(dan.doing)) return;
    const bed = floors.find((floor) => floor.bed && Math.abs(floor.y - dan.y) < 2)?.bed;
    if (!bed) return;
    const [at, moved] = [dan.x - bed.x, dan.x - before];
    if (lands) bed.leaves.kick(at, 24 * dan.size, 0, -135, 0.6);
    scuffed += Math.abs(moved);
    if (scuffed < 17 * dan.size) return;
    scuffed = 0;
    const fast = Math.min(3, Math.abs(moved) / dan.size / 2.4);
    const way = Math.sign(moved);
    bed.leaves.kick(at + way * 7, 8 * dan.size, way * (25 + 32 * fast), -38 - 34 * fast, 0.4);
  }

  /** What a cake can stand on without covering anything, if it is that big. */
  function findTables(wide: number, high: number): Table[] {
    if (tables?.floors === floors) return tables.all;
    const things = thingsOn(page!, stage);
    const all = floors.flatMap((floor): Table[] => {
      // Cards may go somewhere else, and in the footer or a chart it would be in his way.
      if (floor.loose || floor.big || floor.chart) return [];
      const base = floor.y + origin.y;
      const tall = high * floor.size;
      if (base - tall < 0 || base > window.innerHeight) return [];
      const across = ({ left, right }: Area) => ({
        left: left - origin.x,
        right: right - origin.x,
      });
      /** What there is this far above it. */
      const between = (from: number, to: number) =>
        things.filter(({ top, bottom }) => top < base - from && bottom > base - to).map(across);
      const [hat, hint] = [TALL * floor.size, CAKE_BUBBLE];
      const [beside, over] = [
        between(FLUSH, hat),
        between(hat + BUBBLE_GAP, hat + BUBBLE_GAP + hint.height),
      ];
      const freeAt = (x: number, width: number, taken: readonly Stretch[]) => {
        const free = without({ left: x - width / 2, right: x + width / 2 }, taken);
        return free.reduce((sum, { left, right }) => sum + right - left, 0) / width;
      };
      const roomAt = (x: number) =>
        freeAt(x, 28 * floor.size, beside) * (0.4 + 0.6 * freeAt(x, hint.width, over));
      return without(floor, between(FLUSH, tall))
        .filter(({ left, right }) => right - left >= 2 * wide * floor.size)
        .map((free) => ({ ...free, floor, roomAt }));
    });
    tables = { floors, all };
    return all;
  }

  /** Push something on the page down, and tip it over. Something `tall` gets shorter instead. */
  function place(element: HTMLElement, { offset, lean }: Give, width: number, tall = 0): void {
    const still = Math.abs(offset) + Math.abs(lean) < 0.02;
    const { style } = element;
    const angle = (Math.atan2(lean, width / 2) * 180) / Math.PI;
    const [translate, rotate] =
      still || tall ? ['', ''] : [`0 ${offset.toFixed(2)}px`, `${angle.toFixed(3)}deg`];
    // It stays on what it stands on (see .chart__bar).
    const scale = still || !tall ? '' : `1 ${(1 - offset / tall).toFixed(4)}`;
    if (style.translate !== translate) style.translate = translate;
    if (style.rotate !== rotate) style.rotate = rotate;
    if (style.scale !== scale) style.scale = scale;
  }

  function movePieces(seconds: number): void {
    for (const { row, feel, tall } of rows) {
      if (feel === FEELS.solid) continue;
      row.step(seconds);
      const { pieces } = row;
      pieces.forEach(({ key, give, left, right }, index) => {
        if (feel !== FEELS.letters) return place(key as HTMLElement, give, right - left, tall);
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

  // ---------------------------------------------------------------- What he says

  /** Find out where it is about, and what he can stand on for it. Gives false if there is no such place. */
  function aimAt({ tip, errand }: Pick<Telling, 'tip' | 'errand'>): boolean {
    if (tip.at === '.dan--cake') return aimAtCake(errand);
    if (tip.at === '.dan') {
      Object.assign(errand, { at: { x: dan.x, y: dan.y }, glad: true });
      return true;
    }
    let best: { at: Point; spot: Errand['spot']; away: number } | null = null;
    const [top, bottom] = [-origin.y, -origin.y + window.innerHeight];
    for (const element of page!.querySelectorAll(tip.at)) {
      const box = boxOf(element.querySelector('.app-icon') ?? element);
      const at = {
        x: box.left + Math.min((box.right - box.left) / 2, 110),
        y: box.top + Math.min((box.bottom - box.top) / 2, 40),
      };
      const away = Math.max(0, top - at.y, at.y - bottom);
      if (best && away > 0 && away >= best.away) continue;
      const spot = away === 0 ? spotFor(element, at) : null;
      if (spot && !spot.own) standClear(box, at, spot);
      const beside = spot && besideName(spot.floor);
      if (spot && beside !== null && beside > spot.left && beside < spot.right) {
        spot.left = beside;
        // What he points at is wide enough to be over there, too.
        if (spot.own) at.x = Math.max(at.x, beside - POINTS_FROM * spot.floor.size);
      }
      if (!best || away < best.away || spot?.own || (spot && !best.spot)) best = { at, spot, away };
      if (spot?.own) break;
    }
    if (!best) return false;
    Object.assign(errand, { at: best.at, spot: best.spot });
    return best.spot !== null || tip.far === true;
  }

  /** He stays on that side of it where he is. */
  function aimAtCake(errand: Errand): boolean {
    const { cake } = dan;
    if (!cake?.floor) return false;
    const { x, y, floor, size, wide, high } = cake;
    const side = dan.x < x ? -1 : 1;
    const near = x + side * (wide + BESIDE * size);
    const all = side < 0 ? { left: floor.left, right: near } : { left: near, right: floor.right };
    // Without enough room for that, he stays where he is.
    const spot = all.left < all.right ? all : { left: dan.x, right: dan.x };
    Object.assign(errand, { at: { x, y: y - high * 0.7 }, spot: { floor, ...spot } });
    return true;
  }

  /** Next to what he points at, so that neither he nor his bubble is in front of it. */
  function standClear(box: Box, at: Point, spot: NonNullable<Errand['spot']>): void {
    const { y, size } = spot.floor;
    const hat = y - hatted * size;
    const covers = (top: number, bottom: number) => box.top < bottom && box.bottom > top;
    const inBubble = covers(hat - BUBBLE_GAP - BUBBLE.height, hat - BUBBLE_GAP);
    if (!inBubble && !covers(hat, y)) return;
    const clear = inBubble ? BUBBLE.width / 2 + BUBBLE_GAP : BESIDE * size;
    if (at.x - spot.left > spot.right - at.x) {
      spot.right = Math.max(spot.left, Math.min(spot.right, box.left - clear));
    } else spot.left = Math.min(spot.right, Math.max(spot.left, box.right + clear));
  }

  /**
   * From where on he is next to the name of the app, and not in front of it with
   * what he says. Null when neither of them covers it, or there is no room for that.
   */
  function besideName({ y, size }: Floor): number | null {
    const name = floors.find(({ row }) =>
      (row.pieces[0]!.key as Element).closest('.app-hero__name'),
    );
    if (!name) return null;
    const covers = (top: number, bottom: number) => name.y < bottom && name.y + NAME > top;
    const end = name.right + TOES * size;
    const hat = y - hatted * size;
    const bubble = hat - BUBBLE_GAP;
    if (!covers(bubble - BUBBLE.height, bubble)) return covers(hat, y) ? end + BESIDE * size : null;
    const right = end + BUBBLE_GAP + BUBBLE.width;
    return right < stage.clientWidth - shift.x - EDGE ? right - BUBBLE.width / 2 : null;
  }

  /** On a phone the name of an app is right above its bar in the ranking, so he stands next to it. */
  function clearOfName(floor: Floor, { left, right }: Stretch): Stretch {
    const row = (floor.row.pieces[0]!.key as Element).closest('.rank');
    const name = row?.querySelector('.rank__name');
    if (!name) return { left, right };
    const words = document.createRange();
    words.selectNodeContents(name);
    const clear = words.getBoundingClientRect().right - origin.x + BESIDE * floor.size;
    return { left: clear < right ? Math.max(left, clear) : left, right };
  }

  /** On top of it if he can, or somewhere next to it. */
  function spotFor(element: Element, at: Point): (Errand['spot'] & { own: boolean }) | null {
    // On a phone there is only room for his bubble above him.
    const room = window.innerWidth < PHONE ? hatted + 80 : hatted;
    const fits = ({ y, size }: Floor) =>
      y - room * size >= -origin.y && y <= -origin.y + window.innerHeight - 2;
    let near: { floor: Floor; away: number } | null = null;
    for (const floor of floors) {
      if (!fits(floor)) continue;
      const own = floor.row.pieces.find(({ key }) => {
        const piece = key as Element;
        // He stands on the bar of an app, not on all of its row.
        return piece.contains(element) || piece.closest('.rank') === element;
      });
      if (own) {
        const room = clearOfName(floor, { left: own.left + TOES, right: own.right - TOES });
        return { floor, ...room, own: true };
      }
      const across = Math.max(0, floor.left - at.x, at.x - floor.right);
      const away = Math.hypot(across, floor.y - 48 * floor.size - at.y);
      if (away < POINTS_TO && (!near || away < near.away)) near = { floor, away };
    }
    return near && { floor: near.floor, ...clearOfName(near.floor, near.floor), own: false };
  }

  function plan(tip: Tip, prompt: boolean): Telling {
    const errand: Errand = {
      ...{ at: { x: 0, y: 0 }, spot: null, prompt, held: false },
      seconds: SAYS_S + tip.text.length * SAYS_PER_LETTER_S,
      done: () => {
        if (telling?.errand === errand) finish(true);
      },
    };
    return { tip, errand, age: 0, said: 0 };
  }

  /** That was it for a while. */
  function finish(said: boolean): void {
    if (said && telling) memory.add(telling.tip.id);
    telling = null;
    sinceTip = 0;
    if (!said) {
      quietFor = SOON_S;
      return;
    }
    const [least, most] = BETWEEN_TIPS_S;
    quietFor = least + Math.random() * (most - least) + told * QUIETER_S;
    told++;
  }

  /** Never mind. Whatever could be read isn't news any more. */
  function drop(): void {
    if (telling && telling.said > SAID_S) finish(true);
    else telling = null;
  }

  /** The same tip as it is by now, if there still is one: it may not be true with a filter. */
  const asOfNow = ({ tip, errand }: Telling) =>
    errand.prompt ? tip : findTips().find(({ id }) => id === tip.id);

  /** How long he waits at least. */
  const pause = (tip?: Tip) =>
    !tip || tip.worth >= URGENT ? Math.min(SOON_S * Math.max(1, told), quietFor) : quietFor;

  /** Is there anything to tell? What matters most comes first, if that is in view. */
  function seek(): void {
    const tips = findTips().filter(({ id }) => !memory.has(id));
    for (const tip of [...tips].sort((a, b) => b.worth - a.worth)) {
      if (sinceTip < pause(tip)) return;
      const next = plan(tip, false);
      if (!aimAt(next)) continue;
      telling = next;
      return;
    }
  }

  function stepTips(time: number, seconds: number, busy: boolean): void {
    if (!telling) {
      sinceTip += seconds;
      if (busy || time - touchedAt > ALONE_MS) return;
      if (time - soughtAt < 1000 || sinceTip < pause()) return;
      soughtAt = time;
      return seek();
    }
    const tip = asOfNow(telling);
    if (!tip) return drop();
    if (telling.said === 0) telling.tip = tip;
    const saying = dan.telling === telling.errand;
    telling.age += seconds;
    if (saying) {
      telling.said += seconds;
      if (telling.said > HOLDS_ON_S) telling.errand.held = false;
    } else if (telling.said > SAID_S) finish(true);
    else if (telling.said > 0) telling.said = 0;
    else if (telling.age > GIVES_UP_S) finish(false);
  }

  /** Where his bubble goes, above his head or next to it. */
  function bubbleAt(side: Side, { width, height }: Size, closer = 0): Point {
    const { size } = dan;
    const [left, right] = [EDGE - shift.x, stage.clientWidth - shift.x - EDGE];
    const aside = BUBBLE_GAP + 20 * size;
    const x =
      side === 'top' ? dan.x - width / 2 : side === 'right' ? dan.x + aside : dan.x - aside - width;
    return {
      x: Math.max(left, Math.min(right - width, x)),
      y:
        side === 'top'
          ? dan.y - hatted * size - BUBBLE_GAP - height + closer
          : dan.y - 62 * size - height / 2,
    };
  }

  /** Whether what is at the top of the page would hide some of his bubble, which is behind it. */
  function isUnderHeader({ x, y }: Point, { width, height }: Size): boolean {
    return [...page!.querySelectorAll('.site-header a, .site-header button')].some((element) => {
      const { left, right, top, bottom } = boxOf(element);
      return left < x + width && right > x && top < y + height && bottom > y;
    });
  }

  /**
   * Above him, unless that is out of view, or where someone is about to press
   * something else. Next to him also when the header would hide it, if it fits there.
   */
  function sideFor(size: Size): { side: Side; closer: number } {
    const { x, y } = bubbleAt('top', size);
    const mouse = pointer && { x: pointer.x - origin.x, y: pointer.y - origin.y };
    const inTheWay =
      mouse !== null &&
      Math.abs(mouse.x - x - size.width / 2) < size.width / 2 + 12 &&
      Math.abs(mouse.y - y - size.height / 2) < size.height / 2 + 12;
    const [at, wide] = [dan.x + shift.x, stage.clientWidth];
    const beside = at < wide / 2 ? 'right' : 'left';
    if (y < -origin.y + 6 || inTheWay) return { side: beside, closer: 0 };
    if (!isUnderHeader({ x, y }, size)) return { side: 'top', closer: 0 };
    const closer = isUnderHeader({ x, y: y + CLOSER }, size) ? 0 : CLOSER;
    const aside = BUBBLE_GAP + 20 * dan.size + size.width + EDGE;
    const hasRoom = (beside === 'left' ? at : wide - at) >= aside;
    return { side: hasRoom && !closer ? beside : 'top', closer };
  }

  function placeBubble({ side, closer, ...size }: NonNullable<typeof shown>): void {
    const { x, y } = bubbleAt(side, size, closer);
    const tail = Math.max(18, Math.min(size.width - 18, dan.x - x));
    bubble.dataset.side = side;
    bubble.style.setProperty('--tail', `${tail.toFixed(0)}px`);
    const [left, top] = [Math.round(x + shift.x), Math.round(y + shift.y)];
    bubble.style.transform = `translate(${left}px, ${top}px)`;
  }

  /** Make it as wide as its longest line. By itself it stays as wide as it can be when the text wraps. */
  function fitBubble(): Size {
    bubble.style.width = '';
    const box = bubble.firstElementChild!;
    const words = document.createRange();
    words.selectNodeContents(box);
    const wide = bubble.offsetWidth;
    // It is drawn smaller until it pops up.
    const { width, right } = box.getBoundingClientRect();
    const scale = width / wide || 1;
    const lines = [...words.getClientRects()].map((line) => (right - line.right) / scale);
    if (lines.length > 1) {
      const spare = Math.min(
        lines[0]! - (bubble.hasAttribute('href') ? ARROW : 0),
        ...lines.slice(1),
      );
      bubble.style.width = `${Math.ceil(wide - Math.max(0, spare - PADDING))}px`;
    }
    return { width: bubble.offsetWidth, height: bubble.offsetHeight };
  }

  function drawBubble(): void {
    const says = telling && dan.telling === telling.errand ? telling : null;
    if (!says) {
      if (shown) bubble.classList.remove('is-on');
      shown = null;
      return;
    }
    if (shown?.errand !== says.errand) {
      const { text, href } = says.tip;
      bubble.firstElementChild!.textContent = text;
      if (href) bubble.setAttribute('href', href);
      else bubble.removeAttribute('href');
      const size = fitBubble();
      shown = { errand: says.errand, ...sideFor(size), ...size };
      placeBubble(shown);
      bubble.classList.add('is-on');
    } else placeBubble(shown);
  }

  /** Where the logo's hat goes, if it doesn't have one yet. */
  function findCrown(): World['crown'] {
    const logo = day.logo ? page!.querySelector('.site-header .logo') : null;
    if (!logo || logo.querySelector('.logo__hat')) return null;
    const { left, top, width } = logo.getBoundingClientRect();
    const unit = width / 32;
    const spot = ON_LOGO[day.logo!];
    return {
      x: left - origin.x + spot.x * unit,
      y: top - origin.y + spot.y * unit,
      size: unit * spot.size,
      angle: (spot.tilt / 180) * Math.PI,
      hat: OUTFITS[visit],
      put: onCrown,
    };
  }

  function refreshTheme(): void {
    pixels = document.documentElement.getAttribute('data-theme') === 'ms-paint';
    shapes = new WeakMap();
    lookedAt = -Infinity;
  }

  /** Make every pixel either solid or empty, without soft edges. */
  function harden(
    target: CanvasRenderingContext2D,
    { left, right, top, bottom }: Area = {
      ...{ left: 0, right: target.canvas.width },
      ...{ top: 0, bottom: target.canvas.height },
    },
  ): void {
    const image = target.getImageData(left, top, right - left, bottom - top);
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i]! > 95 ? 255 : 0;
    target.putImageData(image, left, top);
  }

  /** Draw something of this size at this spot on the page, or hide its canvas. */
  function paint(
    target: CanvasRenderingContext2D,
    sheet: Sheet,
    at: (Point & { size: number }) | null,
    drawIt: () => void,
  ): void {
    const surface = target.canvas;
    if (surface.hidden && !at) return;
    // MS Paint has big pixels, on any screen. They stay as they are while he grows.
    const ratio = pixels ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const [width, height] = [Math.round(sheet.width * ratio), Math.round(sheet.height * ratio)];
    if (surface.width !== width || surface.height !== height) {
      surface.width = width;
      surface.height = height;
      surface.style.width = `${sheet.width}px`;
      surface.style.height = `${sheet.height}px`;
    }
    wipe(target);
    surface.hidden = !at;
    if (!at) return;
    const [left, top] = [Math.round(at.x - sheet.x), Math.round(at.y - sheet.y)];
    surface.style.transform = `translate(${left + shift.x}px, ${top + shift.y}px)`;
    target.setTransform(ratio, 0, 0, ratio, -left * ratio, -top * ratio);
    drawIt();
    if (pixels) harden(target);
  }

  function drawTurkey(one: Turkey): void {
    const seen = one.doing === 'away' || one.doing === 'held' ? null : one;
    paint(birdCtx!, sheetFor(Math.ceil(one.size * 5) / 5, one.reach), seen, () =>
      one.draw(birdCtx!),
    );
    // Its feathers can be anywhere, so they are on the canvas that covers all that we see.
    if (!one.litters && !littered) return;
    const around = one.litterBox;
    const seenAt = around && {
      ...{ left: around.left + origin.x, right: around.right + origin.x },
      ...{ top: around.top + origin.y, bottom: around.bottom + origin.y },
    };
    drawOnSky(seenAt, () => {
      skyCtx!.translate(origin.x, origin.y);
      one.drawLitter(skyCtx!);
    });
  }

  /** Something that can be anywhere on the screen, within this part of it, or nothing. */
  function drawOnSky(around: Area | null, drawIt: () => void): void {
    const ratio = pixels ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const [width, height] = [sky.clientWidth, sky.clientHeight].map((long) =>
      Math.round(long * ratio),
    ) as [number, number];
    if (sky.width !== width || sky.height !== height) {
      Object.assign(sky, { width, height });
      littered = null;
    }
    skyCtx!.setTransform(1, 0, 0, 1, 0, 0);
    if (littered) {
      const { left, top, right, bottom } = littered;
      skyCtx!.clearRect(left, top, right - left, bottom - top);
    }
    littered = around && {
      left: Math.max(0, Math.floor(around.left * ratio)),
      right: Math.min(width, Math.ceil(around.right * ratio)),
      top: Math.max(0, Math.floor(around.top * ratio)),
      bottom: Math.min(height, Math.ceil(around.bottom * ratio)),
    };
    if (!littered || littered.right <= littered.left || littered.bottom <= littered.top) {
      littered = null;
      return;
    }
    skyCtx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawIt();
    if (pixels) harden(skyCtx!, littered);
  }

  function draw(): void {
    const around = dan.left?.smokes ? WIDE_SHEET : LEFT;
    const outfit = dressedFor(visit, findNight(), dan.costume);
    paint(leftCtx!, around, dan.left, () => dan.drawLeft(leftCtx!, outfit));
    // Of a few sizes only, so that it isn't made anew all the time while he grows.
    const treat = dan.cake;
    paint(cakeCtx!, sheetFor(treat?.size ?? 1, AROUND_CAKE), treat, () => dan.drawCake(cakeCtx!));
    if (turkey) drawTurkey(turkey);
    if (splat || (day.pranks && littered)) {
      drawOnSky(splat?.box ?? null, () => splat!.draw(skyCtx!));
      if (!splat?.box) splat = null;
      sky.style.opacity = splat ? splat.opacity.toFixed(3) : '';
      if (!splat) sky.style.zIndex = '';
    }
    if (stage.classList.contains('is-above') !== dan.reachesUp) {
      stage.classList.toggle('is-above', dan.reachesUp);
    }
    const sheet = dan.scattered ? WIDE_SHEET : sheetFor(Math.ceil(dan.size * 5) / 5);
    paint(ctx!, sheet, dan.doing === 'away' ? null : dan, () => {
      dan.draw(ctx!, outfit, pixels);
      const leaves = day.leaves && dan.scattered && findLeaves();
      const { x, y } = (leaves && leaves.yard) || origin;
      if (!leaves) return;
      ctx!.translate(x - origin.x, y - origin.y);
      leaves.drawFront(ctx!);
    });
  }

  /** Whether everyone still waits for the number or the word, or looks at it. */
  function isNumberNext(show: Pick<FireworksScene, 'spelling'> | null, time: number): boolean {
    if (!show) return time - began < SKY_MS;
    skyAt ??= time;
    return show.spelling || time - skyAt < NUMBER_MS;
  }

  /** The part of the page that is visible. On a tall screen the page can end before that does. */
  function viewed(): World['view'] {
    const top = -origin.y;
    const ends = stage.clientHeight ? stage.clientHeight - shift.y : Infinity;
    return { top, bottom: Math.min(top + window.innerHeight, ends) };
  }

  function tick(time: number): void {
    frame = requestAnimationFrame(tick);
    const dozing = dan.doing === 'away' || (dan.doing === 'nap' && dan.pose.eyes < 0.05);
    if (time - last < (dozing ? DOZING_FRAME_MS : FRAME_MS)) return;
    const passed = Math.max(0, (time - last) / 1000);
    const seconds = Math.min(MAX_STEP_S, passed);
    last = time;
    const corner = stage.getBoundingClientRect();
    const [left, top] = [corner.left + shift.x, corner.top + shift.y];
    if (passed > 0) scrolling = Math.abs(top - origin.y) < 1 ? 0 : (top - origin.y) / passed;
    origin = { x: left, y: top };
    const resized = isResized(time);
    const interval = time - changedAt < CHANGING_MS ? 0 : LOOK_MS;
    // Cards that glide to another place aren't something to walk on until they are there.
    const shuffling = isGliding();
    if (shuffling && resized) settlesAt = time + CHANGING_MS;
    else if (!shuffling && (resized || time - lookedAt >= interval || scrolling !== 0)) {
      if (resized) keepUp();
      else look();
      lookedAt = time;
    }
    const show = findShow();
    const bats = day.spooks ? findBats() : null;
    const patch = day.spooks ? findPumpkins() : null;
    // His rockets start in front of the page, where he is.
    if (show) show.near = skyCtx!;
    const garden = day.eggs ? findGarden() : null;
    const before = dan.x;
    dan.step(seconds, {
      floors,
      view: viewed(),
      findTarget: day.shoots && show && !show.spelling ? findTarget : null,
      quiet: !day.shoots,
      night: findNight(),
      cold: day.snow === true,
      errand: telling?.errand ?? null,
      // Nobody would see it while the page is dark for the number.
      crown:
        (day.shoots || day.spooks) && isNumberNext(day.spooks ? bats : show, time)
          ? null
          : findCrown(),
      ...{ scrolling, shuffling, studio },
      garden: garden && { ...garden, nests },
      patch: patch && { pumpkins: gourds, light: patch.light },
      turkey,
      ...(age > 0 && {
        findTables,
        waits: isNumberNext(show, time),
      }),
      ...(loose && {
        turnOver: (letter: unknown) => loose.knock(letter as Element),
        splat: throwPie,
      }),
      pointer:
        pointer && time - pointer.time < POINTER_MS
          ? { x: pointer.x - origin.x, y: pointer.y - origin.y }
          : null,
    });
    turkey?.step(seconds, {
      ...{ floors, view: viewed(), scrolling },
      dan: dan.doing === 'away' ? null : dan,
    });
    // Some bats fly along with him on his broom.
    const flies = dan.pose.astride > 0.5;
    bats?.escort(
      flies ? { ...onScreen({ x: dan.x, y: dan.y - 40 * dan.size }), way: dan.facing } : null,
    );
    if (day.pranks) {
      loose!.step(seconds);
      splat?.step(seconds);
      if (resized) loose!.reset();
      if (time - began > SETTLED_MS && dan.doing !== 'away') {
        announce(foolsTip(new Date().getFullYear()));
      }
    }
    if (nests.length > 0) rustle(before);
    if (day.leaves) scuff(before);
    if (dan.cake?.floor) announce(birthdayTip(age));
    if (dan.doing === 'pant') announce(turkeyTip(new Date().getFullYear()));
    // Nobody listens while the number is in the sky, and he doesn't talk while he paints.
    stepTips(time, seconds, (show ?? bats)?.spelling || pick !== null || dan.busy);
    stepPaper(time, seconds);
    movePieces(seconds);
    draw();
    drawBubble();
  }

  /** Whose cake is this, or whose turkey? He says that once. */
  let announced = false;
  function announce(tip: Tip): void {
    if (announced) return;
    announced = true;
    say(tip);
  }

  /** As soon as he can. */
  function say(tip: Tip): void {
    if (memory.has(tip.id)) return;
    if (telling && telling.said > SAID_S) memory.add(telling.tip.id);
    const next = plan(tip, true);
    if (aimAt(next)) telling = next;
  }

  const listening = new AbortController();
  const quietly = { passive: true, signal: listening.signal };
  const onMove = (event: PointerEvent) => {
    touchedAt = performance.now();
    if (event.pointerType !== 'mouse') return;
    pointer = { x: event.clientX, y: event.clientY, time: performance.now() };
  };
  window.addEventListener('pointermove', onMove, quietly);
  for (const event of ['pointerdown', 'scroll', 'keydown']) {
    const onTouch = () => {
      touchedAt = performance.now();
      splat?.wipe();
    };
    window.addEventListener(event, onTouch, quietly);
  }
  /** Someone presses one of the colors: it goes down, and he paints something with it. */
  const onPick = ({ target }: MouseEvent) => {
    const chip = target instanceof Element && target.closest('.paint-palette__chip');
    const { colors } = studio ?? {};
    const index = colors?.row.pieces.findIndex(({ key }) => key === chip) ?? -1;
    if (!studio || !colors || index < 0) return;
    pick = { color: PAINT_COLORS[index]!, time: performance.now() };
    // What he was about to say can wait. What he has said by now was enough.
    if (telling && !telling.errand.prompt && dan.telling !== telling.errand) drop();
    const at = studio.whereIs(pick.color);
    colors.row.press(at, 40);
    const { corner } = studio;
    paper.splash({ x: at - corner.x, y: colors.y - corner.y }, pick.color, 9);
  };
  page.addEventListener('click', onPick, quietly);
  /** While the mouse is on it, the page has this attribute, for another cursor. */
  function pointAt(name: string, isOn: (event: MouseEvent) => boolean): void {
    const root = document.documentElement;
    const onHover = (event: PointerEvent) =>
      root.toggleAttribute(name, event.pointerType === 'mouse' && isOn(event));
    window.addEventListener('pointermove', onHover, quietly);
    listening.signal.addEventListener('abort', () => root.removeAttribute(name));
  }
  if (age > 0) {
    const isOnCake = ({ clientX: x, clientY: y }: MouseEvent) => {
      if (!dan.cake) return false;
      const { wide, high } = dan.cake;
      const [aside, up] = [x - origin.x - dan.cake.x, dan.cake.y - y + origin.y];
      return Math.abs(aside) < wide && up > 0 && up < high && isOpen(x, y);
    };
    // Someone presses it: its candles go on again.
    page.addEventListener('click', (event) => isOnCake(event) && dan.lightCake(), quietly);
    pointAt('data-cake', isOnCake);
  }
  if (day.feast) {
    void import('./turkey.ts')
      .then(({ createTurkey }) => {
        if (!listening.signal.aborted) turkey = createTurkey();
      })
      .catch(() => undefined);
    const isOnTurkey = ({ clientX, clientY }: MouseEvent) =>
      !!turkey?.isAt({ x: clientX - origin.x, y: clientY - origin.y }) && isOpen(clientX, clientY);
    // Someone presses it: up it goes, and some of its feathers come down.
    page.addEventListener('click', (event) => isOnTurkey(event) && turkey!.startle(), quietly);
    pointAt('data-turkey', isOnTurkey);
  }
  const onStill = ({ target, animationName }: AnimationEvent) => {
    if (animationName === 'grass-rustles') {
      (target as Element).closest('.nest')?.classList.remove('is-rustling');
    }
  };
  page.addEventListener('animationend', onStill, quietly);
  const hold = (event: PointerEvent) => {
    if (telling && event.pointerType === 'mouse') {
      telling.errand.held = event.type === 'pointerenter';
    }
  };
  bubble.addEventListener('pointerenter', hold, quietly);
  bubble.addEventListener('pointerleave', hold, quietly);
  bubble.addEventListener('click', () => finish(true), quietly);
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

  /** The upper left corner of the stage in the page. */
  const corner = (): Point => {
    const { left, top } = stage.getBoundingClientRect();
    return { x: left + shift.x + window.scrollX, y: top + shift.y + window.scrollY };
  };
  const inPage = <T extends Point>(spot: T | null, { x, y } = corner()): T | null =>
    spot && { ...spot, x: spot.x + x, y: spot.y + y };
  const onStage = ({ x, y }: Point, from = corner()): Point => ({ x: x - from.x, y: y - from.y });

  return {
    refreshTheme,
    tell(tip) {
      if (tip) say(tip);
      else if (telling?.errand.prompt) telling = null;
    },
    catchEgg: (from) => inPage(dan.catchEgg(onStage(from))),
    watch: (at) => inPage(dan.watch(at && onStage(at))),
    where: () =>
      dan.doing === 'away' ? null : onScreen({ x: dan.x, y: dan.y - HEAD_UP * dan.size }),
    destroy() {
      const show = findShow();
      if (show?.near === skyCtx) show.near = null;
      findBats()?.escort(null);
      bubble.classList.remove('is-on');
      cancelAnimationFrame(frame);
      listening.abort();
      // On another day nobody draws there, so nobody would wipe it away either.
      if (turkey) {
        bird.hidden = true;
        sky.width = 0;
      }
      if (day.pranks) {
        sky.width = 0;
        sky.style.zIndex = sky.style.opacity = '';
      }
      loose?.reset();
      sizes.disconnect();
      contents.disconnect();
      findSnow()?.yard?.balls.all.forEach((ball) => findSnow()?.yard?.balls.leave(ball));
      for (const element of gives.keys()) place(element as HTMLElement, atRest(), 1);
    },
  };
}
