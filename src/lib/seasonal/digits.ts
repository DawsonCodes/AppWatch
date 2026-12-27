/** The shape of a number or a word, for whatever forms it in the sky (see fireworks.ts, party.ts and bats.ts). */

/** Where the digits go: next to each other, each in a box that is `cell` wide. */
export interface NumberBox {
  x: number;
  cell: number;
  /** How far down their middle is. */
  middle: number;
}

/** A digit in its box, which is a bit higher than it is. */
export interface Digit {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Whether a spot on the page is part of it. */
  has(x: number, y: number): boolean;
}

/** How much higher than wide the box of a digit is. */
const HIGH = 1.5;
/** More solid than this is part of it. */
const SOLID = 110;

/** Every digit of a number, or letter of a word, the way that this font draws it. */
export function digitsOf(
  number: number | string,
  { x, cell, middle }: NumberBox,
  font: string,
): Digit[] {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  const size = cell * HIGH;
  const [width, height] = [Math.ceil(cell), Math.ceil(size)];
  Object.assign(canvas, { width, height });
  return [...String(number)].map((digit, index) => {
    ctx.clearRect(0, 0, width, height);
    ctx.font = `800 ${size}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(digit, cell / 2, size / 2, cell);
    const { data } = ctx.getImageData(0, 0, width, height);
    const [left, top] = [x + index * cell, middle - size / 2];
    return {
      ...{ left, top, width, height },
      has(atX, atY) {
        const [across, down] = [Math.floor(atX - left), Math.floor(atY - top)];
        if (across < 0 || down < 0 || across >= width || down >= height) return false;
        return data[(down * width + across) * 4 + 3]! > SOLID;
      },
    };
  });
}

const SHOWN_KEY = 'appwatch:fireworks-shown:v1';
let lastShown = '';

/** Whether this visit hasn't had this number or word yet. Reloading doesn't bring it back. */
export function isFirstShowing(number: string): boolean {
  if (lastShown === number) return false;
  lastShown = number;
  try {
    if (sessionStorage.getItem(SHOWN_KEY) === number) return false;
    sessionStorage.setItem(SHOWN_KEY, number);
  } catch {
    // Without storage, it shows again after a reload.
  }
  return true;
}
