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

/** As long as its animation takes. */
const SETS_MS = 4_500;

interface MoonProps {
  /** Whether it is night. */
  up: boolean;
  /** Whether the page has loaded, and it is known what is in its corner. It rises only then. */
  ready: boolean;
  haunted: boolean;
  /** Where it has to go to make way for the buttons in its corner. It glides there. */
  aside: 'left' | 'higher' | null;
}

/**
 * Tonight's moon, as full as the real one is, while Dan is out with his lantern. That is worked out
 * from the date. On Halloween (`haunted`) it is always full. Purely decorative.
 */
export function Moon({ up, ready, haunted, aside }: MoonProps) {
  const [shows, setShows] = useState(up && ready);
  useEffect(() => {
    if (up) return ready ? setShows(true) : undefined;
    const timer = setTimeout(() => setShows(false), SETS_MS);
    return () => clearTimeout(timer);
  }, [up, ready]);
  // Again every night, for a page that stays open.
  const shape = useMemo(() => litShape(haunted ? FULL : moonAt(new Date()), 27), [shows, haunted]);
  if (!shows) return null;
  const turned = seesItFromTheSouth() ? 160 : -20;
  return (
    <svg
      class={['moon', !up && 'moon--sets', haunted && 'moon--haunted', aside && `moon--${aside}`]
        .filter(Boolean)
        .join(' ')}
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
        <g class="moon__light">
          <g clip-path="url(#moon-lit)">
            <circle class="moon__lit" r="27.5" />
            {SPOTS.map(([x, y, r]) => (
              <circle key={x} class="moon__spot" cx={x} cy={y} r={r} />
            ))}
          </g>
        </g>
        <circle class="moon__edge" r="27" />
      </g>
    </svg>
  );
}
