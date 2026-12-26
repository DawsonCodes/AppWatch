import type { RefObject } from 'preact';
import { useCallback, useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import type { LeafScene } from '../lib/seasonal/leaves.ts';
import { findLedge } from '../lib/seasonal/ledges.ts';
import { partOfFall } from '../lib/seasonal/season.ts';
import { useScene } from '../lib/seasonal/useScene.ts';

const download = () => import('../lib/seasonal/leaves.ts');

interface LeavesProps {
  on: boolean;
  theme: ThemeId;
  /** Lets Dan rake them up. */
  scene: RefObject<LeafScene>;
}

/** Falling leaves behind the page. Purely decorative, and never in the way of a click. */
export function Leaves({ on, theme, scene }: LeavesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const started = useScene(
    scene,
    download,
    useCallback(
      ({ createLeafScene }) =>
        canvasRef.current &&
        createLeafScene(canvasRef.current, findLedge, () => partOfFall(new Date())),
      [],
    ),
  );
  useEffect(() => scene.current?.refreshTheme(), [scene, theme]);
  useEffect(() => scene.current?.setActive(on), [scene, on, started]);

  return <canvas ref={canvasRef} class={`leaves${on ? ' is-on' : ''}`} aria-hidden="true" />;
}
