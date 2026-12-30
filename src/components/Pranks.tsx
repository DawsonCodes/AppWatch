/**
 * What goes on with the page itself on April Fools' Day (Dan has his own ideas): every app icon
 * has googly eyes, and the page falls over the first time someone opens it. It is a download of
 * its own, and on any other day none of it is there.
 */

import type { ComponentType, RefObject } from 'preact';
import { createContext } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { DanScene } from '../lib/seasonal/danStage.ts';
import { mayFallOver } from '../lib/seasonal/fallOver.ts';
import { settled } from '../lib/seasonal/useScene.ts';

export interface EyesProps {
  /** Of the app: every one of them looks a bit different. */
  name: string;
}

/** What an app icon has on it, if anything. */
export const EyesContext = createContext<ComponentType<EyesProps> | null>(null);

interface Pranks {
  /** They are on today. */
  on: boolean;
  /** There is something on the page. */
  ready: boolean;
  page: RefObject<HTMLElement>;
  dan: RefObject<DanScene>;
}

/** Whoever looks at another tab would miss it. */
const isSeen = () =>
  new Promise<void>((resolve) => {
    const look = () => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', look);
      resolve();
    };
    document.addEventListener('visibilitychange', look);
    look();
  });

/**
 * The eyes, which watch Dan when nobody moves the mouse, and whether the page is the right way
 * up: nothing on it can be measured before that.
 */
export function usePranks({ on, ready, page, dan }: Pranks): {
  Eyes: ComponentType<EyesProps> | null;
  upright: boolean;
} {
  const [eyes, setEyes] = useState<ComponentType<EyesProps> | null>(null);
  const [falls, setFalls] = useState(() => on && mayFallOver(new Date()));
  useEffect(() => {
    if (!on) return setFalls(false);
    if (!ready) return;
    let gone = false;
    let stop: (() => void) | null = null;
    settled()
      .then(() => (gone ? null : import('./GooglyEyes.tsx')))
      .then(async (code) => {
        if (gone || !code) return;
        const made = code.createEyes(() => dan.current?.where() ?? null);
        stop = made.stop;
        setEyes(() => made.Eyes);
        const now = new Date();
        if (!mayFallOver(now) || !page.current) return;
        await isSeen();
        if (gone || !page.current) return;
        // The day may have begun, or the pranks been turned on, while the page was already open.
        setFalls(true);
        await code.fallOver(page.current, now.getFullYear());
      })
      // Nobody misses them.
      .catch(() => undefined)
      .then(() => !gone && setFalls(false));
    return () => {
      gone = true;
      setEyes(null);
      stop?.();
    };
  }, [on, ready, page, dan]);
  return { Eyes: eyes, upright: !falls };
}
