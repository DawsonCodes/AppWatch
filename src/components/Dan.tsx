import type { RefObject } from 'preact';
import { useCallback, useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import type { FireworksScene } from '../lib/seasonal/fireworks.ts';
import type { Visit } from '../lib/seasonal/danLooks.ts';
import type { DanScene } from '../lib/seasonal/danStage.ts';
import type { SnowScene } from '../lib/seasonal/snow.ts';
import { useScene } from '../lib/seasonal/useScene.ts';

interface DanProps {
  visit: Visit;
  theme: ThemeId;
  /** The sky he fires into, and the snow he plays in. */
  show: RefObject<FireworksScene>;
  snow: RefObject<SnowScene>;
  /** He has put the hat on the logo. */
  onCrown: () => void;
}

/** The man with the fireworks. Purely decorative, and never in the way of a click. */
export function Dan({ visit, theme, show, snow, onCrown }: DanProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const danRef = useRef<HTMLCanvasElement>(null);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const skyRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<DanScene | null>(null);

  useScene(
    scene,
    useCallback(
      ({ createDanScene }) => {
        if (!stageRef.current || !danRef.current || !leftRef.current || !skyRef.current)
          return null;
        return createDanScene(
          stageRef.current,
          danRef.current,
          leftRef.current,
          skyRef.current,
          visit,
          () => show.current,
          () => snow.current,
          onCrown,
        );
      },
      [visit, show, snow, onCrown],
    ),
  );
  useEffect(() => scene.current?.refreshTheme(), [theme]);

  return (
    <div ref={stageRef} class="dan-stage" aria-hidden="true">
      <canvas ref={skyRef} class="dan-sky" />
      <canvas ref={leftRef} class="dan dan--launcher" hidden />
      <canvas ref={danRef} class="dan" hidden />
    </div>
  );
}
