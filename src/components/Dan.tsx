import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import type { FireworksScene, Occasion } from '../lib/seasonal/fireworks.ts';
import { createDanScene } from '../lib/seasonal/danStage.ts';
import type { DanScene } from '../lib/seasonal/danStage.ts';
import type { SnowScene } from '../lib/seasonal/snow.ts';

interface DanProps {
  occasion: Occasion;
  theme: ThemeId;
  /** The sky he fires into, and the snow he plays in. */
  show: RefObject<FireworksScene>;
  snow: RefObject<SnowScene>;
}

/** The man with the fireworks. Purely decorative, and never in the way of a click. */
export function Dan({ occasion, theme, show, snow }: DanProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const danRef = useRef<HTMLCanvasElement>(null);
  const skyRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<DanScene | null>(null);

  useEffect(() => {
    if (!stageRef.current || !danRef.current || !skyRef.current) return;
    scene.current = createDanScene(
      stageRef.current,
      danRef.current,
      skyRef.current,
      occasion,
      () => show.current,
      () => snow.current,
    );
    return () => {
      scene.current?.destroy();
      scene.current = null;
    };
  }, [occasion, show, snow]);
  useEffect(() => scene.current?.refreshTheme(), [theme]);

  return (
    <div ref={stageRef} class="dan-stage" aria-hidden="true">
      <canvas ref={skyRef} class="dan-sky" />
      <canvas ref={danRef} class="dan" hidden />
    </div>
  );
}
