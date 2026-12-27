/**
 * Where grass can grow at Easter, with an egg in it or without, and where pumpkins can stand on
 * Halloween. Both are downloads of their own (see EggHunt.tsx and Pumpkins.tsx), and on any other
 * day none of it is there.
 */

import type { ComponentChild, RefObject } from 'preact';
import { createContext } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import type { BatScene } from '../lib/seasonal/bats.ts';
import type { DanScene } from '../lib/seasonal/danStage.ts';
import type { EggLook } from '../lib/seasonal/eggs.ts';
import { settled } from '../lib/seasonal/useScene.ts';
import type { Tip } from '../lib/tips.ts';
import { Safe } from './Safe.tsx';

interface Grows {
  /** What there is at a place (see eggHunt.ts), if anything is. */
  grow(place: string): ComponentChild;
  /** What Dan can say about it. */
  tips: readonly Tip[];
}

/** What there is to see while a hunt is on. */
export interface Garden extends Grows {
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
}

/** And on Halloween. */
export interface PumpkinPatch extends Grows {
  /** Dan has lit that one. */
  light(id: string): void;
}

export const GardenContext = createContext<Grows | null>(null);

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

export interface PatchProps {
  apps: readonly string[];
  /** Some come out of a pumpkin. */
  bats: RefObject<BatScene>;
  onChange: (patch: PumpkinPatch | null) => void;
}

/** Something that is downloaded as soon as the page has settled down. */
function useDownload<T>(download: () => Promise<T>): T | null {
  const [code, setCode] = useState<T | null>(null);
  useEffect(() => {
    let gone = false;
    settled()
      .then(() => (gone ? null : download()))
      .then((loaded) => !gone && setCode(loaded))
      // Then there are none, but the rest of the page is fine.
      .catch(() => undefined);
    return () => {
      gone = true;
    };
  }, [download]);
  return code;
}

const downloadHunt = () => import('./EggHunt.tsx');
const downloadPatch = () => import('./Pumpkins.tsx');

export function EggHunt(props: HuntProps) {
  const code = useDownload(downloadHunt);
  return code ? (
    <Safe>
      <code.Hunt {...props} />
    </Safe>
  ) : null;
}

export function Pumpkins(props: PatchProps) {
  const code = useDownload(downloadPatch);
  return code ? (
    <Safe>
      <code.Patch {...props} />
    </Safe>
  ) : null;
}
