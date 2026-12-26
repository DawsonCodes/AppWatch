import type { RefObject } from 'preact';
import { useCallback, useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import type { FireworksScene } from '../lib/seasonal/fireworks.ts';
import { findLedge } from '../lib/seasonal/ledges.ts';
import type { SnowScene } from '../lib/seasonal/snow.ts';
import { useScene } from '../lib/seasonal/useScene.ts';
import { Fireworks } from './Fireworks.tsx';

const download = () => import('../lib/seasonal/snow.ts');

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
