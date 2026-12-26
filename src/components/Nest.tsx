/**
 * Where grass can grow at Easter, with an egg in it or without. The hunt itself is a
 * download of its own (see EggHunt.tsx), and on any other day none of it is there.
 */

import type { ComponentChild, ComponentType, RefObject } from 'preact';
import { createContext } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import type { DanScene } from '../lib/seasonal/danStage.ts';
import type { EggLook } from '../lib/seasonal/eggs.ts';
import { settled } from '../lib/seasonal/useScene.ts';
import type { Tip } from '../lib/tips.ts';
import { Safe } from './Safe.tsx';

/** What there is to see while a hunt is on. */
export interface Garden {
  /** What grows at a place (see eggHunt.ts), if anything does. */
  grow(place: string): ComponentChild;
  /** How many eggs have been found, and how many there are. */
  found: number;
  total: number;
  /** How many have hatched. Without Dan, the chicks sit on the logo. */
  chicks: number;
  rider: ComponentChild;
  /**
   * For Dan: the next egg that he has to hide, whether that is the only one that is left, how
   * he does that, and what is in his basket.
   */
  next: EggLook | null;
  waits: boolean;
  hide(place: string): void;
  basket: readonly EggLook[];
  tips: readonly Tip[];
}

export const GardenContext = createContext<Garden | null>(null);

/** On top of what it is in, or on a `ledge`: where something begins that would cut it off. */
export function Nest({ at, ledge = false }: { at: string; ledge?: boolean }) {
  const grown = useContext(GardenContext)?.grow(at);
  if (!grown) return null;
  return ledge ? <div class="nest-ledge">{grown}</div> : <>{grown}</>;
}

export interface HuntProps {
  /** The keys of the apps, in the order of the page. */
  apps: readonly string[];
  /** Whether Dan is there to hide some of the eggs, and to catch the ones that are found. */
  dan: boolean;
  scene: RefObject<DanScene>;
  /** It has just been turned on: whoever has found all of them gets new ones. */
  again: boolean;
  onChange: (garden: Garden | null) => void;
}

/** The hunt, as soon as the page has settled down. */
export function EggHunt(props: HuntProps) {
  const [code, setCode] = useState<{ Hunt: ComponentType<HuntProps> } | null>(null);
  useEffect(() => {
    let gone = false;
    settled()
      .then(() => (gone ? null : import('./EggHunt.tsx')))
      .then((loaded) => !gone && setCode(loaded))
      // Then there are no eggs, but the rest of the page is fine.
      .catch(() => undefined);
    return () => {
      gone = true;
    };
  }, []);
  return code ? (
    <Safe>
      <code.Hunt {...props} />
    </Safe>
  ) : null;
}
