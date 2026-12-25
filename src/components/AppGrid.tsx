import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { cascade, useGlide } from '../lib/glide.ts';

interface AppGridProps {
  /** The keys of the cards, in order. */
  order: readonly string[];
  /** Whether the cards come up one after another when the grid is new. */
  arrives: boolean;
  /** One card for every key, with that as its `data-key`. */
  children: ComponentChildren;
}

/** The cards. When some come or go, or their order changes, they glide to their new places. */
export function AppGrid({ order, arrives, children }: AppGridProps) {
  const comesUp = useRef(arrives).current;
  const grid = useGlide<HTMLDivElement>(order);
  useLayoutEffect(() => {
    if (comesUp) cascade(grid.current!.children, 24);
  }, []);

  return (
    <div class={`grid${comesUp ? ' grid--arrives' : ''}`} ref={grid}>
      {children}
    </div>
  );
}
