import { useEffect, useRef } from 'preact/hooks';
import { leave } from '../lib/motion.ts';
import { CloseIcon } from './Icons.tsx';

export interface ToastMessage {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}

/**
 * A short message at the bottom of the screen. It goes away on its own after
 * a few seconds (the timer pauses while it's hovered or focused) or when
 * dismissed.
 */
export function Toast({ toast, onDone }: { toast: ToastMessage; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const duration = toast.action ? 7000 : 4500;
  const go = () => leave(ref.current, onDone);

  const start = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(go, duration);
  };
  const pause = () => clearTimeout(timer.current);

  useEffect(() => {
    start();
    return pause;
  }, [toast.id]);

  return (
    <div
      ref={ref}
      class="toast"
      role="status"
      onMouseEnter={pause}
      onMouseLeave={start}
      onFocusIn={pause}
      onFocusOut={start}
    >
      <span class="toast__text">{toast.text}</span>
      {toast.action ? (
        <button
          type="button"
          class="toast__action"
          onClick={() => {
            toast.action?.run();
            go();
          }}
        >
          {toast.action.label}
        </button>
      ) : null}
      <button
        type="button"
        class="icon-button icon-button--small"
        aria-label="Dismiss"
        onClick={go}
      >
        <CloseIcon size={14} />
      </button>
    </div>
  );
}
