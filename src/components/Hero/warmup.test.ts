import type { Material, WebGLRenderer } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { whenProgramsReady } from './warmup';

/** A renderer whose programs report "linked" only once `linked` is set. */
const fakeRenderer = () => {
  const state = { linked: false };
  const material = {} as Material;
  const gl = {
    properties: { get: () => ({ currentProgram: { isReady: () => state.linked } }) },
  } as unknown as WebGLRenderer;

  return { gl, state, material };
};

describe('whenProgramsReady', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves true once the programs have linked', async () => {
    const { gl, state, material } = fakeRenderer();
    const ready = whenProgramsReady(gl, new Set([material]), () => true);

    await vi.advanceTimersByTimeAsync(50);
    state.linked = true;
    await vi.advanceTimersByTimeAsync(10);

    await expect(ready).resolves.toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops polling and resolves false after unmount, even if programs never link', async () => {
    const { gl, material } = fakeRenderer();
    let alive = true;
    const ready = whenProgramsReady(gl, new Set([material]), () => alive);

    await vi.advanceTimersByTimeAsync(30);
    alive = false;
    await vi.advanceTimersByTimeAsync(10);

    await expect(ready).resolves.toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(vi.getTimerCount()).toBe(0);
  });
});
