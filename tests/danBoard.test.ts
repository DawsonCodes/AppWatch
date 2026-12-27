import { describe, expect, it } from 'vitest';
import { createBoard, type Home, type Ride } from '../src/lib/seasonal/danBoard.ts';
import { BROOM } from '../src/lib/seasonal/danBroom.ts';
import { CARROT } from '../src/lib/seasonal/danEggs.ts';
import { BARREL } from '../src/lib/seasonal/danLooks.ts';

const VIEW = { top: 0, bottom: 800 };
const TICK = 1 / 60;
const LONG: Record<Ride, number> = { launcher: BARREL, carrot: CARROT, broom: BROOM };

/** Its two ends: the lower one when it stands, and the other. */
function endsOf(kind: Ride, { x, y, lean, size }: ReturnType<typeof createBoard>['at']) {
  const long = LONG[kind] * size;
  return [
    { x, y },
    { x: x + Math.sin(lean) * long, y: y - Math.cos(lean) * long },
  ] as const;
}

describe.each(['launcher', 'carrot', 'broom'] as const)('The %s that Dan rides on', (kind) => {
  const home = (): Home => ({ x: 100, y: 130, size: 0.94, press: () => {} });

  it.each([1, -1])('comes to him wherever he is, and turns around above the ground (%i)', (way) => {
    // On the title next to it, on the search bar, on a card far down, and above all of that.
    for (const [x, floor] of [
      ...[[160, 130] as const, [60, 130] as const, [520, 180] as const, [700, 340] as const],
      ...[[1180, 620] as const, [420, 95] as const],
    ]) {
      const board = createBoard(kind);
      const size = 0.94;
      const him = { x: x + way * 20, y: floor - board.hovers * size, size };
      for (let i = 0; i < 30; i++) board.step(TICK, home(), him, VIEW);
      board.come(way, him, VIEW);
      let [time, last, quickest] = [0, { ...board.at }, 0];
      const middleOf = () => {
        const [a, b] = endsOf(kind, board.at);
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      };
      while (!board.ready && time < 5) {
        board.step(TICK, home(), him, VIEW);
        time += TICK;
        const spun = Math.abs(Math.sin((board.at.lean - last.lean) / 2)) * 2;
        quickest = Math.max(quickest, spun);
        last = { ...board.at };
        const { x: near, y: high } = middleOf();
        // On its last bit of the way, coming from above, and not when it pulls itself out.
        if (Math.hypot(near - him.x, high - him.y) > 45 || high > floor) continue;
        if (board.ground !== null) continue;
        for (const end of endsOf(kind, board.at)) expect(end.y).toBeLessThan(floor + 1.5);
      }
      expect(board.ready).toBe(true);
      expect(time).toBeLessThan(3);
      // It never flips over from one moment to the next.
      expect(quickest).toBeLessThan(0.5);
      for (let i = 0; i < 40; i++) board.step(TICK, home(), him, VIEW);
      // Flat, and that much above the ground.
      const middle = middleOf();
      expect(Math.abs(middle.x - him.x)).toBeLessThan(0.5);
      expect(Math.abs(middle.y - him.y)).toBeLessThan(1.5);
      expect(Math.sin(board.at.lean) * way).toBeGreaterThan(0.98);
    }
  });

  it('goes back up again by itself, and stays there', () => {
    const board = createBoard(kind);
    const him = { x: 600, y: 480, size: 0.94 };
    for (let i = 0; i < 30; i++) board.step(TICK, home(), him, VIEW);
    const before = { ...board.at };
    board.come(1, him, VIEW);
    for (let i = 0; i < 200; i++) board.step(TICK, home(), him, VIEW);
    expect(board.ready).toBe(true);
    board.leave();
    for (let i = 0; i < 400; i++) board.step(TICK, home(), him, VIEW);
    expect(Math.hypot(board.at.x - before.x, board.at.y - before.y)).toBeLessThan(1);
    expect(board.at.power).toBe(0);
  });

  it('can be on his back, and is ready to go as soon as he takes it off', () => {
    const board = createBoard(kind);
    const him = { x: 600, y: 480, size: 0.94 };
    const run = (times: number) => {
      for (let i = 0; i < times; i++) board.step(TICK, home(), him, VIEW);
    };
    board.wear();
    run(30);
    // Nobody sees it anywhere else, and it doesn't leave by itself.
    expect(board.out).toBe(false);
    board.leave();
    run(120);
    expect(board.out || board.ready).toBe(false);

    board.offer(-1, him);
    expect(board.out && board.ready).toBe(true);
    const [a, b] = endsOf(kind, board.at);
    expect((a.x + b.x) / 2).toBeCloseTo(him.x);
    expect((a.y + b.y) / 2).toBeCloseTo(him.y);
    expect(Math.sin(board.at.lean)).toBeLessThan(-0.98);

    // After the ride it waits next to him, until it is on his back again.
    board.carry({ x: 300, y: 250 }, 0.1, him.size);
    run(5);
    const before = { ...board.at };
    board.stay();
    Object.assign(him, { x: 300, y: 250 + board.thick * him.size });
    run(1);
    expect(Math.hypot(board.at.x - before.x, board.at.y - before.y)).toBeLessThan(5);
    run(200);
    expect(board.ready).toBe(true);
    board.wear();
    expect(board.out).toBe(false);
    expect(board.at.power).toBe(0);
  });
});
