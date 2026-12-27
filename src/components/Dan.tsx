import type { RefObject } from 'preact';
import { useCallback, useEffect, useRef } from 'preact/hooks';
import type { ThemeId } from '../lib/theme.ts';
import type { BatScene } from '../lib/seasonal/bats.ts';
import type { FireworksScene } from '../lib/seasonal/fireworks.ts';
import type { Visit } from '../lib/seasonal/danLooks.ts';
import type { DanScene } from '../lib/seasonal/danStage.ts';
import type { LeafScene } from '../lib/seasonal/leaves.ts';
import type { SnowScene } from '../lib/seasonal/snow.ts';
import { useScene } from '../lib/seasonal/useScene.ts';
import type { Tip } from '../lib/tips.ts';
import type { Garden, PumpkinPatch } from './Nest.tsx';

const download = () => import('../lib/seasonal/danStage.ts');

interface DanProps {
  visit: Visit;
  theme: ThemeId;
  /** The sky he fires into, the snow he plays in, and the leaves he rakes up. */
  show: RefObject<FireworksScene>;
  snow: RefObject<SnowScene>;
  leaves: RefObject<LeafScene>;
  /** They fly after him on Halloween. */
  bats: RefObject<BatScene>;
  /** It is dark where the visitor is. */
  night: boolean;
  /** What he can point out, and what he has to say right away. */
  tips: readonly Tip[];
  news: Tip | null;
  /** The egg hunt, while there is one. */
  garden: Garden | null;
  /** And the pumpkins that he can light. */
  pumpkins: PumpkinPatch | null;
  /** For whoever has to know where he is. */
  scene: RefObject<DanScene>;
  /** He has put the hat on the logo. */
  onCrown: () => void;
}

/**
 * The sidekick. Purely decorative: everything he says is on the page already, so
 * screen readers and the keyboard leave him out. Only his speech bubble can be pressed.
 */
export function Dan(props: DanProps) {
  const { visit, theme, show, snow, leaves, bats, night, tips, news, scene, onCrown } = props;
  const { garden, pumpkins } = props;
  const stageRef = useRef<HTMLDivElement>(null);
  const danRef = useRef<HTMLCanvasElement>(null);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const cakeRef = useRef<HTMLCanvasElement>(null);
  const birdRef = useRef<HTMLCanvasElement>(null);
  const skyRef = useRef<HTMLCanvasElement>(null);
  const bubbleRef = useRef<HTMLAnchorElement>(null);
  const known = useRef({ night, tips, garden, pumpkins });
  known.current = { night, tips, garden, pumpkins };

  useScene(
    scene,
    download,
    useCallback(
      ({ createDanScene }) => {
        const [stage, canvas, left] = [stageRef.current, danRef.current, leftRef.current];
        const [sky, cake, bubble] = [skyRef.current, cakeRef.current, bubbleRef.current];
        const bird = birdRef.current;
        if (!stage || !canvas || !left || !sky || !cake || !bird || !bubble) return null;
        return createDanScene(
          { stage, canvas, left, sky, cake, bird, bubble },
          {
            visit,
            findShow: () => show.current,
            findSnow: () => snow.current,
            findLeaves: () => leaves.current,
            findBats: () => bats.current,
            findNight: () => known.current.night,
            findTips: () => known.current.tips,
            findGarden: () => known.current.garden,
            findPumpkins: () => known.current.pumpkins,
            onCrown,
          },
        );
      },
      [visit, show, snow, leaves, bats, onCrown],
    ),
  );
  useEffect(() => scene.current?.refreshTheme(), [scene, theme]);
  useEffect(() => scene.current?.tell(news), [scene, news]);

  return (
    <div ref={stageRef} class="dan-stage" aria-hidden="true">
      <canvas ref={skyRef} class="dan-sky" />
      <canvas ref={leftRef} class="dan dan--launcher" hidden />
      <canvas ref={cakeRef} class="dan dan--cake" hidden />
      <canvas ref={birdRef} class="dan dan--turkey" hidden />
      <canvas ref={danRef} class="dan" hidden />
      <a ref={bubbleRef} class="dan-says" tabIndex={-1}>
        <span class="dan-says__text" />
      </a>
    </div>
  );
}
