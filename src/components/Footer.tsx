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

/** Text of which every letter can move by itself. It is read out, and copied, as a whole. */
function Letters({ text }: { text: string }) {
  return (
    <>
      <span class="visually-hidden">{text}</span>
      <span class="letters" aria-hidden="true">
        {[...text].map((letter, index) => (
          <span class="letter" key={index}>
            {letter}
          </span>
        ))}
      </span>
    </>
  );
}

/** `children` is whoever walks around in it (see Showman.tsx). */
export function Footer({ children }: { children?: ComponentChildren }) {
  // Someone who walks on the words can push each letter down.
  const write = (text: string) => (children ? <Letters text={text} /> : text);
  return (
    <footer class={`site-footer${children ? ' has-visitor' : ''}`}>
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
      {children}
    </footer>
  );
}
