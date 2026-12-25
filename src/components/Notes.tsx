import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fadeOver, unfold } from '../lib/motion.ts';
import type { Translation } from '../lib/language.ts';
import {
  canTranslateOnDevice,
  googleTranslateUrl,
  languageName,
  looksNonEnglish,
  translateOnDevice,
} from '../lib/language.ts';
import { ExternalIcon, TranslateIcon } from './Icons.tsx';

type TranslateState =
  | { phase: 'idle' }
  | { phase: 'working' }
  | { phase: 'done'; result: Translation }
  | { phase: 'failed' };

/** How many lines the text takes at this width, near enough to decide what to fold. */
function lineCount(text: string, width: number, fontSize: number): number {
  const perLine = Math.max(10, width / (fontSize * 0.47));
  return text.split('\n').reduce((sum, line) => {
    // Chinese, Japanese and Korean characters are about twice as wide.
    const wide = line.match(/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff00-\uff60]/g)?.length ?? 0;
    return sum + Math.max(1, Math.ceil((line.length + wide) / perLine));
  }, 0);
}

/**
 * Release notes as plain text, folded to `lines` with Show more / Show less.
 * Folded notes leave out blank lines, so the preview isn't mostly gaps, and
 * notes that are only a line or two over are shown whole. `children` (a link)
 * go on the same row as the buttons.
 *
 * Notes that aren't in English get a Translate control: translated right here
 * on browsers that can do it on the device, otherwise opened in Google
 * Translate in a new tab.
 */
export function Notes({
  text,
  lines,
  children,
}: {
  text: string;
  lines: number;
  children?: ComponentChildren;
}) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  /** How high the text was, and where the button to fold it was on the screen. */
  const before = useRef<{ height: number; button: number } | null>(null);
  const [box, setBox] = useState({ width: 0, fontSize: 14 });
  const [expanded, setExpanded] = useState(false);
  const [translate, setTranslate] = useState<TranslateState>({ phase: 'idle' });
  const [showOriginal, setShowOriginal] = useState(false);
  const foreign = useMemo(() => looksNonEnglish(text), [text]);

  const translation = translate.phase === 'done' ? translate.result : null;
  const translated = showOriginal ? null : translation;
  const full = translated ? translated.text : text;
  const { short, long } = useMemo(() => {
    const compact = full.replace(/\n\s*\n/g, '\n');
    const count = lineCount(compact, box.width || 700, box.fontSize);
    return { short: compact, long: count > lines + 2 };
  }, [full, lines, box]);
  const folded = long && !expanded;

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      const fontSize = parseFloat(getComputedStyle(el).fontSize) || 14;
      setBox((old) =>
        old.width === width && old.fontSize === fontSize ? old : { width, fontSize },
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function toggle() {
    const [el, button] = [textRef.current!, toggleRef.current!];
    before.current = { height: el.offsetHeight, button: button.getBoundingClientRect().top };
    setExpanded((v) => !v);
  }
  useLayoutEffect(() => {
    const [was, el] = [before.current, textRef.current!];
    before.current = null;
    if (!was) return;
    if (expanded || el.getBoundingClientRect().top >= 0) return unfold(el, was.height);
    // Nobody who has read all of it gets lost: the button stays where it was.
    window.scrollBy(0, toggleRef.current!.getBoundingClientRect().top - was.button);
    fadeOver(el);
  }, [expanded]);

  async function runTranslate() {
    setTranslate({ phase: 'working' });
    const result = await translateOnDevice(text);
    setTranslate(result ? { phase: 'done', result } : { phase: 'failed' });
    setShowOriginal(false);
  }

  return (
    <div class={`notes${folded ? ' notes--clamped' : ''}`} style={{ '--lines': String(lines) }}>
      <p class="notes__text" ref={textRef} lang={translated ? 'en' : translation?.source}>
        {folded ? short : full}
      </p>
      <div class="notes__actions">
        {long ? (
          <button
            type="button"
            class="notes__toggle"
            aria-expanded={expanded}
            ref={toggleRef}
            onClick={toggle}
          >
            {expanded ? 'Show less' : 'Show more'}
          </button>
        ) : null}
        {foreign ? (
          translation ? (
            <span class="translate translate--done">
              <TranslateIcon size={14} />
              <span>
                {showOriginal
                  ? `Original (${languageName(translation.source)})`
                  : `Translated from ${languageName(translation.source)}`}
              </span>
              <button
                type="button"
                class="notes__toggle"
                onClick={() => setShowOriginal((v) => !v)}
              >
                {showOriginal ? 'Show translation' : 'Show original'}
              </button>
            </span>
          ) : canTranslateOnDevice() && translate.phase !== 'failed' ? (
            <button
              type="button"
              class="translate"
              disabled={translate.phase === 'working'}
              onClick={runTranslate}
            >
              <TranslateIcon size={14} />
              <span aria-live="polite">
                {translate.phase === 'working' ? 'Translating…' : 'Translate to English'}
              </span>
            </button>
          ) : (
            <a
              class="translate"
              href={googleTranslateUrl(text)}
              target="_blank"
              rel="noopener noreferrer"
              title="Opens Google Translate in a new tab"
            >
              <TranslateIcon size={14} />
              <span>{translate.phase === 'failed' ? 'Translate with Google' : 'Translate'}</span>
              <ExternalIcon size={11} />
            </a>
          )
        ) : null}
        {children}
      </div>
    </div>
  );
}
