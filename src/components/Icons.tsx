/** Inline SVG icons. All are decorative; accessible names live on the controls that use them. */

import type { ComponentChild } from 'preact';
import { BEANIE } from '../lib/seasonal/beanie.ts';
import { SAGS } from '../lib/seasonal/hatParts.ts';
import { EAR_COLORS, LOGO_EARS, ON_LOGO } from '../lib/seasonal/logoHats.ts';
import type { LogoHatKind } from '../lib/seasonal/logoHats.ts';
import { pathOf } from '../lib/seasonal/shapes.ts';
import {
  BANDS,
  domeShape,
  featherShape,
  fromTheSides,
  TURKEY_HAT,
} from '../lib/seasonal/turkeyTail.ts';

interface IconProps {
  size?: number;
  class?: string;
}

function base(size: number | undefined, className?: string) {
  return {
    width: size ?? 16,
    height: size ?? 16,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 2,
    'stroke-linecap': 'round' as const,
    'stroke-linejoin': 'round' as const,
    'aria-hidden': true,
    class: className,
  };
}

export function SearchIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  );
}

export function ChevronDownIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c ?? 'chevron')}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function ChevronLeftIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="m15 6-6 6 6 6" />
    </svg>
  );
}

export function ChevronRightIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function ArrowRightIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function ArrowLeftIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function SnowflakeIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17" />
      <path d="m9 3.5 3 3 3-3M9 20.5l3-3 3 3M2.6 11l4.1-1.1L5.6 5.8M21.4 13l-4.1 1.1 1.1 4.1M5.6 18.2l1.1-4.1L2.6 13M18.4 5.8l-1.1 4.1 4.1 1.1" />
    </svg>
  );
}

export function LeafIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="m12 1.8 1.6 3.4 2.2-.6-.8 4.4 2.4-2 .8 1.8 3.6-.4-1.4 2.8 1.6 1.5-4 2.6.4 2.2H5.6l.4-2.2-4-2.6 1.6-1.5L2.2 8.4l3.6.4L6.6 7 9 9l-.8-4.4 2.2.6Z" />
      <path d="M12 22v-9.5" />
    </svg>
  );
}

export function HeartIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M12 20.5C7 16.8 3 13.3 3 8.9 3 6 5.2 4 7.8 4c1.7 0 3.3.9 4.2 2.6C12.9 4.9 14.5 4 16.2 4 18.8 4 21 6 21 8.9c0 4.4-4 7.9-9 11.6Z" />
    </svg>
  );
}

export function EggIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M12 2.4c3.9 0 7.3 5.6 7.3 10.9 0 4.9-3.2 8.3-7.3 8.3s-7.3-3.4-7.3-8.3C4.7 8 8.1 2.4 12 2.4Z" />
      <path d="m5.2 14.2 2.3-2.5 2.3 2.5 2.2-2.5 2.2 2.5 2.3-2.5 2.3 2.5" />
    </svg>
  );
}

/** Two eyes that don't quite look at the same thing. */
export function GooglyIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)} stroke-width="1.7">
      <circle cx="6.95" cy="12.6" r="5.9" />
      <circle cx="17.9" cy="11.2" r="5.1" />
      <circle cx="8.7" cy="14.4" r="2.3" fill="currentColor" stroke="none" />
      <circle cx="16.4" cy="9.7" r="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PumpkinIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M12 7.2c1-.7 2.2-1 3.6-1 3.8 0 6.4 3.1 6.4 7.2 0 4.3-2.7 7.6-6.3 7.6-1.4 0-2.6-.3-3.7-.9-1.1.6-2.3.9-3.7.9C4.7 21 2 17.7 2 13.4 2 9.3 4.6 6.2 8.4 6.2c1.4 0 2.6.3 3.6 1Z" />
      <path d="M12 7c0-1.8-.4-3-1.7-4.2L13.2 2" />
      <path d="m6.7 12.8 1.7-2.3 1.7 2.3ZM13.9 12.8l1.7-2.3 1.7 2.3ZM6.7 15.9l1.9 1.1 1.7-1 1.7 1 1.7-1 1.7 1 1.9-1.1" />
    </svg>
  );
}

/** Its tail behind it, like a wheel. */
export function TurkeyIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path
        d="M8 17 3.2 15.2M8.2 14.5 4.3 9.5M10 12.5 8.7 4.8M14 12.5l1.3-7.7M15.8 14.5l3.9-5M16 17l4.8-1.8"
        stroke-width="3.7"
        opacity="0.5"
      />
      <path
        d="M12 7.3a3 3 0 0 0-3 3c0 1.9-2.3 3.3-2.3 6.2 0 3.1 2.3 5 5.3 5s5.3-1.9 5.3-5c0-2.9-2.3-4.3-2.3-6.2a3 3 0 0 0-3-3Zm-1.4 4.2h2.8L12 14.3ZM10.3 9.5h1v1h-1Zm2.4 0h1v1h-1Z"
        fill="currentColor"
        fill-rule="evenodd"
        stroke="none"
      />
    </svg>
  );
}

export function BalloonIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M12 2.5c-3.7 0-6.4 2.8-6.4 6.5 0 4.2 3.1 7.7 6.4 7.7s6.4-3.5 6.4-7.7c0-3.7-2.7-6.5-6.4-6.5Z" />
      <path d="m10.5 19.1 1.5-2.4 1.5 2.4ZM12 19.1c0 1.3-1.3 1.3-1.3 2.6" />
      <path d="M9 8.7c.2-1.5 1.1-2.5 2.4-2.8" />
    </svg>
  );
}

export function FireworkIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M12 6.2V2.5M8.8 9H5M19 9h-3.8M9.7 6.7 7.4 4.4M14.3 6.7l2.3-2.3M9.7 11.3l-2.3 2.3M14.3 11.3l2.3 2.3" />
      <path d="M12 12.5c0 3-.4 6-2 9" />
      <circle cx="3" cy="4.5" r="0.5" fill="currentColor" />
      <circle cx="21" cy="4.5" r="0.5" fill="currentColor" />
      <circle cx="20" cy="15" r="0.5" fill="currentColor" />
      <circle cx="4" cy="15" r="0.5" fill="currentColor" />
    </svg>
  );
}

export function PaletteIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M12 3a9 9 0 1 0 0 18h1.6a2.4 2.4 0 0 0 1.8-4 2.4 2.4 0 0 1 1.8-4H20a2 2 0 0 0 2-2c0-4.6-4.5-8-10-8Z" />
      <circle cx="7.5" cy="11.5" r="0.6" fill="currentColor" />
      <circle cx="10.5" cy="7.8" r="0.6" fill="currentColor" />
      <circle cx="15" cy="7.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function GitHubIcon({ size }: IconProps) {
  return (
    <svg width={size ?? 16} height={size ?? 16} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

export function StarIcon({ size, filled = false }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(size)} fill={filled ? 'currentColor' : 'none'}>
      <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9Z" />
    </svg>
  );
}

export function ExternalIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

export function CloseIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function CopyIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

/** It is drawn when it shows up. */
export function CheckIcon({ size }: IconProps) {
  return (
    <svg {...base(size, 'check')}>
      <path d="m4 12.5 5 5L20 6.5" pathLength={1} />
    </svg>
  );
}

export function AlertIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M12 3 2.5 20h19L12 3Z" />
      <path d="M12 10v4m0 3.5v.5" />
    </svg>
  );
}

export function PlusIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function RefreshIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M21 12a9 9 0 1 1-2.6-6.4" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

/** Lines from long to short, for an order. */
export function SortIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M4 7h16M4 12h11M4 17h6" />
    </svg>
  );
}

export function GridIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </svg>
  );
}

export function CalendarIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 2.5V6M16 2.5V6" />
    </svg>
  );
}

export function QuoteIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M20.5 11.5c0 4-3.8 7-8.5 7-1.2 0-2.3-.2-3.4-.5L4 20l1.2-3.7c-1.1-1.3-1.7-3-1.7-4.8 0-4 3.8-7 8.5-7s8.5 3 8.5 7Z" />
      <path d="M8.5 10h7M8.5 13.3h4.5" />
    </svg>
  );
}

export function PulseIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M3 12h4l2.5-6 5 12L17 12h4" />
    </svg>
  );
}

/** The red part of a Santa hat, and its fur: lots of round tufts next to each other. */
const HAT =
  'M-8.7 0C-8.1-2.4-7.1-9.1-5.3-12.3-3.6-15.5-.6-18.8 1.8-19.6 4.2-20.5 7-19.5 9.1-17.5 11.3-15.4 13.8-9 14.8-7.3L12.2-5.8C10.7-7.7 9.2-9 7.9-9.9L8.7 0Z';
const TUFTS = { fill: 'none', 'stroke-linecap': 'round', 'stroke-dasharray': '0 1' } as const;

/** The same as Dan has (see danHats.ts), like all of these. */
function SantaHat() {
  return (
    <>
      <path d={HAT} fill="#a81f2e" />
      <path d={HAT} fill="#dc3340" transform="translate(-1.4 -.6)" />
      <path
        d="M10.2-8.4C8.4-10.3 6.6-11.6 4.6-11.4"
        fill="none"
        stroke="#a81f2e"
        stroke-width="1.4"
        stroke-linecap="round"
      />
      <path
        d="M-4.4-8.1C-4-9.2-3.1-13.1-1.7-14.7-.3-16.4 2.9-17.6 3.8-18.2"
        fill="none"
        stroke="#ee6a70"
        stroke-width="1.4"
        stroke-linecap="round"
      />
      {(['#c3cfdd', '#ffffff'] as const).map((color, light) => (
        <g key={color} stroke={color} transform={light ? 'translate(-.3 -.15)' : undefined}>
          <circle cx="13.5" cy="-6.6" r="2.8" fill={color} />
          <circle
            {...TUFTS}
            cx="13.5"
            cy="-6.6"
            r="2.8"
            pathLength="9"
            stroke-width={2.7 - 1.2 * light}
          />
          <path
            {...TUFTS}
            d="M-8.7 0Q0 2.9 8.7 0"
            pathLength="8"
            stroke-width={5.6 - 1.2 * light}
          />
        </g>
      ))}
    </>
  );
}

/** For AppWatch's birthday: a cone of paper with dots all over it, and a tassel. */
function PartyHat() {
  return (
    <>
      <g fill="none" stroke-width="1.4" stroke-linecap="round">
        <path d="M0-17Q-2.6-20.4-5.2-19.2M0-17Q2.6-20.4 5.2-19.2" stroke="#fff3c4" />
        <path d="M0-17Q-1.2-21.4-3-22M0-17Q1.2-21.4 3-22" stroke="#f2609c" />
        <path d="M0-17V-22.6" stroke="#9c2a63" />
      </g>
      <path d="M-7.8 0-.7-18H.7L7.8 0Q0 3.4-7.8 0Z" fill="#9c2a63" />
      <path d="M-6.6-.4-.6-16.8H-.1L5.8-.1Q0 2-6.6-.4Z" fill="#f2609c" />
      <g fill="#fff3c4">
        <circle cx="-1.6" cy="-3.6" r="1.5" />
        <circle cx="3.4" cy="-3.2" r="1.35" />
        <circle cx="-.1" cy="-8.4" r="1.4" />
        <circle cx="-3.6" cy="-7" r=".9" />
        <circle cx="1" cy="-12.8" r="1" />
      </g>
      <path {...TUFTS} d="M-7.8.1Q0 3.5 7.8.1" pathLength="8" stroke="#fff3c4" stroke-width="2.4" />
    </>
  );
}

/** For the Fourth of July: a tall one with stripes, and stars on its band. */
function TopHat() {
  return (
    <>
      <ellipse rx="13.2" ry="2.72" fill="#182a63" />
      <ellipse cx="-.9" cy="-.4" rx="12.1" ry="2.2" fill="#27408b" />
      <path d="M-8.9 0-9.9-16.6H9.9L8.9 0A8.9 2.14 0 0 1-8.9 0Z" fill="#fff" />
      <path
        d="M0-14.2 3.4-14.4 3 2 0 2.1ZM6.4-14.8 8.6-15.4 7.7 1.1 5.7 1.6ZM-6.4-14.8-3.4-14.4-3 2-5.7 1.6ZM-9.8-16.2-8.6-15.4-7.7 1.1-8.8.4Z"
        fill="#d9323f"
      />
      <path d="M-9.2-5.4A9.2 2.2 0 0 0 9.2-5.4L8.9 0A8.9 2.14 0 0 1-8.9 0Z" fill="#27408b" />
      <path
        d="M0-2.7.45-1.2 1.9-1.2.75-.3 1.2 1.1 0 .25-1.2 1.1-.75-.3-1.9-1.2-.45-1.2ZM6.4-3.2 6.7-1.8 7.7-1.8 6.9-1 7.2.4 6.4-.4 5.6.4 5.9-1 5.1-1.8 6.1-1.8ZM-6.4-3.2-6.1-1.8-5.1-1.8-5.9-1-5.6.4-6.4-.4-7.2.4-6.9-1-7.7-1.8-6.7-1.8Z"
        fill="#fff"
      />
      <path d="M4.7 1.8Q6.2-8.3 5.5-16.6H9.9L8.9 0Q7.4 1.4 4.7 1.8Z" fill="#0d1a40" opacity=".2" />
      <ellipse cy="-16.6" rx="9.9" ry="2.38" fill="#2b55b4" />
    </>
  );
}

/** For Halloween: that of a witch, whose tip hangs over. */
function WitchHat() {
  return (
    <>
      <path d="M-17.2 1.7C-11-3.6 11-3.6 17.2 1.7 11.5 3.3-11.5 3.3-17.2 1.7Z" fill="#35206a" />
      <path d="M-17 1.3C-11.5-3.5 9.5-3.5 15.8 1.1 10.5 2.2-11.5 2.3-17 1.300Z" fill="#5b3aa6" />
      <path
        d="M-9 1C-8.9-.1-8.8-3.5-8.2-5.8-7.6-8-6.5-10.3-5.4-12.4-4.3-14.5-3.1-16.5-1.6-18.1 0-19.7 1.9-21.3 3.9-21.9 5.9-22.6 9.4-22.1 10.4-22.100A1.2 1.2 0 0 1 10.6-19.900C10-19.4 7.8-18 7-17 6.2-16 6-15 5.9-13.8 5.7-12.6 5.8-11.3 6.1-9.9 6.4-8.5 7.2-6.9 7.7-5.4 8.2-3.9 8.8-1.7 9-1Q0 2.4-9 1Z"
        fill="#35206a"
      />
      <path
        d="M-8.4.9C-8.3-.2-8.2-3.6-7.6-5.8-7-8-5.9-10.2-4.8-12.3-3.7-14.3-2.5-16.3-1-17.8.5-19.4 2.3-20.8 4.2-21.4 6.1-22.1 9.4-21.5 10.5-21.5 8.5-20.6 5.7-19.7 4.6-18.5 3.7-17.5 3.5-16.3 3.3-15.1 3.1-13.8 3.2-12.4 3.5-10.9 3.8-9.5 4.6-7.8 5-6.3 5.5-4.8 6.2-2.6 6.4-1.800Q0 2-8.4.9Z"
        fill="#5b3aa6"
      />
      <path
        d="M-4-8.800Q-2.3-13.6.4-17.7"
        fill="none"
        stroke="#8463cf"
        stroke-width="1.4"
        stroke-linecap="round"
      />
      <path d="M-8.7-4.500Q0-1.9 8.1-4.300L9-1Q0 2.4-9 1Z" fill="#ff8d2e" />
      <path
        d="M-2.3-3.200H2.300V1.100H-2.300Z"
        fill="#bf5a10"
        stroke="#ffd968"
        stroke-width="1.3"
      />
    </>
  );
}

/** For Thanksgiving: with the face of a turkey, and its tail behind that. */
function TurkeyHat() {
  const { color, shade, beak, beakShade, red, redShade, tail, half, high, eyes } = TURKEY_HAT;
  return (
    <>
      <g transform={`translate(0 ${-tail.up}) scale(${tail.size})`}>
        {fromTheSides(tail.count).map((step) => {
          const angle = (step * 2 * tail.spread * 180) / Math.PI / (tail.count - 1);
          return (
            <g key={step} transform={`rotate(${angle.toFixed(1)})`}>
              {BANDS.map((band) => (
                <path
                  key={band.color}
                  d={pathOf(featherShape(band.long, band.wide))}
                  fill={band.color}
                />
              ))}
            </g>
          );
        })}
      </g>
      <path d={pathOf(domeShape(half, high))} fill={shade} />
      <path
        d={pathOf(domeShape(half - 0.9, high - 0.8))}
        fill={color}
        transform="translate(-.4 -.5)"
      />
      <g stroke-linecap="round" stroke-width="1.900">
        <path d="M-1.100-1.800V1.600M1.100-1.800V.8" stroke={redShade} stroke-width="2.900" />
        <path d="M-1.100-1.800V1.600M1.100-1.800V.8" stroke={red} />
      </g>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * eyes.aside} ${1.1 - eyes.up})`}>
          <circle r={eyes.r + 0.45} fill={shade} />
          <circle r={eyes.r} fill="#fff" />
          <circle r="1.250" cy=".2" fill="#23272e" />
        </g>
      ))}
      <path
        d="M-2.700-3.800Q0-5.400 2.700-3.800 .5-2.200 0-.3-.5-2.200-2.700-3.800Z"
        fill={beak}
        stroke={beakShade}
        stroke-width=".9"
        stroke-linejoin="round"
      />
    </>
  );
}

/** For April Fools' Day: in four colors, with a propeller that turns now and then. */
function Beanie() {
  const { half, high, panels, up, blade, blades, post, knob } = BEANIE;
  const [red, yellow, blue, green] = panels;
  const top = -high;
  /** From the top down to its edge, that far to the side, or the other way around. */
  const down = (x: number, low: number) => `C${0.6 * x} ${top} ${x} ${0.9 * top} ${x} ${low}`;
  const edge = 1.7 * SAGS;
  const inner = 0.707 * half;
  const panel = (from: number, to: number) => {
    const low = (x: number) => (Math.abs(x) === half ? 0 : x === 0 ? SAGS : 0.707 * SAGS);
    const back = `C${to} ${0.9 * top} ${0.6 * to} ${top} 0 ${top}`;
    return `M0 ${top}${down(from, low(from))}L${to} ${low(to)}${back}Z`;
  };
  return (
    <>
      <path d={`M0 ${top}V${top - up}`} stroke={post} stroke-width="1.7" />
      {(
        [
          [-half, -inner, blue],
          [-inner, 0, red],
          [0, inner, yellow],
          [inner, half, green],
        ] as const
      ).map(([from, to, [color, shade]]) => (
        <path key={from} d={panel(from, to)} fill={color} stroke={shade} stroke-width=".6" />
      ))}
      <path
        d={`M${-half} 0Q0 ${edge} ${half} 0`}
        fill="none"
        stroke="#1f2940"
        stroke-width="1.6"
        opacity=".25"
      />
      <path
        d={`M${-0.66 * half} ${0.62 * top}Q${-0.5 * half} ${0.86 * top} ${-0.2 * half} ${0.9 * top}`}
        fill="none"
        stroke="#fff"
        stroke-width="1.3"
        stroke-linecap="round"
        opacity=".45"
      />
      <g class="logo__propeller" transform={`translate(0 ${top - up})`}>
        <g class="logo__blades" stroke-linecap="round">
          {blades.map(([color, shade], index) => (
            <g key={color} transform={index === 0 ? undefined : 'scale(-1 1)'}>
              <path d={`M1.3 0H${blade}`} stroke={shade} stroke-width="3.1" />
              <path d={`M1.3-.3H${blade}`} stroke={color} stroke-width="2" />
            </g>
          ))}
        </g>
        <circle r="1.7" cy="-.4" fill={knob} stroke="#2456b4" stroke-width=".5" />
      </g>
    </>
  );
}

/** For Easter. The logo's ring hides their roots. */
function BunnyEars({ fresh }: { fresh: boolean }) {
  const { fur, edge, inside } = EAR_COLORS;
  return (
    <>
      {LOGO_EARS.map((ear) => (
        <g
          key={ear.x}
          transform={`translate(${ear.x}) rotate(${ear.tilt}) scale(${ear.wide} ${ear.high})`}
        >
          <g class={fresh ? 'logo__ear-fresh' : undefined}>
            <path d={pathOf(ear.fur)} fill={fur} stroke={edge} stroke-width=".8" />
            <path d={pathOf(ear.inside)} fill={inside} />
          </g>
        </g>
      ))}
    </>
  );
}

/** What the logo wears, and whether Dan has just put it on. Then it wobbles. */
export interface LogoHat {
  kind: LogoHatKind;
  fresh: boolean;
}

function HatOnLogo({ kind, fresh }: LogoHat) {
  const { x, y, tilt, size } = ON_LOGO[kind];
  return (
    <g class="logo__hat" transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`}>
      <g class={fresh && kind !== 'ears' ? 'logo__hat-fresh' : undefined}>
        {kind === 'santa' ? (
          <SantaHat />
        ) : kind === 'party' ? (
          <PartyHat />
        ) : kind === 'top' ? (
          <TopHat />
        ) : kind === 'witch' ? (
          <WitchHat />
        ) : kind === 'turkey' ? (
          <TurkeyHat />
        ) : kind === 'beanie' ? (
          <Beanie />
        ) : (
          <BunnyEars fresh={fresh} />
        )}
      </g>
    </g>
  );
}

/** The AppWatch mark: a watch/radar ring with a sweep, in the brand blue. */
export function LogoIcon({
  size = 26,
  hat = null,
  rider = null,
}: IconProps & {
  hat?: LogoHat | null;
  /** Who sits on top of it. */
  rider?: ComponentChild;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden class="logo">
      {hat?.kind === 'ears' && <HatOnLogo {...hat} />}
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="8"
        fill="none"
        stroke="var(--logo-ring)"
        stroke-width="2"
      />
      <circle
        cx="16"
        cy="16"
        r="8.5"
        fill="none"
        stroke="var(--logo-ring)"
        stroke-width="2"
        opacity="0.4"
      />
      <path
        class="logo__sweep"
        d="M16 7.5a8.5 8.5 0 0 1 8.5 8.5"
        fill="none"
        stroke="var(--logo-ring)"
        stroke-width="2.5"
        stroke-linecap="round"
      />
      <circle cx="16" cy="16" r="2.6" fill="var(--logo-ring)" />
      {hat && hat.kind !== 'ears' && <HatOnLogo {...hat} />}
      {rider}
    </svg>
  );
}

export function TranslateIcon({ size, class: c }: IconProps) {
  return (
    <svg {...base(size, c)}>
      <path d="M4 5h9M8.5 3v2M6 5c.6 3.4 2.9 6 6 7.5M11 5c-.8 3.6-3.4 6.5-7 8" />
      <path d="m12.5 21 4-10 4 10M14 17.5h5" />
    </svg>
  );
}
