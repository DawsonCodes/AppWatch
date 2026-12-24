import type { ThemeId } from '../lib/theme.ts';
import { THEMES } from '../lib/theme.ts';
import { Dropdown } from './Dropdown.tsx';
import { GitHubIcon, LogoIcon, PaletteIcon, SnowflakeIcon } from './Icons.tsx';

interface HeaderProps {
  theme: ThemeId;
  onThemeChange: (theme: ThemeId, origin: HTMLElement | null) => void;
  shortVersions: boolean;
  onShortVersionsChange: (on: boolean) => void;
  /** Whether the logo wears its Santa hat. */
  hat: boolean;
  /** Whether it's snowing, or null outside snow season (no button then). */
  snow: boolean | null;
  onSnowChange: (on: boolean) => void;
  /** New Year's Day: the same button turns off the fireworks. */
  fireworks: boolean;
}

/** An on/off row for the theme menu. */
function SwitchRow({
  label,
  description,
  on,
  onToggle,
}: {
  label: string;
  description: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button type="button" role="switch" aria-checked={on} class="switch-row" onClick={onToggle}>
      <span class="switch-row__text">
        <span class="switch-row__label">{label}</span>
        <span class="switch-row__desc">{description}</span>
      </span>
      <span class={`switch${on ? ' is-on' : ''}`} aria-hidden="true">
        <span class="switch__thumb" />
      </span>
    </button>
  );
}

export function Header({
  theme,
  onThemeChange,
  shortVersions,
  onShortVersionsChange,
  hat,
  snow,
  onSnowChange,
  fireworks,
}: HeaderProps) {
  const current = THEMES.find((option) => option.id === theme);
  return (
    <header class="site-header">
      <div class="site-header__inner">
        <a class="brand" href="#" aria-label="AppWatch home">
          <LogoIcon size={28} hat={hat} />
          <span class="brand__name">
            <span class="brand__app">App</span>
            <span class="brand__watch">Watch</span>
          </span>
        </a>

        <div class="site-header__actions">
          {snow !== null ? (
            <button
              type="button"
              class={`icon-button snow-toggle${snow ? ' is-on' : ''}`}
              aria-pressed={snow}
              aria-label={fireworks ? 'Snow and fireworks' : 'Snow'}
              title={`Turn snow${fireworks ? ' and fireworks' : ''} ${snow ? 'off' : 'on'}`}
              onClick={() => onSnowChange(!snow)}
            >
              <SnowflakeIcon size={17} />
            </button>
          ) : null}
          <Dropdown
            label="Theme"
            options={THEMES.map(({ id, label, description }) => ({
              value: id,
              label,
              description,
              icon: <span class={`swatch swatch--${id}`} aria-hidden="true" />,
            }))}
            value={theme}
            onChange={onThemeChange}
            align="end"
            buttonClass="dropdown__button--theme"
            footer={
              <SwitchRow
                label="Short version numbers"
                description="26.19 instead of 26.19.0+rc3-2026…"
                on={shortVersions}
                onToggle={() => onShortVersionsChange(!shortVersions)}
              />
            }
            buttonContent={
              <>
                <PaletteIcon size={16} />
                <span class="theme-label">{current?.label ?? 'Theme'}</span>
              </>
            }
          />
          <a
            class="icon-button"
            href="https://github.com/DawsonCodes/AppWatch"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="AppWatch on GitHub (opens in a new tab)"
            title="AppWatch on GitHub"
          >
            <GitHubIcon size={17} />
          </a>
        </div>
      </div>
    </header>
  );
}
