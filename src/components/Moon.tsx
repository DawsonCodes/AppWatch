import type { RefObject } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { litShape, moonAt, seesItFromTheSouth } from '../lib/seasonal/moon.ts';

/** Where its dark spots are: across, down, and how big they are. */
const SPOTS = [
  [-9, -11, 6.5],
  [4, -15, 4],
  [9, -3, 5.5],
  [-13, 5, 4.5],
  [0, 9, 7],
  [13, 12, 3],
] as const;

/** Some stars around it. */
const STARS = [
  [14, 22, 1.5],
  [38, 78, 1.1],
  [8, 56, 1],
  [112, 20, 1.2],
  [122, 70, 1.6],
  [92, 92, 1],
] as const;

/** Four points, and as thin as that between them. */
const starShape = (x: number, y: number, r: number) =>
  `M${x} ${y - 2 * r}Q${x} ${y} ${x + 2 * r} ${y}Q${x} ${y} ${x} ${y + 2 * r}Q${x} ${y} ${x - 2 * r} ${y}Q${x} ${y} ${x} ${y - 2 * r}Z`;

const FULL = { lit: 1, grows: true };

type Stage = 'away' | 'out' | 'sets';
const NEXT: Record<Stage, Stage> = { away: 'out', out: 'sets', sets: 'away' };
const between = (least: number, most: number, part: number) => least + (most - least) * part;
/** Nobody knows when it comes out. It may be right away, but it mostly takes some minutes. */
const LASTS_MS: Record<Stage, () => number> = {
  away: () => between(5_000, 9 * 60_000, Math.random() ** 2),
  out: () => between(75_000, 150_000, Math.random()),
  // As long as its animation takes.
  sets: () => 4_500,
};

/**
 * Tonight's moon. It is up in the corner now and then while Dan is out with his lantern, for
 * whoever happens to be there. `out` tells him about it. On Halloween (`haunted`) it is full, and
 * up all night. Purely decorative.
 */
export function Moon({ out, haunted = false }: { out: RefObject<boolean>; haunted?: boolean }) {
  const [stage, setStage] = useState<Stage>('away');
  useEffect(() => {
    out.current = stage === 'out';
    // On Halloween it comes out right away, and stays.
    const lasts = !haunted ? LASTS_MS[stage]() : stage === 'out' ? null : 1500;
    const timer = lasts === null ? undefined : setTimeout(() => setStage(NEXT[stage]), lasts);
    return () => {
      clearTimeout(timer);
      out.current = false;
    };
  }, [stage, out, haunted]);
  const away = stage === 'away';
  const shape = useMemo(
    () => (away ? '' : litShape(haunted ? FULL : moonAt(new Date()), 27)),
    [away, haunted],
  );
  if (away) return null;
  const turned = seesItFromTheSouth() ? 160 : -20;
  return (
    <svg
      class={`moon moon--${stage}${haunted ? ' moon--haunted' : ''}`}
      viewBox="0 0 130 100"
      aria-hidden="true"
    >
      {STARS.map(([x, y, r], i) => (
        <path
          key={x}
          class="moon__star"
          style={{ animationDelay: `${i * -1.3}s` }}
          d={starShape(x, y, r)}
        />
      ))}
      <g transform={`translate(66 50) rotate(${turned})`}>
        <circle class="moon__dark" r="27" />
        <clipPath id="moon-lit">
          <path d={shape} />
        </clipPath>
        <g clip-path="url(#moon-lit)">
          <circle class="moon__lit" r="27.5" />
          {SPOTS.map(([x, y, r]) => (
            <circle key={x} class="moon__spot" cx={x} cy={y} r={r} />
          ))}
        </g>
        <circle class="moon__edge" r="27" />
      </g>
    </svg>
  );
}
