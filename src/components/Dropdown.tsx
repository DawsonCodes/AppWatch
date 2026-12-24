import type { ComponentChildren } from 'preact';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { CheckIcon, ChevronDownIcon } from './Icons.tsx';

export interface DropdownOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  /** Small leading visual, e.g. a theme swatch. */
  icon?: ComponentChildren;
}

interface DropdownProps<T extends string> {
  /** Accessible name for the whole control, e.g. "Sort apps" or "Theme". */
  label: string;
  options: readonly DropdownOption<T>[];
  value: T;
  /** Also receives the dropdown's button (the theme reveal grows from it). */
  onChange: (value: T, origin: HTMLElement | null) => void;
  /** What the closed button shows. Defaults to the selected option's label. */
  buttonContent?: ComponentChildren;
  align?: 'start' | 'end';
  buttonClass?: string;
  /** Extra controls under the options (e.g. a display switch); not part of the listbox. */
  footer?: ComponentChildren;
}

/**
 * Select-style dropdown (button + listbox popup). Keyboard follows the
 * WAI-ARIA listbox pattern: Enter/Space/ArrowDown open, arrows move,
 * Home/End jump, Escape closes and restores focus. Tab goes on to the extra
 * controls, if there are any; leaving the menu or a click outside closes it.
 */
export function Dropdown<T extends string>({
  label,
  options,
  value,
  onChange,
  buttonContent,
  align = 'start',
  buttonClass = '',
  footer,
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const selected = options.find((option) => option.value === value);

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, close]);

  const focusSelected = () => {
    const target =
      listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]') ??
      listRef.current?.querySelector<HTMLElement>('[role="option"]');
    target?.focus({ preventScroll: true });
  };
  // Before the next key arrives, or a quick Tab would be undone.
  useLayoutEffect(() => {
    if (open) focusSelected();
  }, [open]);

  function optionElements(): HTMLElement[] {
    return Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
  }

  function onButtonKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (open) focusSelected();
      else setOpen(true);
    }
  }

  function onMenuKeyDown(event: KeyboardEvent) {
    const items = optionElements();
    const index = items.indexOf(document.activeElement as HTMLElement);
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        items[Math.min(index + 1, items.length - 1)]?.focus();
        break;
      case 'ArrowUp':
        event.preventDefault();
        items[Math.max(index - 1, 0)]?.focus();
        break;
      case 'Home':
        event.preventDefault();
        items[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        items[items.length - 1]?.focus();
        break;
    }
  }

  return (
    <div
      class={`dropdown${open ? ' is-open' : ''}`}
      ref={rootRef}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          close(true);
        }
      }}
      onFocusOut={(event) => {
        const next = event.relatedTarget as Node | null;
        if (open && next && !rootRef.current?.contains(next)) close(false);
      }}
    >
      <button
        type="button"
        ref={buttonRef}
        class={`dropdown__button ${buttonClass}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={label}
        onClick={() => (open ? close(false) : setOpen(true))}
        onKeyDown={onButtonKeyDown}
      >
        <span class="dropdown__current">{buttonContent ?? selected?.label}</span>
        <ChevronDownIcon size={14} />
      </button>
      <div
        class={`dropdown__menu dropdown__menu--${align}`}
        hidden={!open}
        onKeyDown={onMenuKeyDown}
      >
        <div class="dropdown__list" id={menuId} role="listbox" aria-label={label} ref={listRef}>
          {options.map((option) => (
            <button
              type="button"
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              class="dropdown__option"
              tabIndex={-1}
              onClick={(event) => {
                const origin = buttonRef.current ?? event.currentTarget;
                close(true);
                if (option.value !== value) onChange(option.value, origin);
              }}
            >
              {option.icon ? <span class="dropdown__option-icon">{option.icon}</span> : null}
              <span class="dropdown__option-text">
                <span class="dropdown__option-label">{option.label}</span>
                {option.description ? (
                  <span class="dropdown__option-desc">{option.description}</span>
                ) : null}
              </span>
              <span class="dropdown__check" aria-hidden="true">
                <CheckIcon size={14} />
              </span>
            </button>
          ))}
        </div>
        {footer ? <div class="dropdown__footer">{footer}</div> : null}
      </div>
    </div>
  );
}
