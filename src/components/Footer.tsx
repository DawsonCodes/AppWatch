import { Letters } from './Letters.tsx';

const PAINT_SWATCHES = [
  '#000000',
  '#808080',
  '#800000',
  '#ff0000',
  '#808000',
  '#ffff00',
  '#008000',
  '#00ff00',
  '#000080',
  '#0000ff',
  '#800080',
  '#ffffff',
];

/** `visited` is when Dan walks around on it, who can push each letter down (see Dan.tsx). */
export function Footer({ visited }: { visited: boolean }) {
  const write = (text: string) => (visited ? <Letters text={text} /> : text);
  return (
    <footer class={`site-footer${visited ? ' is-visited' : ''}`}>
      <div class="paint-palette" aria-hidden="true">
        {PAINT_SWATCHES.map((color) => (
          <span class="paint-palette__chip" key={color} style={{ background: color }} />
        ))}
      </div>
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
        </p>
      </div>
    </footer>
  );
}
