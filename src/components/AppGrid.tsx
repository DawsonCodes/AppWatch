import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Places } from '../lib/glide.ts';
import { cascade, glide, placesOf } from '../lib/glide.ts';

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
  const grid = useRef<HTMLDivElement>(null);
  const before = useRef<Places | null>(null);
  const comesUp = useRef(arrives).current;
  const now = order.join('\n');
  const shown = useRef(now);
  // What is on the page is still what it was.
  if (grid.current && now !== shown.current)
    before.current = placesOf(grid.current, new Set(order));

  useLayoutEffect(() => {
    if (comesUp) cascade(grid.current!.children, 24);
  }, []);
  useLayoutEffect(() => {
    shown.current = now;
    if (before.current) glide(grid.current!, before.current);
    before.current = null;
  }, [now]);

  return (
    <div class={`grid${comesUp ? ' grid--arrives' : ''}`} ref={grid}>
      {children}
    </div>
  );
}
