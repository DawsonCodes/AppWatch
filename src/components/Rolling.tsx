import { useLayoutEffect, useRef } from 'preact/hooks';
import { rollOver } from '../lib/motion.ts';

interface RollingProps {
  text: string;
  title?: string;
  class?: string;
}

/** A number or version that rolls over when it changes on the page. */
export function Rolling({ text, title, class: className = '' }: RollingProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(text);
  useLayoutEffect(() => {
    if (last.current !== text) rollOver(ref.current!);
    last.current = text;
  }, [text]);
  return (
    <span class={`rolling ${className}`} title={title} ref={ref}>
      {text}
    </span>
  );
}
