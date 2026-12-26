import { describe, expect, it } from 'vitest';
import { PAINT_COLORS } from '../src/lib/paintColors.ts';
import type { PaintColor } from '../src/lib/paintColors.ts';
import type { Doing } from '../src/lib/seasonal/dan.ts';
import { ARM, OUTFITS, SHRUG } from '../src/lib/seasonal/danLooks.ts';
import type { Visit } from '../src/lib/seasonal/danLooks.ts';
import { brushAt, createPaper, strokesFor } from '../src/lib/seasonal/danPaint.ts';
import type { Painted } from '../src/lib/seasonal/danPaint.ts';
import {
  cakePicture,
  colorOf,
  colorsFor,
  PICTURES,
  picturesFor,
  suits,
  TALLEST,
} from '../src/lib/seasonal/danPictures.ts';
import type { Picture } from '../src/lib/seasonal/danPictures.ts';
import { armsOf, drawn, onDuty, steadyRandom, studio } from './danWorld.ts';

const VISITS = Object.keys(OUTFITS) as Visit[];
/** A picture the way it has to end up on the wall. */
const finished = ({ rows }: Picture, main: PaintColor) =>
  [...rows.join('')].map((letter) => (letter === '.' ? null : colorOf(letter, main)));

describe('What Dan can paint', () => {
  const all = [...PICTURES, ...[1, 2, 3, 4, 5, 12].map(cakePicture)];

  it('is small, and in the colors of the theme', () => {
    for (const { name, rows, suits: letters } of all) {
      expect(rows.length, name).toBeLessThanOrEqual(TALLEST);
      for (const row of rows) expect(row, name).toHaveLength(rows[0]!.length);
      expect(rows[0]!.length, name).toBeLessThanOrEqual(12);
      expect(rows.join(''), name).toMatch(/^[.Xkgmroynlvbpw]+$/);
      expect(rows.join(''), name).toContain('X');
      expect(letters, name).toMatch(/^[kgmroynlvbpw]+$/);
    }
    expect(new Set(PICTURES.map(({ name }) => name)).size).toBe(PICTURES.length);
  });

  it('is something nice for each of the colors, on every day', () => {
    for (const visit of VISITS) {
      const pictures = picturesFor(visit, 1);
      for (const color of PAINT_COLORS) {
        const nice = pictures.filter((picture) => suits(picture, color));
        expect(nice.length, `${visit} ${color}`).toBeGreaterThan(0);
        for (const picture of nice) expect(colorsFor(picture)).toContain(color);
      }
    }
  });

  it('is right for the day', () => {
    const names = (visit: Visit) => picturesFor(visit, 1).map(({ name }) => name);
    expect(names('december')).toEqual(expect.arrayContaining(['pine', 'snowman']));
    expect(names('birthday')).toContain('cake');
    for (const name of ['pine', 'snowman', 'cake']) expect(names('everyday')).not.toContain(name);
  });

  it('is a cake with a candle for every year, as long as they fit', () => {
    const flames = (years: number) => [...cakePicture(years).rows[0]!].filter((one) => one === 'y');
    expect([1, 2, 3, 4, 5, 6, 40].map((years) => flames(years).length)).toEqual([
      1, 2, 3, 4, 5, 5, 5,
    ]);
  });
});

describe('How Dan paints', () => {
  it('ends with the whole picture, from either side of it', () => {
    for (const picture of [...PICTURES, cakePicture(3)]) {
      for (const from of [-1, 1]) {
        const main = colorsFor(picture)[0]!;
        const { dabs, columns, rows, seconds } = strokesFor(picture, main, from);
        const squares = new Array<PaintColor | null>(columns * rows).fill(null);
        for (const { squares: some, color } of dabs) for (const at of some) squares[at] = color;
        expect(squares, picture.name).toEqual(finished(picture, main));
        // It takes a while, but nobody has to wait for it.
        expect(seconds, picture.name).toBeGreaterThan(1.8);
        expect(seconds, picture.name).toBeLessThan(6.5);
        // He begins with what is the closest to him, in his color.
        const [first] = dabs;
        expect(first!.color).toBe(main);
        const inColor = dabs.filter(({ color }) => color === main);
        const near = inColor.map(({ x }) => (from < 0 ? x : -x));
        expect(from < 0 ? first!.x : -first!.x).toBe(Math.min(...near));
      }
    }
  });

  it('goes from one dab to the next without a jump', () => {
    for (const picture of PICTURES) {
      const strokes = strokesFor(picture, colorsFor(picture)[0]!, -1);
      let last = brushAt(strokes, 0);
      for (let time = 0; time < strokes.seconds + 0.5; time += 1 / 60) {
        const brush = brushAt(strokes, time);
        expect(Math.hypot(brush.x - last.x, brush.y - last.y), picture.name).toBeLessThan(1.7);
        // It gets another color only while it is away from the wall.
        if (brush.color !== last.color) expect(brush.loads, picture.name).toBeGreaterThan(0.8);
        last = brush;
      }
    }
  });
});

describe('The wall', () => {
  const random = steadyRandom(3);
  const strokes = { columns: 11, rows: 10 };
  const spot = { left: 20, top: 30, square: 5 };

  it('keeps his pictures for a while, but not too many', () => {
    const paper = createPaper(random);
    paper.fit(800, 200);
    for (let i = 0; i < 8; i++) {
      const picture = paper.start({ ...spot, left: 20 + i * 70 }, strokes);
      picture.squares.fill('#ff0000');
      for (let time = 0; time < 5; time += 0.1) paper.step(0.1);
      paper.finish(picture);
      expect(paper.pictures).toContain(picture);
      expect(paper.pictures.length).toBeLessThanOrEqual(6);
    }
    for (let time = 0; time < 60; time += 0.1) paper.step(0.1);
    expect(paper.pictures.length).toBeGreaterThan(3);
    for (let time = 0; time < 60; time += 0.1) paper.step(0.1);
    expect(paper.pictures).toEqual([]);
  });

  it('forgets about the ones that he hasn’t begun with', () => {
    const paper = createPaper(random);
    const picture = paper.start(spot, strokes);
    paper.finish(picture);
    paper.step(1.5);
    expect(paper.pictures).toEqual([]);
  });

  it('is empty again when it gets another size', () => {
    const paper = createPaper(random);
    paper.fit(800, 200);
    const picture = paper.start(spot, strokes);
    paper.fit(800, 200);
    expect(paper.pictures).toEqual([picture]);
    paper.fit(700, 200);
    expect(paper.pictures).toEqual([]);
  });

  it('only gets drawn when something on it has changed', () => {
    const nothing = new Proxy({} as CanvasRenderingContext2D, { get: () => () => undefined });
    const paper = createPaper(random);
    paper.fit(800, 200);
    expect(paper.draw(nothing)).toBe(true);
    paper.step(0.1);
    expect(paper.draw(nothing)).toBe(false);
    paper.splash({ x: 50, y: 100 }, '#00ff00', 5);
    paper.step(0.1);
    expect(paper.draw(nothing)).toBe(true);
    // They land, and dry.
    for (let time = 0; time < 9; time += 0.1) paper.step(0.1);
    expect(paper.draw(nothing)).toBe(true);
    paper.step(0.1);
    expect(paper.draw(nothing)).toBe(false);
  });
});

/** Him at the bottom of the page in MS Paint. */
function inPaint(seed: number) {
  const place = studio(steadyRandom(seed + 100));
  const visit = onDuty(seed, place.floors);
  Object.assign(visit.world, { studio: place.studio, findTarget: null, quiet: true });
  const { paper } = place.studio;
  const run = (seconds: number, each: () => void = () => undefined) =>
    visit.run(seconds, () => {
      paper.step(1 / 60);
      each();
    });
  return { ...visit, ...place, paper, run };
}

describe('Dan in MS Paint', () => {
  it('paints whole pictures, each of them on an empty spot', () => {
    let pictures = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const { dan, paper, run } = inPaint(seed);
      let before: Doing = dan.doing;
      let now: Painted | null = null;
      run(150, () => {
        const { doing } = dan;
        now = paper.pictures.find(({ age }) => age === null) ?? now;
        if (before === 'paint' && doing === 'look') {
          const { squares, columns, rows, left, top, square } = now!;
          const main = PAINT_COLORS.filter((color) => squares.includes(color));
          const known = picturesFor('everyday', 1).some((picture) =>
            main.some((color) => finished(picture, color).join() === squares.join()),
          );
          expect(known).toBe(true);
          pictures++;
          for (const other of paper.pictures) {
            if (other === now) continue;
            const apart =
              left >= other.left + other.columns * other.square ||
              other.left >= left + columns * square ||
              top >= other.top + other.rows * other.square ||
              other.top >= top + rows * square;
            expect(apart || (other.age ?? 0) > 90).toBe(true);
          }
        }
        before = doing;
      });
    }
    expect(pictures).toBeGreaterThan(16);
  });

  it('has the tip of his brush on what he paints, in a hand that can get there', () => {
    const outfit = OUTFITS.everyday;
    let [paints, last] = [0, null as number[][] | null];
    for (let seed = 1; seed <= 6; seed++) {
      const { dan, paper, run } = inPaint(seed);
      run(90, () => {
        const { doing, size, x, y } = dan;
        if (!['paint', 'dip'].includes(doing)) {
          last = null;
          return;
        }
        const arms = armsOf(drawn(dan, outfit), outfit);
        expect(arms).toHaveLength(2);
        for (const [shoulder, elbow, hand] of arms) {
          const long =
            Math.hypot(elbow![0]! - shoulder![0]!, elbow![1]! - shoulder![1]!) +
            Math.hypot(hand![0]! - elbow![0]!, hand![1]! - elbow![1]!);
          expect(long).toBeLessThan(ARM + SHRUG + 1);
        }
        const hands = arms.map(([, , hand]) => hand!);
        // Quick, but never all at once.
        hands.forEach(([hx, hy], index) => {
          const [bx, by] = last?.[index] ?? [hx!, hy!];
          expect(Math.hypot(hx! - bx!, hy! - by!)).toBeLessThan(6.5);
        });
        last = hands;
        const picture = paper.pictures.find(({ age }) => age === null);
        if (doing !== 'paint' || !picture) return;
        paints++;
        // Next to it, not in front of it.
        const [left, right] = [picture.left, picture.left + picture.columns * picture.square];
        expect(Math.max(left - x, x - right)).toBeGreaterThan(8 * size);
        expect(Math.max(left - x, x - right)).toBeLessThan(20 * size);
        expect(y - 556 - picture.top).toBeLessThan(110 * size);
      });
    }
    expect(paints).toBeGreaterThan(1500);
  });

  it('paints with the color that someone presses, and soon', () => {
    for (const [index, color] of PAINT_COLORS.entries()) {
      const { dan, paper, run, press, world } = inPaint(20 + index);
      run(12);
      // With what he is painting right now, he finishes first.
      const before = new Set(paper.pictures);
      press(color);
      let waited = 0;
      let painted: Painted | undefined;
      run(45, () => {
        if (!painted?.age) waited += 1 / 60;
        painted ??= paper.pictures.find((one) => !before.has(one) && one.squares.some(Boolean));
      });
      expect(world.studio!.pick, color).toBeNull();
      expect(painted!.squares, color).toContain(color);
      expect(waited, color).toBeLessThan(26);
      expect(dan.painting && dan.doing === 'away').toBe(false);
    }
  });

  it('leaves drops and prints of what he has stepped in', () => {
    const { dan, paper, run, studio: place } = inPaint(4);
    const printed = new Set<PaintColor>();
    let beside = 0;
    const { print } = paper;
    paper.print = (at, wide, color) => {
      printed.add(color);
      if (at.y + 556 < 740) beside++;
      print.call(paper, at, wide, color);
    };
    run(240);
    expect(printed.size).toBeGreaterThan(6);
    // Also up on the words, where there is no paint.
    expect(beside).toBeGreaterThan(5);
    expect(place.colors.row.pieces).toHaveLength(12);
    expect(dan.doing).not.toBe('fall');
  });

  it('puts his brush away when the colors are gone', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { dan, run, world, paper } = inPaint(seed);
      let gone = false;
      run(120, () => {
        if (gone) {
          expect(dan.painting).toBe(false);
          expect(['dip', 'paint']).not.toContain(dan.doing);
        } else if (dan.painting && dan.doing === 'paint') {
          gone = true;
          // Another theme.
          world.studio = null;
          world.floors = world.floors.filter(({ row }) => row.pieces.length !== 12);
          paper.clear();
        }
      });
      expect(gone).toBe(true);
    }
  });

  it('only paints where there are colors', () => {
    const { dan, run } = onDuty(5);
    run(240, () => expect(dan.painting).toBe(false));
  });
});
