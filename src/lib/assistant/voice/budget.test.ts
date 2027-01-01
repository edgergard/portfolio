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

  it('leaves the free plan room for the rest of the site, also with a busy preview beside it', () => {
    expect(DAY_SECONDS * 31 * 2).toBeLessThan(3.5 * 60 * 60);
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

  it('counts answers that are still being read, asked for together or not', async () => {
    const reserve = await server();
    const places = await Promise.all(Array.from({ length: 50 }, reserve));

    expect(places.filter(Boolean)).toHaveLength(DAY_SECONDS / 10);
    expect(kept.get('2026-12-26')).toBe(DAY_SECONDS);
  });

  it('goes by its own count when the shared one is lost', async () => {
    const reserve = await server();

    await (await reserve())!(DAY_SECONDS - 5);
    kept.clear();
    expect(await reserve()).toBeNull();
  });

  it.each([
    ['fails', async () => {
      throw new Error('The cache is full');
    }],
    // What the library makes of a failure.
    ['finds nothing', async () => null],
    ['is slow', () => new Promise(() => {})],
  ])('keeps quiet and writes nothing over the count when the first look %s', async (_, look) => {
    kept.set('2026-12-26', DAY_SECONDS - 2);
    const reserve = await server();

    cache.get.mockImplementation(look);
    const place = reserve();

    await vi.advanceTimersByTimeAsync(5000);
    expect(await place).toBeNull();
    expect(kept.get('2026-12-26')).toBe(DAY_SECONDS - 2);
  });

  it('believes the cache after a single miss only when it finds nothing again', async () => {
    kept.set('2026-12-26', DAY_SECONDS - 2);
    cache.get.mockResolvedValueOnce(null);
    expect(await (await server())()).toBeNull();
    expect(kept.get('2026-12-26')).toBe(DAY_SECONDS - 2);
  });

  it('tells the others later what it could not tell them now', async () => {
    const reserve = await server();
    const settle = await reserve();

    cache.get.mockResolvedValueOnce(null);
    await settle!(50);
    expect(kept.get('2026-12-26')).toBe(10);
    expect(await reserve()).not.toBeNull();
    expect(kept.get('2026-12-26')).toBe(60);
  });
});
