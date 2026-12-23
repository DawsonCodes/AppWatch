/**
 * Falling snow on a canvas behind the page: plain white dots. Flakes are just
 * numbers moved a little each frame and drawn from one small pre-rendered
 * dot, so a full screen of snow costs next to nothing. Nothing runs while the tab is
 * hidden or the snow is off.
 */

export interface Flake {
  x: number;
  y: number;
  /** 0 (far: small, slow, faint) to 1 (near: large, fast, bright). */
  depth: number;
  /** Position in its side-to-side sway, in radians. */
  phase: number;
  /** Sway speed, in radians per second. */
  swaySpeed: number;
}

/** One flake per this many square pixels, up to MAX_FLAKES. */
const AREA_PER_FLAKE = 8500;
const MAX_FLAKES = 190;
const MIN_FLAKES = 36;
/** Flakes leave and re-enter this far outside the edges, so none pop in. */
const MARGIN = 16;
/** After a pause (hidden tab, slow frame) the snow continues, not jumps. */
const MAX_STEP_S = 0.05;
const FADE_OUT_MS = 450;

export function flakeCount(width: number, height: number): number {
  return Math.round(Math.min(MAX_FLAKES, Math.max(MIN_FLAKES, (width * height) / AREA_PER_FLAKE)));
}

export function makeFlake(
  width: number,
  height: number,
  random: () => number = Math.random,
): Flake {
  return {
    x: random() * width,
    y: random() * height,
    // Squared, so most flakes are far away and only a few are close.
    depth: random() ** 2,
    phase: random() * Math.PI * 2,
    swaySpeed: 0.4 + random() * 0.8,
  };
}

/** Move a flake forward by `seconds`, wrapping around the edges. */
export function stepFlake(flake: Flake, seconds: number, width: number, height: number): void {
  flake.phase += flake.swaySpeed * seconds;
  flake.y += (16 + flake.depth * 40) * seconds;
  flake.x += (4 + Math.sin(flake.phase) * (7 + flake.depth * 13)) * seconds;
  if (flake.y > height + MARGIN) flake.y -= height + MARGIN * 2;
  if (flake.x > width + MARGIN) flake.x -= width + MARGIN * 2;
  else if (flake.x < -MARGIN) flake.x += width + MARGIN * 2;
}

const DOT_PX = 48;

/** A soft round dot, with a faint edge where white alone wouldn't show (Light). */
function dotSprite(color: string, edge: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = DOT_PX;
  canvas.height = DOT_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const center = DOT_PX / 2;
  if (edge) {
    ctx.shadowColor = edge;
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(center, center, center - 8, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

export interface SnowScene {
  /** Start (or keep) snowing, or stop after the fade-out. */
  setActive(on: boolean): void;
  /** Re-read the theme's snow color and style. */
  refreshTheme(): void;
  destroy(): void;
}

export function createSnowScene(canvas: HTMLCanvasElement): SnowScene | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let width = 0;
  let height = 0;
  let flakes: Flake[] = [];
  let dot: HTMLCanvasElement | null = null;
  let color = '#fff';
  /** MS Paint draws hard square pixels instead of soft dots. */
  let pixels = false;
  let active = false;
  let frame = 0;
  let last = 0;
  let stopTimer: ReturnType<typeof setTimeout> | undefined;

  function draw(): void {
    ctx!.clearRect(0, 0, width, height);
    ctx!.fillStyle = color;
    for (const { x, y, depth } of flakes) {
      // Bright enough to see, faint enough to read text over.
      ctx!.globalAlpha = 0.4 + depth * 0.4;
      if (pixels) {
        const size = 2 + Math.round(depth * 3);
        ctx!.fillRect(Math.round(x), Math.round(y), size, size);
      } else if (dot) {
        const size = 3 + depth * 6;
        ctx!.drawImage(dot, x - size / 2, y - size / 2, size, size);
      }
    }
    ctx!.globalAlpha = 1;
  }

  function refreshTheme(): void {
    const style = getComputedStyle(canvas);
    color = style.color || '#fff';
    pixels = document.documentElement.getAttribute('data-theme') === 'ms-paint';
    dot = pixels ? null : dotSprite(color, style.getPropertyValue('--snow-edge').trim());
    if (frame) draw();
  }

  function resize(): void {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    if (nextWidth === 0 || nextHeight === 0) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pxWidth = Math.round(nextWidth * ratio);
    const pxHeight = Math.round(nextHeight * ratio);
    if (canvas.width === pxWidth && canvas.height === pxHeight && flakes.length > 0) return;
    // Keep the flakes where they are, relative to the new size.
    if (width > 0 && height > 0) {
      for (const flake of flakes) {
        flake.x *= nextWidth / width;
        flake.y *= nextHeight / height;
      }
    }
    width = nextWidth;
    height = nextHeight;
    canvas.width = pxWidth;
    canvas.height = pxHeight;
    // Sizing a canvas resets its drawing state.
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx!.imageSmoothingQuality = 'high';
    const count = flakeCount(width, height);
    while (flakes.length < count) flakes.push(makeFlake(width, height));
    flakes = flakes.slice(0, count);
    if (frame) draw();
  }

  function tick(time: number): void {
    const seconds = Math.min(MAX_STEP_S, Math.max(0, (time - last) / 1000));
    last = time;
    for (const flake of flakes) stepFlake(flake, seconds, width, height);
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

  const onVisibility = () => {
    if (document.hidden) halt();
    else if (active) run();
  };
  document.addEventListener('visibilitychange', onVisibility);
  const onResize = () => {
    if (active) resize();
  };
  window.addEventListener('resize', onResize);

  refreshTheme();

  return {
    setActive(on) {
      active = on;
      clearTimeout(stopTimer);
      if (on) {
        run();
        return;
      }
      // Keep falling while the canvas fades out (see .snow in motion.css).
      stopTimer = setTimeout(() => {
        halt();
        ctx.clearRect(0, 0, width, height);
      }, FADE_OUT_MS);
    },
    refreshTheme,
    destroy() {
      clearTimeout(stopTimer);
      halt();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    },
  };
}
