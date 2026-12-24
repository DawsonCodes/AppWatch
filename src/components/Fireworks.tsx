import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import { createFireworksScene } from '../lib/winter/fireworks.ts';
import type { FireworksScene } from '../lib/winter/fireworks.ts';

interface FireworksProps {
  on: boolean;
  theme: ThemeId;
  /** Lets the snow see the show, to be lit up by it. */
  scene: RefObject<FireworksScene>;
}

/** New Year's fireworks. Purely decorative, and never in the way of a click. */
export function Fireworks({ on, theme, scene }: FireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    scene.current = createFireworksScene(canvasRef.current);
    return () => {
      scene.current?.destroy();
      scene.current = null;
    };
  }, [scene]);
  useEffect(() => scene.current?.refreshTheme(), [scene, theme]);
  useEffect(() => scene.current?.setActive(on), [scene, on]);

  return <canvas ref={canvasRef} class={`fireworks${on ? ' is-on' : ''}`} aria-hidden="true" />;
}
