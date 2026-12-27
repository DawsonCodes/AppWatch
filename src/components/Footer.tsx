import { PAINT_COLORS } from '../lib/paintColors.ts';
import type { ChecksSoFar } from '../shared/types.ts';
import { Letters } from './Letters.tsx';
import { Nest } from './Nest.tsx';

/**
 * `visited` is when Dan walks around on it, who can push each letter down (see Dan.tsx). In
 * the MS Paint theme there are also its colors at the very bottom, and a wall for his pictures.
 */
export function Footer({ visited, checks }: { visited: boolean; checks: ChecksSoFar | null }) {
  const write = (text: string) => (visited ? <Letters text={text} /> : text);
  return (
    <footer class={`site-footer${visited ? ' is-visited' : ''}`}>
      {visited && <canvas class="paint-wall" aria-hidden="true" />}
      <div class="site-footer__inner">
        <p class="site-footer__brand">
          <span class="brand__app">{write('App')}</span>
          <span class="brand__watch">{write('Watch')}</span>
          <span class="site-footer__copy">
            {write(`© ${new Date().getFullYear()} DawsonCodes · MIT License`)}
          </span>
        </p>
        <p class="site-footer__links">
          <a
            href="https://github.com/DawsonCodes/AppWatch"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <a
            href="https://github.com/DawsonCodes/AppWatch/issues"
            target="_blank"
            rel="noopener noreferrer"
          >
            Report a problem
          </a>
          {checks && (
            <span class="site-footer__time">
              {Math.floor(checks.seconds / 3600).toLocaleString()} hours spent on{' '}
              {checks.runs.toLocaleString()} store checks so far
            </span>
          )}
        </p>
      </div>
      <Nest at="footer" />
      <div class="paint-palette" aria-hidden="true">
        {PAINT_COLORS.map((color) => (
          <span class="paint-palette__chip" key={color} style={{ background: color }} />
        ))}
      </div>
    </footer>
  );
}
