/** What the bats of Halloween look like: behind the page, in front of it, and around Dan. */

type Ctx = CanvasRenderingContext2D;

export interface BatTint {
  /** Its wings and its body, and its eyes, if it is big enough for some. */
  color: string;
  eyes: string;
}

/** How wide it is when its wings are out: everything below is in this unit. */
export const BAT_WIDE = 26;

/**
 * A bat around (0, 0), turned to us. Its wings are up at 1 and down at -1. Their tips are a bit
 * behind that (`tips`), as there is nothing stiff in them.
 */
export function drawBat(ctx: Ctx, wings: number, tips: number, { color, eyes }: BatTint): void {
  ctx.fillStyle = color;
  const half = 13 - 2.4 * Math.max(0, -wings) - 1.2 * Math.max(0, wings);
  const [wrist, tip] = [
    { x: 5.9, y: -2.6 - 4.4 * wings },
    { x: half, y: -0.4 - 5.6 * tips },
  ];
  // They push it up on their way down.
  const up = -1.2 * wings;
  for (const side of [-1, 1]) {
    const at = (x: number, y: number) => [x * side, y] as const;
    ctx.beginPath();
    ctx.moveTo(...at(0.6, up - 2.2));
    ctx.quadraticCurveTo(...at(3, wrist.y + 0.2), ...at(wrist.x, wrist.y));
    ctx.quadraticCurveTo(...at(wrist.x + 3.8, wrist.y - 0.4), ...at(tip.x, tip.y));
    // The edge of the skin between its fingers.
    const [first, second] = [
      at(mix(wrist.x, tip.x, 0.36), mix(up + 3.6, tip.y + 2.6, 0.56)),
      at(3.7, up + 3.4 - 0.9 * wings),
    ];
    ctx.quadraticCurveTo(...at(tip.x - 1.9, tip.y + 1.4), ...first);
    ctx.quadraticCurveTo(...at(wrist.x + 0.2, mix(up, tip.y, 0.3) + 1.2), ...second);
    ctx.quadraticCurveTo(...at(2.6, up + 1.7), ...at(0, up + 3.2));
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, up + 0.6, 2.2, 3.7, 0, 0, Math.PI * 2);
  ctx.arc(0, up - 3, 2.3, 0, Math.PI * 2);
  for (const side of [-1, 1]) {
    ctx.moveTo(side * 0.3, up - 4.6);
    ctx.lineTo(side * 2.2, up - 7.4);
    ctx.lineTo(side * 2.3, up - 3.4);
  }
  ctx.fill();
  ctx.fillStyle = eyes;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * 0.95, up - 3.2, 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
}

const mix = (from: number, to: number, part: number) => from + (to - from) * part;

/** So many steps from one beat of its wings to the next. */
const STEPS = 14;
/** Bigger than they are ever drawn, but not by much. */
const SPRITE = 72;

export interface BatPainter {
  /** One that is `size` wide, turned by `angle`. Its wings are at this `beat`: every whole one they are the same. */
  draw(
    ctx: Ctx,
    tint: BatTint,
    x: number,
    y: number,
    size: number,
    beat: number,
    angle: number,
  ): void;
}

/** Hundreds of them are drawn at once, so each is a picture that was drawn before. */
export function createBatPainter(pixels: boolean): BatPainter {
  const sprites = new Map<string, HTMLCanvasElement>();
  function spriteFor(tint: BatTint, wide: number, step: number): HTMLCanvasElement {
    const key = `${tint.color}|${wide}|${step}`;
    let sprite = sprites.get(key);
    if (sprite) return sprite;
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = wide;
    const ctx = sprite.getContext('2d', { willReadFrequently: pixels });
    if (ctx) {
      const angle = (step / STEPS) * Math.PI * 2;
      ctx.translate(wide / 2, wide / 2);
      ctx.scale(wide / BAT_WIDE / 1.12, wide / BAT_WIDE / 1.12);
      drawBat(ctx, Math.sin(angle), Math.sin(angle - 0.75), tint);
      if (pixels) harden(ctx, wide);
    }
    sprites.set(key, sprite);
    return sprite;
  }
  return {
    draw(ctx, tint, x, y, size, beat, angle) {
      const step = ((Math.round(beat * STEPS) % STEPS) + STEPS) % STEPS;
      const box = size * 1.12;
      if (pixels) {
        // It is as big as its pixels are, and they are never turned.
        const wide = Math.max(6, Math.round(box / 2) * 2);
        ctx.drawImage(
          spriteFor(tint, wide, step),
          Math.round(x - wide / 2),
          Math.round(y - wide / 2),
        );
        return;
      }
      ctx.save();
      ctx.translate(x, y);
      if (angle !== 0) ctx.rotate(angle);
      ctx.drawImage(spriteFor(tint, SPRITE, step), -box / 2, -box / 2, box, box);
      ctx.restore();
    },
  };
}

/** Every pixel is either there or not. */
function harden(ctx: Ctx, wide: number): void {
  const image = ctx.getImageData(0, 0, wide, wide);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i]! > 95 ? 255 : 0;
  ctx.putImageData(image, 0, 0);
}
