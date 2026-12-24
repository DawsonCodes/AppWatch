/**
 * Snow, fireworks and Dan are a third of the site's code, and most of the year
 * nobody needs it. So it is only downloaded once something in it is shown.
 */

import type { RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type * as Scenes from './scenes.ts';

/**
 * Keeps a scene in `scene` for as long as the component is there. `create` must
 * stay the same function, or the scene starts over. Returns how many times it has
 * started, for effects that have to tell every new scene something.
 */
export function useScene<T extends { destroy(): void }>(
  scene: RefObject<T>,
  create: (scenes: typeof Scenes) => T | null,
): number {
  const [started, setStarted] = useState(0);
  useEffect(() => {
    let gone = false;
    import('./scenes.ts')
      .then((scenes) => {
        if (gone) return;
        scene.current = create(scenes);
        setStarted((times) => times + 1);
      })
      // It's only decoration: the page is fine without it.
      .catch(() => undefined);
    return () => {
      gone = true;
      scene.current?.destroy();
      scene.current = null;
    };
  }, [scene, create]);
  return started;
}
