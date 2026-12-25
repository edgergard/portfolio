import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOUR_STEP, useTour } from './useTour';

const step = () => act(() => vi.advanceTimersByTime(TOUR_STEP));

describe('useTour', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('walks through every item once, then rests on the first', () => {
    const { result } = renderHook(() => useTour(3, true));
    const seen = [result.current.active];

    for (let i = 0; i < 3; i += 1) {
      step();
      seen.push(result.current.active);
    }

    expect(seen).toEqual([0, 1, 2, 0]);
    expect(result.current.running).toBe(false);
    step();
    expect(result.current.active).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops for good when an item is picked, and replays it when picked again', () => {
    const { result } = renderHook(() => useTour(3, true));

    act(() => result.current.pick(2));
    const { run } = result.current;

    step();
    expect(result.current.active).toBe(2);
    act(() => result.current.pick(2));
    expect(result.current.run).toBe(run + 1);
  });

  it('holds while disabled (off screen or reduced motion)', () => {
    const { result, rerender } = renderHook(
      ({ on }) => useTour(3, on),
      { initialProps: { on: false } },
    );

    step();
    expect(result.current.active).toBe(0);
    rerender({ on: true });
    step();
    expect(result.current.active).toBe(1);
  });
});
