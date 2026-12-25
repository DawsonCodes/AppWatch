/// <reference types="vitest/config" />
import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';
import { historyPlugin } from './scripts/lib/historyPlugin.ts';

/**
 * Content Security Policy for the deployed site. Injected at build time only,
 * because the Vite dev server needs inline styles for hot module replacement.
 *
 * img-src allows Apple's and Google's icon CDNs, which host the app icons
 * returned by the store metadata endpoints, Steam's image CDNs (game icons)
 * and GitHub's avatar and raw-file hosts (official logos for desktop-only
 * apps, e.g. Roblox Studio's app logo from its mirrored build files). connect-src allows Apple's public
 * lookup/search API, used by the in-browser discovery feature (one request
 * per explicit user action; no proxies).
 */
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: https://*.mzstatic.com https://play-lh.googleusercontent.com https://avatars.githubusercontent.com https://raw.githubusercontent.com https://avatars.fastly.steamstatic.com https://shared.fastly.steamstatic.com",
  "connect-src 'self' https://itunes.apple.com",
  "font-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

export default defineConfig({
  base: '/AppWatch/',
  plugins: [
    preact(),
    historyPlugin(),
    {
      name: 'appwatch:inject-csp',
      apply: 'build',
      transformIndexHtml(html) {
        return html.replace(
          '<meta charset="UTF-8" />',
          `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`,
        );
      },
    },
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    environment: 'node',
    // Dan's tests play hours of him, which takes a while on a busy computer.
    testTimeout: 30_000,
  },
});
