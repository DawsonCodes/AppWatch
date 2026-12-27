import type { RefObject } from 'preact';
import { useCallback, useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import type { BatScene } from '../lib/seasonal/bats.ts';
import { useScene } from '../lib/seasonal/useScene.ts';

const download = () => import('../lib/seasonal/bats.ts');

interface BatsProps {
  on: boolean;
  theme: ThemeId;
  /** Lets them fly out of pumpkins, and after Dan. */
  scene: RefObject<BatScene>;
}

/** Bats behind the page on Halloween, and now and then in front of it. Purely decorative, and never in the way of a click. */
export function Bats({ on, theme, scene }: BatsProps) {
  const [backRef, frontRef] = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)];
  const started = useScene(
    scene,
    download,
    useCallback(
      ({ createBatScene }) =>
        backRef.current && frontRef.current && createBatScene(backRef.current, frontRef.current),
      [backRef, frontRef],
    ),
  );
  useEffect(() => scene.current?.refreshTheme(), [scene, theme]);
  useEffect(() => scene.current?.setActive(on), [scene, on, started]);

  const shown = on ? ' is-on' : '';
  return (
    <>
      <canvas ref={frontRef} class={`bats bats--front${shown}`} aria-hidden="true" hidden />
      <canvas ref={backRef} class={`bats${shown}`} aria-hidden="true" />
    </>
  );
}
