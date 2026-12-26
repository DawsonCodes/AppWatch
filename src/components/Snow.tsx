import type { RefObject } from 'preact';
import { useCallback, useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import type { FireworksScene } from '../lib/seasonal/fireworks.ts';
import type { Ledge, SnowScene } from '../lib/seasonal/snow.ts';
import { useScene } from '../lib/seasonal/useScene.ts';
import { Fireworks } from './Fireworks.tsx';

const download = () => import('../lib/seasonal/snow.ts');

/** Where snow piles up, and what is right above that. No page has more than one of these. */
const LEDGES = [
  {
    name: 'search',
    selector: '.search',
    corner: '--radius-sm',
    under: '.intro__title, .year-link',
  },
  {
    name: 'next-update',
    selector: '.forecast',
    corner: '--radius-lg',
    room: 18,
    under: '.platform-tabs',
  },
  {
    name: 'year',
    selector: '.year-page__body > .section',
    corner: '--radius',
    room: 18,
    under: '.year-page__head h1, .year-page__head .filters > *',
  },
];

function findLedge(): Ledge | null {
  for (const { selector, ...ledge } of LEDGES) {
    const box = document.querySelector(selector)?.getBoundingClientRect();
    if (box) return { ...ledge, x: box.x, y: box.y, width: box.width };
  }
  return null;
}

interface SnowProps {
  on: boolean;
  theme: ThemeId;
  /** Whether it's New Year's Day. */
  fireworks: boolean;
  show: RefObject<FireworksScene>;
  /** Lets Dan play in it. */
  scene: RefObject<SnowScene>;
}

/** Falling snow behind the page. Purely decorative, and never in the way of a click. */
export function Snow({ on, theme, fireworks, show, scene }: SnowProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const started = useScene(
    scene,
    download,
    useCallback(
      ({ createSnowScene }) =>
        canvasRef.current &&
        createSnowScene(canvasRef.current, findLedge, () => show.current?.lights ?? []),
      [show],
    ),
  );
  useEffect(() => scene.current?.refreshTheme(), [scene, theme]);
  useEffect(() => scene.current?.setActive(on), [scene, on, started]);

  return (
    <>
      {fireworks ? <Fireworks occasion="new-year" on={on} theme={theme} scene={show} /> : null}
      <canvas ref={canvasRef} class={`snow${on ? ' is-on' : ''}`} aria-hidden="true" />
    </>
  );
}
