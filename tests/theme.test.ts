// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { columnPath } from '../src/components/Chart.tsx';
import {
  applyTheme,
  currentTheme,
  isThemeId,
  persistTheme,
  THEME_STORAGE_KEY,
} from '../src/lib/theme.ts';

describe('isThemeId', () => {
  it('accepts only the three real themes', () => {
    expect(isThemeId('gray-dark')).toBe(true);
    expect(isThemeId('light')).toBe(true);
    expect(isThemeId('ms-paint')).toBe(true);
    expect(isThemeId('dark')).toBe(false);
    expect(isThemeId(null)).toBe(false);
  });
});

describe('applyTheme / currentTheme / persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.head.innerHTML = '<meta name="theme-color" content="#000000" />';
  });

  it('applies the data-theme attribute and matching theme-color', () => {
    applyTheme('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      '#f4f5f7',
    );
    expect(currentTheme()).toBe('light');
  });

  it('round-trips the persisted choice', () => {
    persistTheme('ms-paint');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('ms-paint');
  });

  it('falls back to gray-dark when the attribute is missing or bogus', () => {
    expect(currentTheme()).toBe('gray-dark');
    document.documentElement.setAttribute('data-theme', 'nonsense');
    expect(currentTheme()).toBe('gray-dark');
  });

  it('rounds the columns of the charts, except in MS Paint', () => {
    applyTheme('light');
    expect(columnPath(0, 10, 20, 50)).toBe('M0,60V14Q0,10 4,10H16Q20,10 20,14V60Z');
    applyTheme('ms-paint');
    expect(columnPath(0, 10, 20, 50)).toBe('M0,60V10Q0,10 0,10H20Q20,10 20,10V60Z');
  });
});

describe('public/theme-init.js, which runs before the first paint', () => {
  const script = readFileSync('public/theme-init.js', 'utf8');
  const start = (saved: string | null, prefersLight: boolean) => {
    localStorage.clear();
    if (saved) localStorage.setItem(THEME_STORAGE_KEY, saved);
    document.documentElement.removeAttribute('data-theme');
    document.head.innerHTML = '<meta name="theme-color" content="#000000" />';
    vi.stubGlobal('matchMedia', () => ({ matches: prefersLight }));
    new Function('window', script)(globalThis);
    vi.unstubAllGlobals();
    return currentTheme();
  };

  it('keeps the saved theme', () => {
    expect(start('gray-dark', true)).toBe('gray-dark');
    expect(start('light', false)).toBe('light');
    expect(start('ms-paint', false)).toBe('ms-paint');
    expect(start('dark', true)).toBe('gray-dark'); // saved by v1.0
  });

  it('otherwise goes by the system setting, and never picks MS Paint', () => {
    expect(start(null, true)).toBe('light');
    expect(start(null, false)).toBe('gray-dark');
    expect(start('garbage', true)).toBe('light');
  });

  it('gives the browser bar the same color as the app does', () => {
    const color = () => document.querySelector('meta')?.getAttribute('content');
    for (const theme of ['gray-dark', 'light', 'ms-paint'] as const) {
      start(theme, false);
      const before = color();
      applyTheme(theme);
      expect(color()).toBe(before);
    }
  });
});
