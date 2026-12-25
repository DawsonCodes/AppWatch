/**
 * QGroundControl for Windows, from the project's own GitHub releases (it's
 * open source and ships its installers there; Homebrew covers the Mac one).
 * Only full releases that include a Windows installer count, not daily or
 * preview builds.
 *
 * Per run: one GitHub API request.
 */

import { feedFor } from '../../../src/shared/feeds.ts';
import type { TrackTarget } from '../config.ts';
import type { GitHubClient } from '../github.ts';
import type { AppSnapshot, OfficialRelease, ProviderFetch } from './types.ts';
import { asIsoDate, asNonEmptyString, ProviderError } from './types.ts';

export const QGROUNDCONTROL_FEED_ID = 'qgroundcontrol';
const REPO = 'mavlink/qgroundcontrol';

/** GitHub release notes are Markdown; keep the words, drop the markup. */
export function markdownToPlainText(markdown: string): string | null {
  const text = markdown
    .replace(/\r\n?/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    // Quoted boxes: "> [!IMPORTANT]" and the lines below it.
    .replace(/^>[ \t]?/gm, '')
    .replace(/^\[!([A-Z])([A-Z]+)\][ \t]*\n?/gm, (_, first: string, rest: string) => {
      return `${first}${rest.toLowerCase()}: `;
    })
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^(\s*)[*+-]\s+/gm, '$1• ')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/<[^>\n]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text || null;
}

/** Full releases with a Windows installer, newest first. */
export function windowsReleases(payload: unknown): OfficialRelease[] {
  if (!Array.isArray(payload)) return [];
  const releases: (OfficialRelease & { releaseDate: string })[] = [];
  for (const value of payload) {
    if (typeof value !== 'object' || value === null) continue;
    const raw = value as Record<string, unknown>;
    if (raw.draft === true || raw.prerelease === true) continue;
    const version = /^v?(\d+(?:\.\d+)+)$/.exec(asNonEmptyString(raw.tag_name) ?? '')?.[1];
    const releaseDate = asIsoDate(raw.published_at);
    const assets = Array.isArray(raw.assets) ? (raw.assets as Record<string, unknown>[]) : [];
    if (!version || !releaseDate || !assets.some((a) => /\.exe$/i.test(String(a?.name)))) continue;
    releases.push({
      version,
      releaseDate,
      releaseNotes: typeof raw.body === 'string' ? markdownToPlainText(raw.body) : null,
      url: asNonEmptyString(raw.html_url),
    });
  }
  return releases.sort((a, b) => Date.parse(b.releaseDate) - Date.parse(a.releaseDate));
}

export function createQGroundControlProvider(options: { github: GitHubClient }): ProviderFetch {
  const { github } = options;
  return async (target: TrackTarget): Promise<AppSnapshot> => {
    const feed = feedFor(target.storeId);
    if (feed?.id !== QGROUNDCONTROL_FEED_ID || target.platform !== 'windows') {
      throw new ProviderError(
        `Unknown QGroundControl listing "${target.platform}:${target.storeId}"`,
      );
    }
    const releases = windowsReleases(
      await github.api(`/repos/${REPO}/releases?per_page=50`, 'qgroundcontrol:releases'),
    );
    const latest = releases[0];
    if (!latest) throw new ProviderError('No QGroundControl release has a Windows installer');
    return {
      platform: 'windows',
      storeId: feed.id,
      name: feed.product,
      developer: feed.developer,
      iconUrl: null,
      storeUrl: feed.productUrl,
      version: latest.version,
      releaseDate: latest.releaseDate,
      releaseNotes: latest.releaseNotes,
      category: 'Navigation',
      bundleId: null,
      price: 'Free',
      contentRating: null,
      requiresOs: null,
      sizeBytes: null,
      rating: null,
      ratingCount: null,
      developerWebsite: feed.productUrl,
      releaseUrl: latest.url,
      releases,
    };
  };
}
