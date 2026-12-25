// @vitest-environment jsdom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ListingRecord } from '../src/components/ForecastCard.tsx';
import { ForecastCard } from '../src/components/ForecastCard.tsx';
import { cadenceOf } from '../src/lib/cadence.ts';
import type { Platform, VersionHistoryEntry } from '../src/shared/types.ts';

const DAY = 86_400_000;
/** A Monday, around noon wherever the tests run. */
const BASE = new Date(2026, 7, 3, 11, 20).getTime();
const at = (days: number) => new Date(BASE + days * DAY);

function weekly(count: number): VersionHistoryEntry[] {
  return Array.from({ length: count }, (_, i) => ({
    version: `1.${i}`,
    releaseDate: at(i * 7).toISOString(),
    releaseNotes: null,
    detectedAt: at(i * 7 + 0.04).toISOString(),
  })).reverse();
}

let root: HTMLDivElement;

beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(700);
  root = document.body.appendChild(document.createElement('div'));
});

afterEach(() => {
  render(null, root);
  root.remove();
  vi.restoreAllMocks();
});

function show(
  entries: VersionHistoryEntry[],
  day: number,
  record: ListingRecord | null = null,
  platform: Platform = 'mac',
): void {
  const id = platform === 'mac' ? 'mac:homebrew:app' : `${platform}:app`;
  const cadence = cadenceOf(id, { [id]: entries }, at(day));
  void act(() =>
    render(
      <ForecastCard cadence={cadence} record={record} platform={platform} now={at(day)} />,
      root,
    ),
  );
}

const text = (selector: string) => root.querySelector(selector)?.textContent ?? '';
const plot = () => root.querySelector<HTMLElement>('.forecast__chart .chart__plot')!;
const tip = () => text('.forecast__chart .chart-tip');

describe('ForecastCard', () => {
  it('names the likeliest day and its chance', () => {
    show(weekly(15), 100);
    expect(text('.forecast__title')).toMatch(/^Around Mon.* in 5 days$|^Around Mon.*in 5 days$/);
    expect(text('.forecast__detail')).toMatch(/^\d+% chance (on|by|between) /);
    expect(root.querySelectorAll('.chart__bar--likely')).toHaveLength(1);
    expect(text('.chart__value')).toMatch(/^\d+%$/);
    expect(text('.forecast__facts')).toContain('on Mondays');
  });

  it('says so when it is likely today', () => {
    show(weekly(15), 104.7);
    expect(text('.forecast__title')).toMatch(/^Likely (today|tomorrow)$/);
  });

  it('explains what is missing before the second update', () => {
    show(weekly(1), 3);
    expect(text('.forecast__title')).toBe('Not enough history yet');
    expect(text('.forecast__detail')).toBe('1 update recorded so far. Forecasts start after 2.');
    expect(root.querySelector('.forecast__chart')).toBeNull();
  });

  it('still shows the chances of an app that went quiet', () => {
    show(weekly(15), 420);
    expect(text('.forecast__title')).toBe('Gone quiet');
    expect(text('.forecast__detail')).toBe(
      'The last update was about 11 months ago. Before that, they came every ~7 days.',
    );
    expect(text('.chart__title')).toBe('Chance for each week');
    expect(text('.forecast__facts')).toContain('Next 30 days');
  });

  it('warns that Google Play may be behind', () => {
    show(weekly(15), 106, null, 'google');
    expect(text('.forecast__title')).toBe('May be out already');
    expect(text('.forecast__detail')).toMatch(/^\d+% chance by today(, \d+% by \w+.*)?$/);
    expect(text('.forecast__reason')).toBe('Google Play often shows updates a day or more late.');
  });

  it('shows how the last forecasts turned out', () => {
    show(weekly(15), 100, { replay: { results: '1101', medianErrorDays: 0 } });
    expect(text('.forecast__facts')).toContain('3 of 4 on time');
    expect(root.querySelectorAll('.forecast__results i')).toHaveLength(4);
    expect(root.querySelectorAll('.forecast__results .is-hit')).toHaveLength(3);
    expect(text('.forecast__notes')).toContain('was usually the right one');
  });

  it('can be read with the keyboard, day by day', () => {
    show(weekly(15), 100);
    const press = (key: string) =>
      act(() => void plot().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })));
    void press('Home');
    expect(tip()).toMatch(/% Today$/);
    void press('ArrowRight');
    expect(tip()).toMatch(/% Tomorrow$/);
    void press('End');
    expect(tip()).toMatch(/% After /);
    void press('Escape');
    expect(tip()).toBe('');
  });

  it('adds up to 100% over all columns', () => {
    show(weekly(15), 100);
    let sum = 0;
    for (let i = 0; i < 40; i++) {
      const key = i === 0 ? 'Home' : 'ArrowRight';
      void act(
        () => void plot().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })),
      );
      if (!tip().startsWith('<')) sum += Number.parseInt(tip(), 10);
      if (tip().includes('After')) break;
    }
    expect(sum).toBeGreaterThan(94);
    expect(sum).toBeLessThan(106);
  });

  it('keeps the day that was tapped', () => {
    show(weekly(15), 100);
    const send = (type: string) => {
      const event = new MouseEvent(type, { bubbles: true, clientX: 5 });
      Object.assign(event, { pointerType: 'touch' });
      void act(() => void plot().dispatchEvent(event));
    };
    send('pointerdown');
    send('pointerleave');
    void act(() => plot().focus());
    expect(tip()).toMatch(/% Today$/);
    send('pointercancel');
    expect(tip()).toBe('');
  });
});
