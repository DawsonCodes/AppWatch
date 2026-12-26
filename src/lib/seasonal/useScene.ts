/**
 * Snow, fireworks and Dan are more code than some of the pages, and only there for
 * fun. So each is a download of its own, for when it is shown and the page is ready.
 */

import type { RefObject } from 'preact';
import { useEffect, useState } from 'preact/hooks';

/** The page gets this long to settle down first. */
const PATIENCE_MS = 1200;

/** When it has. */
export const settled = () =>
  new Promise<void>((resolve) => {
    // Safari doesn't tell.
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => resolve(), { timeout: PATIENCE_MS });
    } else setTimeout(resolve, 200);
  });

/**
 * Keeps a scene in `scene` for as long as the component is there. `download` and
 * `create` must stay the same functions, or the scene starts over. Returns how
 * many times it has started, for effects that have to tell every new scene something.
 */
export function useScene<T extends { destroy(): void }, Module>(
  scene: RefObject<T>,
  download: () => Promise<Module>,
  create: (code: Module) => T | null,
): number {
  const [started, setStarted] = useState(0);
  useEffect(() => {
    let gone = false;
    settled()
      .then(() => (gone ? null : download()))
      .then((code) => {
        if (gone || code === null) return;
        scene.current = create(code);
        setStarted((times) => times + 1);
      })
      // It's only decoration: the page is fine without it.
      .catch(() => undefined);
    return () => {
      gone = true;
      scene.current?.destroy();
      scene.current = null;
    };
  }, [scene, download, create]);
  return started;
}
