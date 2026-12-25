import type { RefObject } from 'preact';
import { useCallback, useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import type { FireworksScene, Occasion } from '../lib/seasonal/fireworks.ts';
import { useScene } from '../lib/seasonal/useScene.ts';

const download = () => import('../lib/seasonal/fireworks.ts');

interface FireworksProps {
  occasion: Occasion;
  on: boolean;
  theme: ThemeId;
  /** Lets the snow be lit up by the show, and the man below fire into it. */
  scene: RefObject<FireworksScene>;
}

/** Holiday fireworks. Purely decorative, and never in the way of a click. */
export function Fireworks({ occasion, on, theme, scene: show }: FireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const started = useScene(
    show,
    download,
    useCallback(
      ({ createFireworksScene }) =>
        canvasRef.current && createFireworksScene(canvasRef.current, occasion),
      [occasion],
    ),
  );
  useEffect(() => show.current?.refreshTheme(), [show, theme]);
  useEffect(() => show.current?.setActive(on), [show, on, started]);

  return <canvas ref={canvasRef} class={`fireworks${on ? ' is-on' : ''}`} aria-hidden="true" />;
}
