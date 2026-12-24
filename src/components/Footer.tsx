import type { ComponentChildren } from 'preact';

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

/** `children` is whoever walks around in it (see Showman.tsx). */
export function Footer({ children }: { children?: ComponentChildren }) {
  return (
    <footer class={`site-footer${children ? ' has-visitor' : ''}`}>
      <div class="paint-palette" aria-hidden="true">
        {PAINT_SWATCHES.map((color) => (
          <span class="paint-palette__chip" key={color} style={{ background: color }} />
        ))}
      </div>
      <div class="site-footer__inner">
        <p class="site-footer__brand">
          <span class="brand__app">App</span>
          <span class="brand__watch">Watch</span>
          <span class="site-footer__copy">
            © {new Date().getFullYear()} DawsonCodes · MIT License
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
      {children}
    </footer>
  );
}
