import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DAY_SECONDS } from './budget';

const cache = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));

vi.mock('@vercel/functions', () => ({ getCache: () => cache }));

/** One more server of the same site. */
const server = async () => {
  vi.resetModules();

  return (await import('./budget')).reserve;
};

describe('the voice\'s day', () => {
  let kept: Map<string, unknown>;

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-26T10:00:00Z') });
    kept = new Map();
    cache.get.mockImplementation(async (key: string) => kept.get(key) ?? null);
    cache.set.mockImplementation(async (key: string, value: unknown) => void kept.set(key, value));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('is short enough for the free plan, also with a busy preview beside the site', () => {
    expect(DAY_SECONDS * 31 * 2).toBeLessThan(4.2 * 60 * 60);
  });

  it('counts what every server has spent and starts anew at midnight', async () => {
    const one = await server();
    const settle = await one();

    await settle!(DAY_SECONDS - 20);
    expect(kept.get('2026-12-26')).toBe(DAY_SECONDS - 20);

    const two = await server();

    await (await two())!(18);
    expect(await two()).toBeNull();
    expect(await one()).toBeNull();

    vi.setSystemTime(new Date('2026-12-27T00:00:01Z'));
    expect(await one()).not.toBeNull();
  });

  it('counts answers that are still being read', async () => {
    const reserve = await server();
    let taken = 0;

    while (await reserve()) {
      taken += 1;
    }

    expect(taken).toBe(DAY_SECONDS / 12);
  });

  it('goes by its own count when the shared one is lost or slow', async () => {
    const reserve = await server();

    await (await reserve())!(DAY_SECONDS - 5);
    kept.clear();
    expect(await reserve()).toBeNull();

    const other = await server();

    cache.get.mockRejectedValueOnce(new Error('The cache is full'));
    expect(await other()).not.toBeNull();
    cache.get.mockImplementationOnce(() => new Promise(() => {}));
    const late = other();

    await vi.advanceTimersByTimeAsync(600);
    expect(await late).not.toBeNull();
  });
});
