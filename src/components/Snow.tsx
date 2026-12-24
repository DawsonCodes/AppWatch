import { useEffect, useRef } from 'preact/hooks';
import { createSnowScene } from '../lib/snow.ts';
import type { SnowScene } from '../lib/snow.ts';
import type { Ledge } from '../lib/snowPile.ts';
import type { ThemeId } from '../lib/theme.ts';

/** Where snow piles up: the top edge of the search box, when it's on the page. */
function searchBox(): Ledge | null {
  return document.querySelector('.search')?.getBoundingClientRect() ?? null;
}

/** Falling snow behind the page. Purely decorative, and never in the way of a click. */
export function Snow({ on, theme }: { on: boolean; theme: ThemeId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SnowScene | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    scene.current = createSnowScene(canvasRef.current, searchBox);
    return () => {
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);
  useEffect(() => scene.current?.refreshTheme(), [theme]);
  useEffect(() => scene.current?.setActive(on), [on]);

  return <canvas ref={canvasRef} class={`snow${on ? ' is-on' : ''}`} aria-hidden="true" />;
}
