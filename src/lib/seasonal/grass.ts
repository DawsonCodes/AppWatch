/**
 * The grass that grows on top of cards and boxes at Easter, with a few flowers in it
 * and room for an egg (see EggHunt.tsx). No two patches are the same, but each is
 * the same again at its place.
 */

export interface Flower {
  kind: 'tulip' | 'crocus' | 'daffodil' | 'daisy';
  color: string;
  /** Where it grows, how high, and how far to the side its head is. */
  x: number;
  high: number;
  lean: number;
}

/** One of them, in px. What is above the ground has a negative y. */
export interface Patch {
  wide: number;
  high: number;
  /** The blades behind the egg, and the ones in front of it. */
  back: string;
  front: string;
  flowers: readonly Flower[];
  /** Where an egg lies in it, how much of it is out of sight, and how it is turned, in degrees. */
  egg: { x: number; deep: number; angle: number };
}

const TULIPS = ['#ff5f7e', '#ff9640', '#ffd143', '#ff8ac6', '#ffffff'];
const CROCUSES = ['#a273ff', '#7d6bff', '#ffc843'];
const KINDS: readonly Flower['kind'][] = ['tulip', 'tulip', 'daffodil', 'daisy', 'crocus'];
/** The head of a flower, above its stem. */
const HEAD = 6.5;

/** Random numbers that are the same every time for the same text. */
export function randomFor(text: string): () => number {
  let state = 2166136261;
  for (const char of text) state = Math.imul(state ^ char.codePointAt(0)!, 16777619) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** One blade from the ground up to its tip, which hangs `lean` to the side. */
function blade(x: number, wide: number, high: number, lean: number): string {
  const [left, right] = [x - wide / 2, x + wide / 2];
  const at = (...spots: number[]) => spots.map((value) => value.toFixed(1)).join(' ');
  return (
    `M${at(left, 0)}Q${at(left + lean * 0.1, -high * 0.6, x + lean, -high)}` +
    `Q${at(right + lean * 0.25, -high * 0.5, right, 0)}Z`
  );
}

/** Lets a patch of this size grow. It is higher in the middle, and leans out at its ends. */
export function grow(random: () => number, wide: number, high: number): Patch {
  const between = (low: number, high: number) => low + random() * (high - low);
  const oneOf = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
  const blades = (count: number, least: number, most: number) =>
    Array.from({ length: count }, (_, i) => {
      const x = 3 + ((wide - 6) * (i + between(0.15, 0.85))) / count;
      const side = (2 * x) / wide - 1;
      const tall = (least + (most - least) * (1 - side ** 2)) * between(0.7, 1.15);
      return blade(x, between(2.6, 3.8), tall, side * 4 + between(-2.6, 2.6));
    }).join('');

  const back = blades(Math.round(wide / 4.6), high * 0.25, high * 0.6);
  const front = blades(Math.round(wide / 4), 3, 7);
  // Not in front of the egg, which lies about in the middle.
  const middle = wide / 2 + between(-5, 5);
  const room = wide / 2 - 15;
  const count = Math.max(2, Math.round(wide / 24));
  const flowers = Array.from({ length: count }, (_, i): Flower => {
    const part = (i + between(0.2, 0.8)) / count;
    const x = part < 0.5 ? 5 + room * 2 * part : wide - 5 - room * 2 * (1 - part);
    const kind = oneOf(KINDS);
    return {
      ...{ kind, x, high: between(0.6, 1) * (high - HEAD), lean: between(-3, 3) },
      color: oneOf(kind === 'crocus' ? CROCUSES : TULIPS),
    };
  });
  const egg = { x: middle, deep: between(4, 9), angle: between(-16, 16) };
  return { wide, high, back, front, flowers, egg };
}
