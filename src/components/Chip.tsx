import { CheckIcon } from './Icons.tsx';

interface ChipProps {
  on: boolean;
  onToggle: () => void;
  children: string;
}

/** A filter that is on or off. */
export function Chip({ on, onToggle, children }: ChipProps) {
  return (
    <button type="button" class={`chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={onToggle}>
      <CheckIcon size={13} />
      {children}
    </button>
  );
}
