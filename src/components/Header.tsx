import type { ComponentChild } from 'preact';
import { seasonPop } from '../lib/motion.ts';
import type { SeasonIcon } from '../lib/motion.ts';
import type { ThemeId } from '../lib/theme.ts';
import { THEMES } from '../lib/theme.ts';
import { Dropdown } from './Dropdown.tsx';
import {
  BalloonIcon,
  EggIcon,
  FireworkIcon,
  GitHubIcon,
  GooglyIcon,
  HeartIcon,
  LeafIcon,
  LogoIcon,
  PaletteIcon,
  PumpkinIcon,
  SnowflakeIcon,
  TurkeyIcon,
} from './Icons.tsx';
import type { LogoHat } from './Icons.tsx';
import { Rolling } from './Rolling.tsx';

const SEASON_ICONS: Record<SeasonIcon, typeof SnowflakeIcon> = {
  snow: SnowflakeIcon,
  leaves: LeafIcon,
  pumpkins: PumpkinIcon,
  turkey: TurkeyIcon,
  hearts: HeartIcon,
  eggs: EggIcon,
  pranks: GooglyIcon,
  balloons: BalloonIcon,
  fireworks: FireworkIcon,
};

export interface SeasonToggle {
  icon: SeasonIcon;
  label: string;
  /** How many of them someone has found, if that is counted. */
  count?: { found: number; total: number } | null;
  on: boolean;
  onChange: (on: boolean) => void;
}

interface HeaderProps {
  theme: ThemeId;
  onThemeChange: (theme: ThemeId, origin: HTMLElement | null) => void;
  shortVersions: boolean;
  onShortVersionsChange: (on: boolean) => void;
  hat: LogoHat | null;
  /** Who sits on the logo. */
  rider: ComponentChild;
  /** The button for what the season brings, or null when there is nothing to turn off. */
  season: SeasonToggle | null;
  /** Whether Dan is around, and what he is up to today. */
  dan: { on: boolean; description: string };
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
  rider,
  season,
  dan,
  onDanChange,
}: HeaderProps) {
  const current = THEMES.find((option) => option.id === theme);
  const SeasonIcon = season && SEASON_ICONS[season.icon];
  const count = season?.on ? season.count : null;
  return (
    <header class="site-header">
      <div class="site-header__inner">
        <a class="brand" href="#" aria-label="AppWatch home">
          <LogoIcon size={28} hat={hat} rider={rider} />
          <span class="brand__name">
            <span class="brand__app">App</span>
            <span class="brand__watch">Watch</span>
          </span>
        </a>

        <div class="site-header__actions">
          {season && SeasonIcon ? (
            <button
              type="button"
              class={`icon-button season-toggle season-toggle--${season.icon}${season.on ? ' is-on' : ''}`}
              aria-pressed={season.on}
              aria-label={
                count ? `${season.label}, ${count.found} of ${count.total} found` : season.label
              }
              title={`Turn ${season.label.toLowerCase()} ${season.on ? 'off' : 'on'}`}
              onClick={(event) => {
                if (!season.on) seasonPop(event.currentTarget.firstElementChild, season.icon);
                season.onChange(!season.on);
              }}
            >
              <SeasonIcon size={17} />
              {count ? (
                <Rolling class="season-toggle__count" text={`${count.found}/${count.total}`} />
              ) : null}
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
                <SwitchRow
                  label="Dan"
                  description={dan.description}
                  on={dan.on}
                  onToggle={() => onDanChange(!dan.on)}
                />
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
