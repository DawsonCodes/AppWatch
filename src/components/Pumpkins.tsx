/**
 * Pumpkins on top of cards and boxes on Halloween (see pumpkins.ts for where they are).
 * Pressing one lights it and lets bats out. After that, it makes another face every time.
 */

import { memo } from 'preact/compat';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Pumpkin } from '../lib/seasonal/pumpkins.ts';
import {
  cardsWithPumpkins,
  FACES,
  GROUP_WIDE,
  pumpkinsAt,
  pumpkinTips,
  RIB_MIDDLE,
  RIBS,
  STEM,
  VINE,
} from '../lib/seasonal/pumpkins.ts';
import type { PatchProps, PumpkinPatch } from './Nest.tsx';
import '../styles/nests.css';
import '../styles/pumpkins.css';

export function PumpkinPicture({ face }: { face: number }) {
  const cut = FACES[face % FACES.length]!;
  return (
    <svg class="pumpkin__picture" viewBox="-15 -27 30 28" aria-hidden="true">
      <path class="pumpkin__vine" d={VINE} />
      {RIBS.map(({ x, wide, high, color }) => (
        <ellipse key={x} cx={x} cy={RIB_MIDDLE} rx={wide} ry={high} fill={color} />
      ))}
      <path class="pumpkin__stem" d={STEM} />
      <path class="pumpkin__shine" d="M-9.8-12.6Q-9-15.6-6.6-16.8" />
      <path class="pumpkin__rim" d={cut} transform="translate(-.7 .7)" />
      <path class="pumpkin__face" d={cut} />
    </svg>
  );
}

interface StandProps {
  pumpkin: Pumpkin;
  /** The face that it makes, or null while it is dark. */
  lit: number | null;
  onPress: (pumpkin: Pumpkin) => void;
}

const Stand = memo(function Stand({ pumpkin, lit, onPress }: StandProps) {
  const { id, left, size, lean, face, late } = pumpkin;
  return (
    <button
      type="button"
      class={`pumpkin${lit === null ? '' : ' is-lit'}`}
      data-pumpkin={id}
      aria-label={lit === null ? 'Light the pumpkin' : 'Give the pumpkin another face'}
      style={{
        ...{ left, '--size': size.toFixed(2), '--lean': `${lean.toFixed(1)}deg` },
        '--late': late.toFixed(2),
      }}
      onClick={() => onPress(pumpkin)}
    >
      <span class="pumpkin__glow" />
      <span class="pumpkin__body" key={lit}>
        <PumpkinPicture face={lit ?? face} />
      </span>
    </button>
  );
});

/** How many bats come out when it is lit, and later on. */
const BATS = 4;
const MORE_BATS = 1;

export function Patch({ apps, bats, onChange }: PatchProps) {
  const [seed] = useState(() => Math.random().toString(36).slice(2, 10));
  const [lit, setLit] = useState<ReadonlyMap<string, number>>(new Map());
  const now = useRef(lit);
  const cards = useMemo(() => cardsWithPumpkins(seed, apps), [seed, apps]);

  const press = useCallback(
    ({ id, face, size }: Pick<Pumpkin, 'id' | 'face' | 'size'>) => {
      const before = now.current.get(id);
      const next = new Map(now.current).set(id, before === undefined ? face : before + 1);
      now.current = next;
      setLit(next);
      const element = document.querySelector(`[data-pumpkin="${CSS.escape(id)}"]`);
      if (!element) return;
      const { left, width, bottom } = element.getBoundingClientRect();
      const count = before === undefined ? BATS : MORE_BATS;
      bats.current?.release(left + width / 2, bottom - 14 * size, count);
    },
    [bats],
  );

  const patch = useMemo(
    (): PumpkinPatch => ({
      grow(place) {
        const all = pumpkinsAt(seed, place, cards);
        if (all.length === 0) return null;
        const kind = place.split(':')[0]!;
        const wide = kind === 'footer' ? { width: `${GROUP_WIDE}px` } : null;
        return (
          <span key={place} class={`nest nest--${kind} nest--pumpkins`} style={wide ?? {}}>
            {all.map((pumpkin) => (
              <Stand
                key={pumpkin.id}
                pumpkin={pumpkin}
                lit={lit.get(pumpkin.id) ?? null}
                onPress={press}
              />
            ))}
          </span>
        );
      },
      light(id) {
        const place = id.split('#')[0]!;
        const one = pumpkinsAt(seed, place, cards).find((pumpkin) => pumpkin.id === id);
        if (one && !now.current.has(id)) press(one);
      },
      tips: pumpkinTips(lit.size),
    }),
    [seed, cards, lit, press],
  );
  useLayoutEffect(() => onChange(patch), [patch, onChange]);
  useLayoutEffect(() => () => onChange(null), [onChange]);
  return null;
}
