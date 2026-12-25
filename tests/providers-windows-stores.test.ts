import { describe, expect, it, vi } from 'vitest';
import type { TrackTarget } from '../scripts/lib/config.ts';
import type { GitHubClient } from '../scripts/lib/github.ts';
import {
  createMicrosoftStoreProvider,
  currentPcPackage,
  normalizeStoreProduct,
} from '../scripts/lib/providers/msstore.ts';
import {
  createQGroundControlProvider,
  markdownToPlainText,
  windowsReleases,
} from '../scripts/lib/providers/qgroundcontrol.ts';
import { desktopSourceFor, parseDesktopRef } from '../src/shared/desktop.ts';

const target = (storeId: string): TrackTarget => ({
  platform: 'windows',
  storeId,
  country: 'us',
  language: 'en',
});

/** Trimmed from the catalog's real responses (fields as the Store returns them). */
const pkg = (name: string, rank: number, platform: string, minVersion: number) => ({
  PackageFullName: name,
  PackageRank: rank,
  MaxDownloadSizeInBytes: 279810552,
  PlatformDependencies: [{ PlatformName: platform, MinVersion: minVersion, MaxTested: 0 }],
});
const product = (title: string, packages: unknown[]) => ({
  Product: {
    ProductId: '9NKSQGP7F2NH',
    LastModifiedDate: '2026-12-18T18:26:21.2811952Z',
    LocalizedProperties: [
      {
        ProductTitle: title,
        PublisherName: 'WhatsApp Inc.',
        PublisherWebsiteUri: 'http://whatsapp.com/',
      },
    ],
    MarketProperties: [
      {
        UsageData: [
          { AggregateTimeSpan: '7Days', AverageRating: 4.6, RatingCount: 8093 },
          { AggregateTimeSpan: 'AllTime', AverageRating: 4.4, RatingCount: 2583331 },
        ],
      },
    ],
    Properties: { Category: 'Social' },
    DisplaySkuAvailabilities: [{ Sku: { Properties: { Packages: packages } } }],
  },
});
const WHATSAPP = product('WhatsApp', [
  pkg(
    '5319275A.WhatsAppDesktop_2.2648.1.0_neutral_~_cv1g1gvanyjgm',
    30005,
    'Windows.Universal',
    2814750970478592,
  ),
  pkg(
    '5319275A.WhatsAppDesktop_2.2648.101.0_neutral_~_cv1g1gvanyjgm',
    30015,
    'Windows.Desktop',
    2814751014977536,
  ),
]);

describe('Microsoft Store listings', () => {
  it('are read from the config as an id or a store link', () => {
    expect(desktopSourceFor('windows', 'msstore:9NKSQGP7F2NH')).toMatchObject({
      kind: 'msstore',
      productId: '9NKSQGP7F2NH',
      sourceUrl: 'https://apps.microsoft.com/detail/9NKSQGP7F2NH',
    });
    for (const link of [
      'https://apps.microsoft.com/detail/9nksqgp7f2nh?hl=en-us&gl=US',
      'https://www.microsoft.com/store/productId/9NKSQGP7F2NH',
      'https://apps.microsoft.com/store/detail/whatsapp/9NKSQGP7F2NH',
    ]) {
      expect(parseDesktopRef(link, 'windows')).toEqual({ storeId: 'msstore:9NKSQGP7F2NH' });
    }
    expect(parseDesktopRef('msstore:9NKSQGP7F2NH', 'mac')).toHaveProperty('error');
    expect(parseDesktopRef('msstore:nope', 'windows')).toHaveProperty('error');
  });

  it('use the build Microsoft ranks highest', () => {
    const snapshot = normalizeStoreProduct(WHATSAPP, target('msstore:9NKSQGP7F2NH'), 'https://x');
    expect(snapshot).toMatchObject({
      name: 'WhatsApp',
      developer: 'WhatsApp Inc.',
      version: '2.2648.101.0',
      releaseDate: '2026-12-18T18:26:21.281Z',
      releaseDateIsListingDate: true,
      requiresOs: 'Windows 10 (build 19041) or later',
      category: 'Social',
      rating: 4.4,
      ratingCount: 2583331,
    });
  });

  it('ignore Xbox builds, which update on their own', () => {
    const disney = product('Disney+', [
      pkg('Disney_2024.3.211.0_neutral_~_x', 30010, 'Windows.Desktop', 2814751014977536),
      pkg('Disney_2026.1207.1708.70_neutral_~_x', 30032, 'Windows.Xbox', 2814751014977536),
    ]);
    expect(currentPcPackage(disney.Product)?.version).toBe('2024.3.211.0');
    const xboxOnly = product('Console game', [pkg('G_1.0.0.0_x64__x', 1, 'Windows.Xbox', 0)]);
    expect(() => normalizeStoreProduct(xboxOnly, target('msstore:9NKSQGP7F2NH'), 'x')).toThrow(
      /no Windows PC build/,
    );
  });

  it('are fetched for the configured market, and fail clearly when missing', async () => {
    const fetchFn = vi.fn(async () => Response.json(WHATSAPP)) as unknown as typeof fetch;
    const provider = createMicrosoftStoreProvider({ fetchFn, retries: 0 });
    const snapshot = await provider(target('msstore:9NKSQGP7F2NH'));
    expect(snapshot.storeUrl).toBe('https://apps.microsoft.com/detail/9NKSQGP7F2NH');
    const url = String((fetchFn as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]![0]);
    expect(url).toBe(
      'https://displaycatalog.mp.microsoft.com/v7.0/products/9NKSQGP7F2NH?market=US&languages=en',
    );
    const empty = createMicrosoftStoreProvider({
      fetchFn: (async () => Response.json({})) as unknown as typeof fetch,
      retries: 0,
    });
    await expect(empty(target('msstore:9NKSQGP7F2NH'))).rejects.toThrow(/no such app/);
  });
});

describe('QGroundControl for Windows', () => {
  const release = (tag: string, date: string, extra: object = {}) => ({
    tag_name: tag,
    published_at: date,
    draft: false,
    prerelease: false,
    html_url: `https://github.com/mavlink/qgroundcontrol/releases/tag/${tag}`,
    body: "## What's Changed\n* Fix **maps** by @someone in [#1](https://x/1)\n",
    assets: [{ name: 'QGroundControl-installer-AMD64.exe' }, { name: 'QGroundControl.dmg' }],
    ...extra,
  });
  const payload = [
    release('v5.2.0-rc1', '2026-12-10T00:00:00Z', { prerelease: true }),
    release('v5.1.4', '2026-08-20T10:00:00Z'),
    release('v5.1.5', '2026-10-01T10:00:00Z'),
    release('v5.1.6', '2026-10-05T10:00:00Z', { assets: [{ name: 'QGroundControl.dmg' }] }),
  ];

  it('lists full releases that have a Windows installer', () => {
    expect(windowsReleases(payload).map((r) => r.version)).toEqual(['5.1.5', '5.1.4']);
    expect(windowsReleases({ message: 'Not Found' })).toEqual([]);
  });

  it('turns release notes into plain text', () => {
    expect(markdownToPlainText(payload[1]!.body)).toBe(
      "What's Changed\n• Fix maps by @someone in #1",
    );
  });

  it('turns GitHub notice boxes into a sentence', () => {
    expect(
      markdownToPlainText('Hi\n\n> [!IMPORTANT]\n> The display is **fixed**.\n> Really.'),
    ).toBe('Hi\n\nImportant: The display is fixed.\nReally.');
  });

  it('builds a snapshot, or fails clearly', async () => {
    const github = (value: unknown): GitHubClient => ({
      api: async () => value,
      raw: async () => null,
    });
    const snapshot = await createQGroundControlProvider({ github: github(payload) })(
      target('qgroundcontrol'),
    );
    expect(snapshot).toMatchObject({ version: '5.1.5', name: 'QGroundControl' });
    await expect(
      createQGroundControlProvider({ github: github([]) })(target('qgroundcontrol')),
    ).rejects.toThrow(/Windows installer/);
  });
});
