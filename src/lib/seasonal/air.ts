/**
 * The air behind the page: a wind that wanders from side to side, gusts along the
 * ground, and what a moving pointer stirs up. It carries the snow (see snow.ts) and
 * the leaves (see leaves.ts).
 */

/** Air set moving by the pointer. It stays where it was made and dies down. */
export interface Breeze {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 1 when fresh, down to 0. */
  strength: number;
}

/** What moves things besides falling. Speeds are in px per second. */
export interface Air {
  wind: number;
  breezes: Breeze[];
  /** Where the pointer last left a breeze, and how many ms ago. */
  x: number;
  y: number;
  ms: number;
}

export const stillAir = (wind = 4): Air => ({ wind, breezes: [], x: 0, y: 0, ms: 0 });

/** A breeze: how far it reaches, its top speed, and how many seconds it lasts. */
const BREEZE_REACH = 280;
const BREEZE_MAX = 170;
const BREEZE_LASTS_S = 1.6;
/** The pointer leaves a new breeze each time it has moved this far. */
const BREEZE_SPACING = 24;
const MAX_BREEZES = 24;
/** A pointer that paused this long starts a new breeze. */
export const BREEZE_PAUSE_MS = 120;

/** A light wind that slowly changes strength and direction. */
export function windAt(seconds: number): number {
  return 3 + 9 * Math.sin(seconds / 7) + 5 * Math.sin(seconds / 17 + 2);
}

/** Short gusts along the ground, blowing the way the wind does, with lulls between. */
export function gustAt(seconds: number): number {
  const swell = Math.max(0, Math.sin(seconds * 0.8) + 0.6 * Math.sin(seconds * 0.31 + 1));
  return Math.sign(windAt(seconds)) * swell * 55;
}

/** The pointer moved to (x, y), `ms` after it last moved. */
export function stirAir(air: Air, x: number, y: number, ms: number): void {
  const [dx, dy] = [x - air.x, y - air.y];
  const moved = Math.hypot(dx, dy);
  const paused = ms > BREEZE_PAUSE_MS;
  air.ms += ms;
  if (!paused && moved < BREEZE_SPACING) return;
  // A slow sweep already carries snow along; a fast one a bit more.
  const speed = Math.min(BREEZE_MAX, 70 + (moved / Math.max(air.ms, 8)) * 60);
  air.x = x;
  air.y = y;
  air.ms = 0;
  if (paused) return;
  const [vx, vy] = [(dx / moved) * speed, (dy / moved) * speed];
  air.breezes.push({ x, y, vx, vy, strength: 1 });
  if (air.breezes.length > MAX_BREEZES) air.breezes.shift();
}

export function calmAir(air: Air, seconds: number): void {
  for (const breeze of air.breezes) breeze.strength -= seconds / BREEZE_LASTS_S;
  air.breezes = air.breezes.filter((breeze) => breeze.strength > 0);
}

/** How the breezes blow at a spot: their average, weighted by how near and fresh they are. */
export function breezeAt(breezes: readonly Breeze[], x: number, y: number): [number, number] {
  let [vx, vy, total, strongest] = [0, 0, 0, 0];
  for (const breeze of breezes) {
    const away = ((breeze.x - x) ** 2 + (breeze.y - y) ** 2) / BREEZE_REACH ** 2;
    if (away >= 1) continue;
    const weight = (1 - away) ** 2 * breeze.strength;
    vx += breeze.vx * weight;
    vy += breeze.vy * weight;
    total += weight;
    strongest = Math.max(strongest, weight);
  }
  return total > 0 ? [(vx / total) * strongest, (vy / total) * strongest] : [0, 0];
}
