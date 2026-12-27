/**
 * Falling leaves on a canvas behind the page, from the first day of the fall until it
 * snows. They swing and tumble down one by one. The wind takes them along, and so does a moving
 * pointer (see air.ts). Some come to rest on the search box, an app's Next update card or the
 * calendar of a year, where Dan rakes them up (see leafLitter.ts).
 * Nothing runs while the tab is hidden or the leaves are off.
 */

import { BREEZE_PAUSE_MS, breezeAt, calmAir, gustAt, stillAir, stirAir, windAt } from './air.ts';
import { wipe } from './drawing.ts';
import type { Ledge } from './ledges.ts';
import { createLitter, flutter, makeLeaf, sweep } from './leafLitter.ts';
import type { Leaf, Litter } from './leafLitter.ts';
import { createLeafPainter } from './leafSprites.ts';

/** One leaf per this many square pixels: these are big, so a few of them are enough. */
const AREA_PER_LEAF = 34_000;
const MAX_LEAVES = 46;
const MIN_LEAVES = 9;
/** They leave and come back this far outside the edges, so that none pops in. */
const MARGIN = 20;
/** After a pause (hidden tab, slow frame) they go on, not jump. */
const MAX_STEP_S = 0.05;
const FADE_OUT_MS = 450;

export const leafCount = (width: number, height: number) =>
  Math.round(Math.min(MAX_LEAVES, Math.max(MIN_LEAVES, (width * height) / AREA_PER_LEAF)));

/** The leaves someone can do something with: where the box under them is on the visible page. */
export interface LeafYard extends Ledge {
  leaves: Litter;
}

export interface LeafScene {
  /** What is lying around, if anything can. */
  readonly yard: LeafYard | null;
  /** Let them fall (or go on with that), or stop after the fade-out. */
  setActive(on: boolean): void;
  /** Look at what theme it is again. */
  refreshTheme(): void;
  /**
   * Draw the ones that are in front of Dan once more, over him: around the upper left corner of
   * the box they lie on.
   */
  drawFront(ctx: CanvasRenderingContext2D): void;
  destroy(): void;
}

/** `findLedge` tells where they can lie right now, and `late` how far into the fall it is (0 to 1). */
export function createLeafScene(
  canvas: HTMLCanvasElement,
  findLedge: () => Ledge | null = () => null,
  late: () => number = () => 0.5,
): LeafScene | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let width = 0;
  let height = 0;
  let ratio = 1;
  let leaves: Leaf[] = [];
  let pixels = false;
  let active = false;
  let frame = 0;
  let last = 0;
  let clock = Math.random() * 100;
  let movedAt = 0;
  let movedFrom = { x: 0, y: 0 };
  const air = stillAir();
  const painter = createLeafPainter();
  const litters = new Map<string, Litter>();
  let ledge: Ledge | null = null;
  let stopTimer: ReturnType<typeof setTimeout> | undefined;

  /** What lies on a ledge, kept for when it is back on the page. */
  function litterOn({ name }: Ledge): Litter {
    let litter = litters.get(name);
    if (!litter) {
      litter = createLitter(late());
      litters.set(name, litter);
    }
    return litter;
  }

  function newLeaf(anywhere: boolean): Leaf {
    const leaf = makeLeaf(late());
    leaf.x = Math.random() * width;
    leaf.y = anywhere ? Math.random() * height : -MARGIN;
    return leaf;
  }

  /** From the back to the front: the ones that are further away are also smaller. */
  const inOrder = (all: Leaf[]) => all.sort((a, b) => a.depth - b.depth);

  function draw(): void {
    wipe(ctx!);
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    painter.draw(ctx!, leaves, pixels);
    if (!ledge) return;
    const { lying, air: thrown, pile, bunch, held } = litterOn(ledge);
    ctx!.setTransform(ratio, 0, 0, ratio, ledge.x * ratio, ledge.y * ratio);
    painter.draw(ctx!, lying, pixels);
    if (pile) painter.heap(ctx!, pile, pixels);
    if (bunch) painter.heap(ctx!, bunch, pixels);
    painter.draw(ctx!, thrown, pixels);
    painter.draw(ctx!, held, pixels);
  }

  function drawFront(target: CanvasRenderingContext2D): void {
    if (!frame || !ledge) return;
    const { air: thrown, pile, held, dug } = litterOn(ledge);
    if (pile && dug) painter.heap(target, pile, pixels);
    // In front of him for as long as they are thrown up, and not on their way down.
    painter.draw(
      target,
      thrown.filter(({ front, age }) => front && age < 1.3),
      pixels,
    );
    painter.draw(target, held, pixels);
  }

  function refreshTheme(): void {
    pixels = document.documentElement.getAttribute('data-theme') === 'ms-paint';
    if (frame) draw();
  }

  function resize(): void {
    const [nextWidth, nextHeight] = [canvas.clientWidth, canvas.clientHeight];
    if (nextWidth === 0 || nextHeight === 0) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    const [pxWidth, pxHeight] = [Math.round(nextWidth * ratio), Math.round(nextHeight * ratio)];
    // Zooming changes the size of the page, but not how many pixels the screen has.
    const same = width === nextWidth && height === nextHeight;
    if (same && canvas.width === pxWidth && canvas.height === pxHeight) return;
    // They stay where they are, relative to the new size.
    if (width > 0 && height > 0) {
      for (const leaf of leaves) {
        leaf.x *= nextWidth / width;
        leaf.y *= nextHeight / height;
      }
    }
    [width, height] = [nextWidth, nextHeight];
    [canvas.width, canvas.height] = [pxWidth, pxHeight];
    const count = leafCount(width, height);
    while (leaves.length < count) leaves.push(newLeaf(true));
    leaves = inOrder(leaves.slice(0, count));
    if (frame) draw();
  }

  function tick(time: number): void {
    const seconds = Math.min(MAX_STEP_S, Math.max(0, (time - last) / 1000));
    last = time;
    clock += seconds;
    air.wind = 1.7 * windAt(clock);
    calmAir(air, seconds);
    ledge = findLedge();
    const litter = ledge && litterOn(ledge);
    if (ledge && litter) {
      const corner = parseFloat(getComputedStyle(canvas).getPropertyValue(ledge.corner)) || 0;
      litter.fit(ledge.width, corner, ledge.room);
    }

    let changed = false;
    leaves.forEach((leaf, i) => {
      const before = leaf.y;
      const [breezeX, breezeY] = breezeAt(air.breezes, leaf.x, leaf.y);
      flutter(leaf, seconds, [air.wind + breezeX, breezeY]);
      if (ledge && litter && leaf.lands && leaf.vy > 0) {
        const { x, y } = ledge;
        leaf.x -= x;
        leaf.y -= y;
        const stays = litter.settle(leaf, before - y);
        if (stays) {
          leaves[i] = newLeaf(false);
          changed = true;
          return;
        }
        leaf.x += x;
        leaf.y += y;
      }
      if (leaf.y > height + MARGIN) {
        leaves[i] = newLeaf(false);
        changed = true;
      } else if (leaf.x > width + MARGIN) leaf.x -= width + MARGIN * 2;
      else if (leaf.x < -MARGIN) leaf.x += width + MARGIN * 2;
    });
    if (changed) inOrder(leaves);

    if (ledge && litter) {
      const { x, y } = ledge;
      const gust = gustAt(clock);
      litter.step(seconds, (atX, atY) => {
        const [breezeX, breezeY] = breezeAt(air.breezes, x + atX, y + atY);
        // Up in the air there is the same wind as everywhere, and along the ground it comes in gusts.
        return [(atY < -12 ? air.wind : gust) + breezeX, breezeY];
      });
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  function run(): void {
    if (frame || document.hidden) return;
    resize();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function halt(): void {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function clear(): void {
    for (const litter of litters.values()) litter.clear();
  }

  /** The pointer moved: it stirs up the air, and what lies there. */
  function movePointer(x: number, y: number, time: number): void {
    if (!frame) return;
    const ms = time - movedAt;
    const [dx, dy] = [x - movedFrom.x, y - movedFrom.y];
    if (ledge && ms < BREEZE_PAUSE_MS && dx !== 0) {
      sweep(litterOn(ledge), x - ledge.x, y - ledge.y, dx, dy, ms / 1000);
    }
    stirAir(air, x, y, ms);
    movedAt = time;
    movedFrom = { x, y };
  }

  const listening = new AbortController();
  const quietly = { passive: true, signal: listening.signal };
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) halt();
      else if (active) run();
    },
    quietly,
  );
  window.addEventListener('resize', () => active && resize(), quietly);
  window.addEventListener(
    'pointermove',
    (event) => {
      // Fingers are followed by touch events, which keep coming while scrolling.
      if (event.pointerType !== 'touch') movePointer(event.clientX, event.clientY, event.timeStamp);
    },
    quietly,
  );
  window.addEventListener(
    'touchmove',
    ({ touches: [touch], timeStamp }) => {
      if (touch) movePointer(touch.clientX, touch.clientY, timeStamp);
    },
    quietly,
  );

  refreshTheme();

  return {
    get yard() {
      return frame && ledge ? { ...ledge, leaves: litterOn(ledge) } : null;
    },
    setActive(on) {
      active = on;
      clearTimeout(stopTimer);
      if (on) return run();
      // They go on falling while the canvas fades out (see .leaves in components.css).
      stopTimer = setTimeout(() => {
        halt();
        clear();
        wipe(ctx);
      }, FADE_OUT_MS);
    },
    refreshTheme,
    drawFront,
    destroy() {
      clearTimeout(stopTimer);
      halt();
      listening.abort();
      clear();
    },
  };
}
