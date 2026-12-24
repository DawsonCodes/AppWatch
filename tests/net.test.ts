import { describe, expect, it } from 'vitest';
import { createThrottle, fetchJson, fetchText } from '../scripts/lib/net.ts';

describe('createThrottle', () => {
  it('lets the first call through immediately and spaces the rest', async () => {
    let now = 1000;
    const waits: number[] = [];
    const throttle = createThrottle(
      500,
      async (ms) => {
        waits.push(ms);
        now += ms;
      },
      () => now,
    );
    await throttle();
    expect(waits).toEqual([]);
    now += 200; // 200ms of work
    await throttle();
    expect(waits).toEqual([300]);
    now += 1000; // long gap: no wait needed
    await throttle();
    expect(waits).toEqual([300]);
  });

  it('serializes concurrent callers', async () => {
    let now = 0;
    const waits: number[] = [];
    const throttle = createThrottle(
      100,
      async (ms) => {
        waits.push(ms);
        now += ms;
      },
      () => now,
    );
    await Promise.all([throttle(), throttle(), throttle()]);
    expect(waits).toEqual([100, 100]);
  });
});

describe('fetchJson and fetchText', () => {
  it('give up on a download that stops halfway', async () => {
    const stalled = (async (_url: string, { signal }: RequestInit) =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('{"a":'));
            signal!.addEventListener('abort', () => controller.error(signal!.reason));
          },
        }),
      )) as typeof fetch;
    const options = { timeoutMs: 20, fetchFn: stalled };
    await expect(fetchJson('https://example.com/x', options)).rejects.toThrow('timed out');
    await expect(fetchText('https://example.com/x', options)).rejects.toThrow('timed out');
  });
});
