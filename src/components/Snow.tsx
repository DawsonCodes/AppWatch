import { useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import { createSnowScene } from '../lib/winter/snow.ts';
import type { Ledge, SnowScene } from '../lib/winter/snow.ts';

/** Where snow piles up. No page has more than one of these. */
const LEDGES = [
  { name: 'search', selector: '.search', corner: '--radius-sm', room: undefined },
  { name: 'next-update', selector: '.forecast', corner: '--radius-lg', room: 18 }, // below the platform tabs
] as const;

function findLedge(): Ledge | null {
  for (const { name, selector, corner, room } of LEDGES) {
    const box = document.querySelector(selector)?.getBoundingClientRect();
    if (box) return { name, corner, room, x: box.x, y: box.y, width: box.width };
  }
  return null;
}

/** Falling snow behind the page. Purely decorative, and never in the way of a click. */
export function Snow({ on, theme }: { on: boolean; theme: ThemeId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SnowScene | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    scene.current = createSnowScene(canvasRef.current, findLedge);
    return () => {
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);
  useEffect(() => scene.current?.refreshTheme(), [theme]);
  useEffect(() => scene.current?.setActive(on), [on]);

  return <canvas ref={canvasRef} class={`snow${on ? ' is-on' : ''}`} aria-hidden="true" />;
}
