import type { ThemeId } from '../lib/theme.ts';
import { THEMES } from '../lib/theme.ts';
import { Dropdown } from './Dropdown.tsx';
import { FireworkIcon, GitHubIcon, LogoIcon, PaletteIcon, SnowflakeIcon } from './Icons.tsx';

export interface SeasonToggle {
  icon: 'snow' | 'fireworks';
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

interface HeaderProps {
  theme: ThemeId;
  onThemeChange: (theme: ThemeId, origin: HTMLElement | null) => void;
  shortVersions: boolean;
  onShortVersionsChange: (on: boolean) => void;
  /** Whether the logo wears its Santa hat. */
  hat: boolean | 'new';
  /** The button for the snow or fireworks, or null when there are none to turn off. */
  season: SeasonToggle | null;
  /** Whether Dan is around, or null on days when he isn't. */
  dan: { on: boolean; description: string } | null;
  onDanChange: (on: boolean) => void;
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
  season,
  dan,
  onDanChange,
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
          {season ? (
            <button
              type="button"
              class={`icon-button season-toggle${season.on ? ' is-on' : ''}`}
              aria-pressed={season.on}
              aria-label={season.label}
              title={`Turn ${season.label.toLowerCase()} ${season.on ? 'off' : 'on'}`}
              onClick={() => season.onChange(!season.on)}
            >
              {season.icon === 'snow' ? <SnowflakeIcon size={17} /> : <FireworkIcon size={17} />}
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
              <>
                <SwitchRow
                  label="Short version numbers"
                  description="26.19 instead of 26.19.0+rc3-2026…"
                  on={shortVersions}
                  onToggle={() => onShortVersionsChange(!shortVersions)}
                />
                {dan === null ? null : (
                  <SwitchRow
                    label="Dan"
                    description={dan.description}
                    on={dan.on}
                    onToggle={() => onDanChange(!dan.on)}
                  />
                )}
              </>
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
