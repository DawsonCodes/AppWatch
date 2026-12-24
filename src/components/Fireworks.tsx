import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import { createFireworksScene } from '../lib/seasonal/fireworks.ts';
import type { FireworksScene, Occasion } from '../lib/seasonal/fireworks.ts';

interface FireworksProps {
  occasion: Occasion;
  on: boolean;
  theme: ThemeId;
  /** Lets the snow see the show, to be lit up by it. */
  scene?: RefObject<FireworksScene>;
}

/** Holiday fireworks. Purely decorative, and never in the way of a click. */
export function Fireworks({ occasion, on, theme, scene }: FireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ownScene = useRef<FireworksScene>(null);
  const show = scene ?? ownScene;

  useEffect(() => {
    if (!canvasRef.current) return;
    show.current = createFireworksScene(canvasRef.current, occasion);
    return () => {
      show.current?.destroy();
      show.current = null;
    };
  }, [show, occasion]);
  useEffect(() => show.current?.refreshTheme(), [show, theme]);
  useEffect(() => show.current?.setActive(on), [show, on]);

  return <canvas ref={canvasRef} class={`fireworks${on ? ' is-on' : ''}`} aria-hidden="true" />;
}
