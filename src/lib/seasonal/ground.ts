/**
 * What Dan walks on (see dan.ts): the letters of a title, the cards, the search
 * box and so on. Each of these pieces is on its own spring. It gives way under
 * his feet, tips towards the side he is on, and bounces when he jumps on it.
 */

/** How far a piece has given way right now, and how fast it is moving. */
export interface Give {
  /** How far it is pushed down, or up if below 0, in px. */
  offset: number;
  speed: number;
  /** How far its right end is lower than its middle, in px. */
  lean: number;
  leanSpeed: number;
  /** What is on it until the next step, and how far to the right of its middle. */
  weight: number;
  pull: number;
}

export interface Piece {
  /** What it is on the page, so that it is still the same one after the page has changed. */
  key: unknown;
  left: number;
  right: number;
  /** The top of its shape when nobody is standing on it. */
  top: number;
  give: Give;
}

/** How a kind of piece reacts. */
export interface Feel {
  stiffness: number;
  damping: number;
  /** How far it goes down with all of his weight on it, and how far it can go. */
  gives: number;
  lowest: number;
  highest: number;
  /** Pieces this close to his foot are pulled along. */
  reach: number;
  /** How far an end goes down when he stands on it. */
  tips: number;
}

export const FEELS = {
  letters: { stiffness: 330, damping: 10, gives: 5, lowest: 9, highest: -6, reach: 15, tips: 0 },
  tiles: { stiffness: 260, damping: 11, gives: 2.2, lowest: 9, highest: -4, reach: 3, tips: 2.4 },
  // They stand on something, so they don't go down, but get shorter.
  columns: { stiffness: 300, damping: 9, gives: 3, lowest: 10, highest: -5, reach: 3, tips: 0 },
  // The colors at the bottom of the page in MS Paint, like the keys of a piano.
  keys: { stiffness: 420, damping: 15, gives: 1.4, lowest: 2.7, highest: -2, reach: 2, tips: 0.6 },
  solid: { stiffness: 0, damping: 0, gives: 0, lowest: 0, highest: 0, reach: 1, tips: 0 },
} satisfies Record<string, Feel>;

/** Ground that isn't flat, or that gives way. */
export interface Ground {
  /** Where its surface is, there and now. */
  heightAt(x: number): number;
  /** Put weight on it until its next step: 1 is all of his, standing still. */
  press(x: number, weight: number): void;
}

export interface Row extends Ground {
  readonly pieces: readonly Piece[];
  /** Move the pieces on. Gives false once they are all at rest. */
  step(seconds: number): boolean;
}

export const atRest = (): Give => ({
  offset: 0,
  speed: 0,
  lean: 0,
  leanSpeed: 0,
  weight: 0,
  pull: 0,
});

const awayFrom = ({ left, right }: Piece, x: number) => Math.max(left - x, x - right, 0);
/** From -1 at the left end of a piece to 1 at its right end. */
const across = ({ left, right }: Piece, x: number) =>
  Math.max(-1, Math.min(1, ((x - left) / Math.max(1, right - left)) * 2 - 1));

export function nearestPiece(pieces: readonly Piece[], x: number): Piece | undefined {
  let [nearest, distance]: [Piece | undefined, number] = [undefined, Infinity];
  for (const piece of pieces) {
    const away = awayFrom(piece, x);
    if (away < distance) [nearest, distance] = [piece, away];
  }
  return nearest;
}

/** Pieces side by side. `size` is how big he is on them, and so how heavy. */
export function createRow(pieces: readonly Piece[], feel: Feel, size = 1): Row {
  const reach = feel.reach * size;

  return {
    pieces,

    heightAt(x) {
      const piece = nearestPiece(pieces, x);
      return piece ? piece.top + piece.give.offset + piece.give.lean * across(piece, x) : 0;
    },

    press(x, weight) {
      for (const piece of pieces) {
        const away = awayFrom(piece, x);
        if (away >= reach) continue;
        const share = weight * (1 - away / reach) ** 2;
        piece.give.weight += share;
        piece.give.pull += share * across(piece, x);
      }
    },

    step(seconds) {
      const { stiffness, damping, gives, tips } = feel;
      let moving = false;
      for (const { give } of pieces) {
        const still = Math.abs(give.speed) + Math.abs(give.leanSpeed) < 0.05;
        const level = Math.abs(give.offset) + Math.abs(give.lean) < 0.01;
        if (still && level && give.weight === 0) {
          Object.assign(give, atRest());
          continue;
        }
        moving = true;
        const push = (give.weight * gives * size - give.offset) * stiffness;
        give.speed += (push - damping * give.speed) * seconds;
        const next = give.offset + give.speed * seconds;
        give.offset = Math.min(feel.lowest * size, Math.max(feel.highest * size, next));
        if (give.offset !== next) give.speed = 0;
        const turn = (give.pull * tips * size - give.lean) * stiffness;
        give.leanSpeed += (turn - damping * give.leanSpeed) * seconds;
        const most = tips * 2 * size;
        give.lean = Math.min(most, Math.max(-most, give.lean + give.leanSpeed * seconds));
        give.weight = 0;
        give.pull = 0;
      }
      return moving;
    },
  };
}
