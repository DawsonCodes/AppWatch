/**
 * The egg hunt at Easter (see eggHunt.ts for its rules). Grass and flowers grow on
 * top of cards and boxes, and a dozen eggs lie in it. Whoever presses one has found
 * it. After the last one a chick hatches, which stays until Easter is over.
 */

import { render } from 'preact';
import { memo } from 'preact/compat';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { prefersReducedMotion } from '../lib/motion.ts';
import type { Found } from '../lib/seasonal/eggFlight.ts';
import { flyEgg } from '../lib/seasonal/eggFlight.ts';
import type { HiddenEgg, Hunt as HuntState } from '../lib/seasonal/eggHunt.ts';
import {
  doneTip,
  eggAt,
  find,
  growsAt,
  hasMore,
  hide,
  hideAll,
  huntTips,
  isOver,
  keepUp,
  nextHeld,
  readHunt,
  saveHunt,
  startHunt,
} from '../lib/seasonal/eggHunt.ts';
import type { EggLook } from '../lib/seasonal/eggs.ts';
import {
  CHICK,
  CHICK_COLORS,
  CHICK_EYE,
  CHICK_HIGH,
  EDGE,
  EGG,
  EGG_LOOKS,
  GOLDEN,
  linesPath,
  PETALS,
  SHADE,
  SHINE,
} from '../lib/seasonal/eggs.ts';
import type { Flower, Patch } from '../lib/seasonal/grass.ts';
import { grow, randomFor } from '../lib/seasonal/grass.ts';
import { hatchEgg, ON_LOGO, perchOnLogo } from '../lib/seasonal/hatching.ts';
import { pathOf } from '../lib/seasonal/shapes.ts';
import type { Garden, HuntProps } from './Nest.tsx';
import '../styles/nests.css';
import '../styles/eggs.css';

const EGG_PATH = pathOf(EGG);
const SHADE_PATH = pathOf(SHADE);
/** Everything on an egg stays within this shape, which is on the page once (see EggShape). */
const EGG_SHAPE = 'egg-shape';

/** The shape that all eggs are cut out with. */
export function EggShape() {
  return (
    <svg class="egg-shape" width="0" height="0" aria-hidden="true">
      <clipPath id={EGG_SHAPE}>
        <path d={EGG_PATH} />
      </clipPath>
    </svg>
  );
}

export function EggPicture({ look }: { look: EggLook }) {
  const { x, y, wide, high, angle } = SHINE;
  return (
    <svg class="egg-picture" viewBox="-9 -12 18 23" aria-hidden="true">
      <path d={EGG_PATH} fill={look.base} />
      <g clip-path={`url(#${EGG_SHAPE})`} stroke-linecap="round" stroke-linejoin="round">
        {look.marks.map((mark, index) => (
          <path
            key={index}
            d={linesPath(mark)}
            fill={mark.width ? 'none' : mark.color}
            stroke={mark.width ? mark.color : 'none'}
            stroke-width={mark.width}
          />
        ))}
        <path d={SHADE_PATH} fill="#2a1040" opacity="0.16" />
      </g>
      <ellipse
        rx={wide}
        ry={high}
        transform={`translate(${x} ${y}) rotate(${(angle * 180) / Math.PI})`}
        fill="#fff"
        opacity="0.62"
      />
      <path
        d={EGG_PATH}
        fill="none"
        stroke={EDGE.color}
        stroke-opacity={EDGE.alpha}
        stroke-width={EDGE.width}
      />
    </svg>
  );
}

/** What has come out of the last egg, around its middle. */
export function Chick() {
  const { x, y, size } = CHICK_EYE;
  const both = [1, -1];
  return (
    <>
      <path d={pathOf(CHICK.hair)} fill={CHICK_COLORS.hair} />
      {both.map((side) => (
        <g key={side} transform={side < 0 ? 'scale(-1 1)' : undefined}>
          <path class="chick__wing" d={pathOf(CHICK.wing)} fill={CHICK_COLORS.wing} />
        </g>
      ))}
      <path
        d={pathOf(CHICK.body)}
        fill={CHICK_COLORS.body}
        stroke={EDGE.color}
        stroke-opacity={EDGE.alpha}
        stroke-width={EDGE.width}
      />
      <path d={pathOf(CHICK.belly)} fill={CHICK_COLORS.belly} />
      {both.map((side) => (
        <g key={side} transform={`translate(${side * x} ${y})`}>
          <circle r={size} fill={CHICK_COLORS.eye} />
          <circle cx="-.4" cy="-.5" r=".45" fill="#fff" />
          <ellipse cx={side * 1.7} cy="2.6" rx="1.3" ry=".9" fill={CHICK_COLORS.cheek} />
        </g>
      ))}
      <path d={pathOf(CHICK.beak)} fill={CHICK_COLORS.beak} />
    </>
  );
}

const LEAVES = 'M0 0Q-3.6-4.2-2.8-9.4.4-5.6 0 0Q3.2-3.4 3.3-7 .4-4.6 0 0Z';
/** Petals are the round ends of dashes that are too short to see. */
const DOTS = { fill: 'none', 'stroke-linecap': 'round', 'stroke-dasharray': '0 1' } as const;

function FlowerHead({ kind, color }: Pick<Flower, 'kind' | 'color'>) {
  if (kind === 'daisy' || kind === 'daffodil') {
    const [petals, count, size] = kind === 'daisy' ? ['#fff', 9, 2.1] : ['#ffe04a', 6, 3];
    return (
      <g transform="translate(0 -1.6)">
        {[size + 1, size].map((wide, light) => (
          <circle
            {...DOTS}
            key={wide}
            r="2.7"
            pathLength={count}
            stroke={light ? petals : '#5b6b92'}
            stroke-opacity={light ? 1 : 0.3}
            stroke-width={wide}
          />
        ))}
        <circle r={kind === 'daisy' ? 1.7 : 2} fill={kind === 'daisy' ? '#ffc534' : '#ff9a2b'} />
        {kind === 'daffodil' ? <circle r="0.9" fill="#ffd657" /> : null}
      </g>
    );
  }
  const slim = kind === 'crocus' ? 'scale(.78 1.12)' : undefined;
  return (
    <g transform={slim}>
      <path
        d="M-3.6-5.2C-4.4-1.4-2.8 1.2 0 1.2S4.4-1.4 3.6-5.2L1.9-3.2 0-6-1.9-3.2Z"
        fill={color}
        stroke="#4b2a4f"
        stroke-opacity="0.28"
        stroke-width="0.7"
        stroke-linejoin="round"
      />
      <path d="M0-6-1.9-3.2C-2.1-1.4-1.2.7 0 1.2 1.2.7 2.1-1.4 1.9-3.2Z" fill="#fff" opacity=".3" />
    </g>
  );
}

/** Some grass: behind the egg with the flowers, or in front of it. */
export function Grass({ patch, front = false }: { patch: Patch; front?: boolean }) {
  const { wide, high, flowers } = patch;
  return (
    <svg
      class={`grass${front ? ' grass--front' : ''}`}
      width={wide}
      height={high}
      viewBox={`0 ${-high} ${wide} ${high}`}
      aria-hidden="true"
    >
      <path d={front ? patch.front : patch.back} class="grass__blades" />
      {front
        ? null
        : flowers.map(({ kind, color, x, high: tall, lean }, index) => (
            <g key={index} transform={`translate(${x.toFixed(1)} 0)`}>
              <path class="grass__leaves" d={LEAVES} />
              <path
                class="grass__stem"
                d={`M0 0Q0 ${(-tall * 0.6).toFixed(1)} ${lean.toFixed(1)} ${(-tall).toFixed(1)}`}
              />
              <g
                transform={`translate(${lean.toFixed(1)} ${(-tall).toFixed(1)}) rotate(${(lean * 5).toFixed(0)})`}
              >
                <FlowerHead kind={kind} color={color} />
              </g>
            </g>
          ))}
    </svg>
  );
}

// ------------------------------------------------------------------ On the page

/** How wide and high the grass is, and how far along something it can be, in percent. */
interface Spot {
  wide: number;
  high: number;
  from: number;
  to: number;
}
const SPOT: Spot = { wide: 54, high: 20, from: 8, to: 58 };
/** Clear of what is there: what someone types, the date of a day, and Dan where he starts. */
const SPOTS: { [kind in string]?: Partial<Spot> } = {
  search: { from: 56, to: 62 },
  golden: { from: 26, to: 34 },
  day: { from: 56, to: 78 },
  app: { from: 34, to: 66 },
};
const PHONE = 600;
/** At the bottom of the page there is room for more of it. */
const meadow = () => ({ wide: window.innerWidth < PHONE ? 108 : 190, high: 34 });

interface TuftProps {
  place: string;
  seed: string;
  /** Which egg lies in it, if there is one. */
  look: number | null;
  onFind: (look: number, found: Found) => void;
}

/** Some grass with flowers, and maybe an egg. */
const Tuft = memo(function Tuft({ place, seed, look, onFind }: TuftProps) {
  const kind = place.split(':')[0]!;
  const { patch, left, late } = useMemo(() => {
    const random = randomFor(`${seed}|${place}|looks`);
    const { wide, high, from, to } = {
      ...{ ...SPOT, ...SPOTS[kind] },
      ...(kind === 'footer' && meadow()),
    };
    return {
      left: from + random() * (to - from),
      late: random(),
      patch: grow(random, wide, high),
    };
  }, [place, seed, kind]);
  const { x, deep, angle } = patch.egg;

  return (
    <span
      class={`nest nest--${kind}`}
      tabIndex={-1}
      data-place={place}
      data-egg={[x, deep, angle].map((value) => value.toFixed(1)).join(' ')}
      style={{
        ...(kind !== 'footer' && { left: `${left.toFixed(1)}%` }),
        ...{ width: `${patch.wide}px`, height: `${patch.high}px`, '--late': late.toFixed(2) },
      }}
    >
      <Grass patch={patch} />
      {look === null ? null : (
        <button
          type="button"
          class={`egg${look === GOLDEN ? ' egg--golden' : ''}`}
          aria-label={look === GOLDEN ? 'Golden Easter egg' : 'Easter egg'}
          style={{ left: `${x.toFixed(1)}px` }}
          onClick={(event) => {
            const picture = event.currentTarget.querySelector('.egg-picture')!;
            const at = event.currentTarget.getBoundingClientRect();
            // It won't be there any more, but the Tab key goes on from here.
            event.currentTarget.closest<HTMLElement>('.nest')!.focus({ preventScroll: true });
            // By the box around it, as the picture itself is turned.
            onFind(look, {
              ...{ picture, deep, angle },
              x: at.left + at.width / 2 + window.scrollX,
              y: at.bottom - BELOW + deep - EGG_HIGH / 2 + window.scrollY,
            });
          }}
        >
          <span class="egg__hole">
            <span
              class="egg__body"
              style={{ '--deep': `${deep.toFixed(1)}px`, '--angle': `${angle.toFixed(0)}deg` }}
            >
              <EggPicture look={EGG_LOOKS[look]!} />
            </span>
          </span>
        </button>
      )}
      <Grass patch={patch} front />
    </span>
  );
});
/** An egg on the page, in px (see eggs.css), and how far below the ground it can be pressed. */
const EGG_HIGH = 21.7;
const BELOW = 12;

// ------------------------------------------------------------------ The hunt

const byLook = ({ look }: HiddenEgg) => EGG_LOOKS[look]!;

/** Between the ears of the logo (see BunnyEars in Icons.tsx). */
function Riders({ count }: { count: number }) {
  const { x, y, size, most } = ON_LOGO;
  return (
    <g class="logo__rider">
      <g transform={`translate(${x} ${y}) scale(${size})`}>
        {Array.from({ length: Math.min(most, count) }, (_, i) => (
          <g key={i} transform={`translate(0 ${-CHICK_HIGH * i})`}>
            <Chick />
          </g>
        ))}
      </g>
    </g>
  );
}

/** A picture of one, to fly around. */
function hatchling(): SVGElement {
  const box = document.createElement('div');
  render(
    <svg class="chick" viewBox="-12 -13 24 24">
      <Chick />
    </svg>,
    box,
  );
  return box.firstElementChild as SVGElement;
}

/** They fall for this long, behind the page. */
const PETALS_MS = 8000;
const PETAL_APART = 15;

function Petals() {
  const petals = useMemo(
    () =>
      Array.from({ length: Math.min(90, Math.round(window.innerWidth / PETAL_APART)) }, (_, i) => ({
        ...{ '--at': Math.random(), '--late': Math.random(), '--slow': Math.random() },
        background: PETALS[i % PETALS.length]!,
      })),
    [],
  );
  return (
    <div class="petals" aria-hidden="true">
      {petals.map((style, index) => (
        <i key={index} style={style} />
      ))}
    </div>
  );
}

export function Hunt({ apps, dan, scene, again, onChange }: HuntProps) {
  const [hunt, setHunt] = useState<HuntState>(() => {
    const year = new Date().getFullYear();
    const before = readHunt(year);
    if (!before) return startHunt(year, apps);
    return again && isOver(before) ? startHunt(year, apps, before.round + 1) : before;
  });
  const now = useRef(hunt);
  /** Eggs that are still in the air aren't counted yet. */
  const [aloft, setAloft] = useState(0);
  const [hatching, setHatching] = useState(false);
  const [party, setParty] = useState(0);
  const [news, setNews] = useState('');

  const change = useCallback((next: HuntState) => {
    if (next === now.current) return;
    now.current = next;
    saveHunt(next);
    setHunt(next);
  }, []);
  useEffect(() => saveHunt(now.current), []);
  useEffect(() => change(keepUp(now.current, apps)), [apps, change]);
  // Nobody else is there to hide the rest.
  useEffect(() => {
    if (!dan) change(hideAll(now.current));
  }, [dan, change]);

  useEffect(() => {
    if (party === 0) return;
    const timer = setTimeout(() => setParty(0), PETALS_MS);
    return () => clearTimeout(timer);
  }, [party]);
  // Nothing goes on flying without the hunt.
  useEffect(() => () => document.querySelectorAll('.egg-aloft').forEach((one) => one.remove()), []);

  const onFind = useCallback(
    (look: number, found: Found) => {
      const next = find(now.current, look);
      if (next === now.current) return;
      const [score, total] = [next.found.length, next.eggs.length];
      const count = `${score}/${total}`;
      const landed = () => setAloft((flying) => flying - 1);
      change(next);
      setAloft((flying) => flying + 1);
      if (!isOver(next)) {
        setNews(`You found an egg. ${score} of ${total}.`);
        flyEgg(found, scene.current?.catchEgg({ x: found.x, y: found.y }) ?? null, count, landed);
        return;
      }
      setNews(`You found all ${total} eggs, and a chick has hatched from the last one.`);
      setHatching(true);
      const before = next.round - 1;
      hatchEgg(found, {
        ...{ chick: hatchling(), count, before },
        watch: (at) => (dan ? (scene.current?.watch(at) ?? null) : perchOnLogo(before)),
        opened: () => {
          landed();
          if (!prefersReducedMotion()) setParty(Date.now());
        },
        landed: () => {
          setHatching(false);
          scene.current?.tell(doneTip(next));
        },
      });
    },
    [change, dan, scene],
  );

  const garden = useMemo((): Garden => {
    const { seed, eggs, found } = hunt;
    const held = nextHeld(hunt);
    const chicks = hunt.round - 1 + (isOver(hunt) && !hatching ? 1 : 0);
    return {
      grow: (place) =>
        growsAt(hunt, place) ? (
          <Tuft
            key={place}
            place={place}
            seed={seed}
            look={eggAt(hunt, place)?.look ?? null}
            onFind={onFind}
          />
        ) : null,
      ...{ found: found.length - aloft, total: eggs.length },
      ...{ chicks, rider: chicks > 0 && !dan ? <Riders count={chicks} /> : null },
      ...{ next: held && byLook(held), waits: !hasMore(hunt) },
      hide: (place) => held && change(hide(now.current, held.look, place)),
      // The last one of them is a chick by then.
      basket: found
        .slice(0, Math.min(found.length - aloft, eggs.length - 1))
        .map((look) => EGG_LOOKS[look]!),
      tips: huntTips(hunt),
    };
  }, [hunt, aloft, hatching, dan, onFind, change]);
  useLayoutEffect(() => onChange(garden), [garden, onChange]);
  useLayoutEffect(() => () => onChange(null), [onChange]);

  return (
    <>
      <EggShape />
      {party ? <Petals key={party} /> : null}
      <p class="visually-hidden" role="status">
        {news}
      </p>
    </>
  );
}
