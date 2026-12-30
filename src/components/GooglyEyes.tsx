/** Two plastic eyes that are stuck on an app icon (see googly.ts for how they move). */

import type { ComponentType } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { prefersReducedMotion } from '../lib/motion.ts';
import type { Point } from '../lib/seasonal/fireworks.ts';
import { createStare } from '../lib/seasonal/googly.ts';
import { nameHue } from './AppIcon.tsx';
import type { EyesProps } from './Pranks.tsx';
import '../styles/googly.css';

export { fallOver } from '../lib/seasonal/fallOver.ts';

/** How they are stuck on: always the same way for an app, and never quite straight. */
export function eyesFor(name: string): { x: number; y: number; size: number }[] {
  const seed = nameHue(name);
  // Any number from 0 to 1 that comes out of the name.
  const some = (step: number) => ((seed * 7919 + step * 104_729) % 997) / 997;
  return [0, 1].map((index) => ({
    x: (index === 0 ? 27 : 71) + 5 * (some(index) - 0.5),
    y: 38 + 9 * (some(index + 2) - 0.5),
    size: 41 + 10 * (some(index + 4) - 0.35) * (index === 0 ? 1 : -1),
  }));
}

export function createEyes(findDan: () => Point | null): {
  Eyes: ComponentType<EyesProps>;
  stop: () => void;
} {
  // Someone who doesn't want anything to move still gets eyes, if they turned them on.
  const stare = prefersReducedMotion() ? null : createStare(findDan);

  function Eyes({ name }: EyesProps) {
    const ref = useRef<HTMLSpanElement>(null);
    useLayoutEffect(() => {
      const pupils = ref.current?.querySelectorAll<HTMLElement>('.googly__reach');
      return pupils && stare?.add(ref.current!, [...pupils]);
    }, []);
    return (
      <span class="googly" ref={ref}>
        {eyesFor(name).map(({ x, y, size }, index) => (
          <span
            class="googly__eye"
            key={index}
            style={{
              ...{ left: `${x.toFixed(1)}%`, top: `${y.toFixed(1)}%` },
              ...{ width: `${size.toFixed(1)}%`, height: `${size.toFixed(1)}%` },
            }}
          >
            <span class="googly__reach">
              <span class="googly__pupil" />
            </span>
          </span>
        ))}
      </span>
    );
  }

  return { Eyes, stop: () => stare?.destroy() };
}
