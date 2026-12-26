/** What the charts of the site are made of: thin marks, and a readout for the one that is picked. */

import type { ComponentChildren, JSX, RefObject } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { currentTheme } from '../lib/theme.ts';

/** Track an element's content width (charts are drawn at real pixel size). */
export function useWidth(): [RefObject<HTMLDivElement>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/** Whether something got the focus from the keyboard, not by a press or by coming back to it. */
export const isByKeyboard = ({ target }: Event): boolean =>
  (target as Element).matches(':focus-visible');

export interface Tip {
  /** Its middle, and its upper edge. */
  x: number;
  y: number;
  /** Its upper left corner, if there is enough room to the right of that. */
  beside?: { x: number; y: number };
  value: ComponentChildren;
  label: ComponentChildren;
}

interface TooltipProps {
  tip: Tip | null;
  width: number;
  /** For something that is read out anyway, like the name of a link. */
  quiet?: boolean;
  /** On one line, where a title is right above the chart. */
  flat?: boolean;
}

/** Readout for the picked mark: value first (strong), label second. Clamped inside the chart. */
export function Tooltip({ tip, width, quiet = false, flat = false }: TooltipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(0);
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    if (!tip || !ref.current) return;
    const w = ref.current.offsetWidth;
    const { beside } = tip;
    const fits = beside && beside.x + w <= width;
    setLeft(fits ? beside.x : Math.min(Math.max(tip.x - w / 2, 0), Math.max(0, width - w)));
    setTop(fits ? beside.y : tip.y);
  }, [tip, width]);
  // The live region stays on the page, or screen readers would miss the first readout.
  return (
    <div {...(quiet ? { 'aria-hidden': true } : { role: 'status' })}>
      {tip ? (
        <div
          class={`chart-tip${flat ? ' chart-tip--flat' : ''}`}
          ref={ref}
          style={{ left: `${left}px`, top: `${top}px` }}
        >
          <strong class="chart-tip__value">{tip.value}</strong>{' '}
          <span class="chart-tip__label">{tip.label}</span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Keyboard + pointer selection for a row of marks: one tab stop, arrow
 * keys move between marks (beginning at `start`), Escape clears; the pointer
 * picks the mark at its place (`markAt`, from an x inside the plot). A tapped
 * mark stays picked until something else is tapped.
 */
export function useActive(count: number, start: number, markAt: (x: number) => number) {
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    if (active !== null && active >= count) setActive(null);
  }, [count, active]);
  const onKeyDown = (event: KeyboardEvent) => {
    if (count === 0) return;
    let next: number | null;
    if (event.key === 'ArrowRight')
      next = active === null ? start : Math.min(count - 1, active + 1);
    else if (event.key === 'ArrowLeft') next = active === null ? start : Math.max(0, active - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else if (event.key === 'Escape') next = null;
    else return;
    event.preventDefault();
    setActive(next);
  };
  const pick = (event: JSX.TargetedPointerEvent<HTMLElement>) => {
    const mark = markAt(event.clientX - event.currentTarget.getBoundingClientRect().left);
    setActive(mark >= 0 && mark < count ? mark : null);
  };
  return {
    active,
    plotProps: {
      tabIndex: 0,
      onKeyDown,
      onFocus: () => setActive((a) => a ?? start),
      onBlur: () => setActive(null),
      onPointerDown: pick,
      onPointerMove: pick,
      onPointerLeave: (event: JSX.TargetedPointerEvent<HTMLElement>) => {
        if (event.pointerType !== 'touch') setActive(null);
      },
      // The touch turned out to be a scroll.
      onPointerCancel: () => setActive(null),
    },
  };
}

/** A column with a 4px rounded top and a square base. In MS Paint, nothing is round. */
export function columnPath(x: number, y: number, w: number, h: number): string {
  const r = currentTheme() === 'ms-paint' ? 0 : Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/** "34%"; small chances don't round to nothing. */
export function percent(chance: number): string {
  if (chance > 0 && chance < 0.01) return '<1%';
  if (chance > 0.99 && chance < 1) return '>99%';
  return `${Math.round(chance * 100)}%`;
}
