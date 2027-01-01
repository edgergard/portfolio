import { describe, expect, it } from 'vitest';
import { createRateLimit } from './rateLimit';

describe('createRateLimit', () => {
  it('lets a few calls through per window, for each key', () => {
    const { limited } = createRateLimit({ windowMs: 1000, max: 2 });

    expect([limited('a', 0), limited('a', 1), limited('a', 2), limited('b', 2)]).toEqual([false, false, true, false]);
  });

  it('opens again after the window, even when the caller kept trying', () => {
    const { limited } = createRateLimit({ windowMs: 1000, max: 1 });

    expect([0, 400, 800, 1000, 1400].map(now => limited('a', now))).toEqual([false, true, true, false, true]);
  });
});
