import { describe, expect, it } from 'vitest';
import { appHref, groupHref, parseRoute, VIEW_HREFS, yearHref } from '../src/lib/route.ts';
import { parseCatalog } from '../src/shared/catalog.ts';

const catalog = parseCatalog({
  collections: [
    {
      id: 'ai',
      label: 'AI',
      apps: [
        {
          name: 'ChatGPT',
          appStore: 'https://apps.apple.com/us/app/chatgpt/id6448311069',
          googlePlay: 'https://play.google.com/store/apps/details?id=com.openai.chatgpt',
          windows: 'winget:OpenAI.ChatGPT',
        },
        { name: "Baldur's Gate 3", windows: 'steam:1086940' },
      ],
    },
  ],
});

const apps = { page: 'list', view: 'apps' };
const updates = { page: 'list', view: 'updates' };

describe('parseRoute', () => {
  it('treats an empty or unrelated hash as the list', () => {
    for (const hash of ['', '#', '#main', '#app=', '#/', '#/nothing/here', '#/a/b/c']) {
      expect(parseRoute(hash, catalog)).toEqual(apps);
    }
    expect(parseRoute(VIEW_HREFS.apps, catalog)).toEqual(apps);
  });

  it('reads the link to the updates, and to a year or a day of them', () => {
    expect(VIEW_HREFS.updates).toBe('#/updates');
    expect(parseRoute('#/updates', catalog)).toEqual(updates);
    expect(parseRoute('#/updates/', catalog)).toEqual(updates);
    expect(parseRoute(yearHref(2027), catalog)).toEqual({ page: 'year', year: 2027, day: null });
    const [year, day] = [2028, '2028-02-29'];
    expect(yearHref(year, day)).toBe('#/updates/2028-02-29');
    expect(parseRoute(yearHref(year, day), catalog)).toEqual({ page: 'year', year, day });
  });

  it('shows all updates when what comes after them is no year or day', () => {
    for (const rest of ['x', '27', '20277', '0027', '2027-3-1', '2027-02-29', '2027-13-01', '%']) {
      expect(parseRoute(`#/updates/${rest}`, catalog)).toEqual(updates);
    }
    for (const day of ['2027-00-10', '2027-04-00', '2027-04-31']) {
      expect(parseRoute(`#/updates/${day}`, catalog)).toEqual(updates);
    }
  });

  it('reads readable app links', () => {
    expect(parseRoute('#/chatgpt', catalog)).toEqual({
      page: 'app',
      appKey: 'chatgpt',
      platform: null,
    });
    expect(parseRoute('#/chatgpt/google-play', catalog)).toEqual({
      page: 'app',
      appKey: 'chatgpt',
      platform: 'google',
    });
    expect(parseRoute('#/baldurs-gate-3/windows', catalog)).toEqual({
      page: 'app',
      appKey: 'baldurs-gate-3',
      platform: 'windows',
    });
  });

  it("opens an app's page when the word after it is no platform", () => {
    expect(parseRoute('#/chatgpt/ios', catalog)).toEqual({
      page: 'app',
      appKey: 'chatgpt',
      platform: null,
    });
  });

  it('reads listings outside the catalog', () => {
    expect(parseRoute('#/app-store/886427730', catalog)).toEqual({
      page: 'app',
      listingId: 'apple:886427730',
    });
  });

  it('shows "not found" for an unknown app instead of the list', () => {
    expect(parseRoute('#/gone-app', catalog)).toEqual({
      page: 'app',
      appKey: 'gone-app',
      platform: null,
    });
  });

  it('still reads older links', () => {
    expect(parseRoute('#app=apple:123', catalog)).toEqual({ page: 'app', listingId: 'apple:123' });
    expect(parseRoute('#app=google%3Acom.spotify.music', catalog)).toEqual({
      page: 'app',
      listingId: 'google:com.spotify.music',
    });
    expect(parseRoute('#app=%E0%A4%A', catalog)).toEqual(apps);
  });
});

describe('links', () => {
  it('names catalog listings by app and platform', () => {
    expect(appHref('apple:6448311069', catalog)).toBe('#/chatgpt/app-store');
    expect(appHref('windows:winget:OpenAI.ChatGPT', catalog)).toBe('#/chatgpt/windows');
    expect(appHref('windows:steam:1086940', catalog)).toBe('#/baldurs-gate-3/windows');
  });

  it('names other listings by platform and store id, and round-trips', () => {
    expect(appHref('apple:886427730', catalog)).toBe('#/app-store/886427730');
    for (const id of ['apple:123', 'google:com.a.b', 'windows:winget:A.B', 'mac:homebrew:x']) {
      expect(parseRoute(appHref(id, catalog), catalog)).toEqual({ page: 'app', listingId: id });
    }
  });

  it('links a catalog app to its own page', () => {
    const group = { key: 'chatgpt', listings: [{ id: 'apple:6448311069' }] };
    expect(groupHref(group, 'apple:6448311069', catalog)).toBe('#/chatgpt');
    const local = { key: 'local-apple-1', listings: [{ id: 'apple:1' }] };
    expect(groupHref(local, 'apple:1', catalog)).toBe('#/app-store/1');
  });
});

describe('an app called "Updates"', () => {
  it('leaves the link of the updates alone', () => {
    const [app] = parseCatalog({
      collections: [{ id: 'a', label: 'A', apps: [{ name: 'Updates', appStore: '1' }] }],
    }).apps;
    expect(app!.key).toBe('updates-2');
  });
});
