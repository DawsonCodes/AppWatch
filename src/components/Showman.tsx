import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import type { FireworksScene, Occasion } from '../lib/seasonal/fireworks.ts';
import { createShowmanScene } from '../lib/seasonal/showman.ts';
import type { ShowmanScene } from '../lib/seasonal/showman.ts';

interface ShowmanProps {
  occasion: Occasion;
  theme: ThemeId;
  /** The sky he fires into. */
  show: RefObject<FireworksScene>;
}

/** The man who fires the fireworks, walking around in the footer. Purely decorative. */
export function Showman({ occasion, theme, show }: ShowmanProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ShowmanScene | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    scene.current = createShowmanScene(canvasRef.current, occasion, () => show.current);
    return () => {
      scene.current?.destroy();
      scene.current = null;
    };
  }, [occasion, show]);
  useEffect(() => scene.current?.refreshTheme(), [theme]);

  return <canvas ref={canvasRef} class="showman" aria-hidden="true" />;
}
