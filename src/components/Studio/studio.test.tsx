import { act, renderHook, waitFor } from '@testing-library/react';
import { Box3 } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { copiesOf, LIMITS, PartSchema, type BuildEvent, type Part } from '@/lib/model3d/spec';
import { EN, UA } from '@/translations';
import { EXAMPLES } from './examples';
import { geometryOf, placesOf } from './geometry';
import { merge, useBuilder } from './useBuilder';

const part = (extra: object = {}): Part =>
  PartSchema.parse({ shape: 'box', name: 'Case', color: '#ffffff', size: [1, 2, 1], ...extra });

describe('saved examples', () => {
  const models = EXAMPLES.flatMap(({ id, parts, change }) => [
    { id, parts },
    ...(change ? [{ id: `${id}, changed`, parts: change.parts }] : []),
  ]);

  it.each(models)('$id: every part turns into a real solid, within the limits', ({ parts }) => {
    expect(parts.length).toBeLessThanOrEqual(LIMITS.parts);

    for (const one of parts) {
      const box = new Box3().setFromBufferAttribute(geometryOf(one).getAttribute('position') as never);

      expect(Number.isFinite(box.min.length() + box.max.length()), one.name).toBe(true);
      expect(box.isEmpty(), one.name).toBe(false);
    }
  });

  it('has names and prompts in both languages', () => {
    for (const { title, prompt, change } of EXAMPLES) {
      for (const key of [title, prompt, ...(change ? [change.title, change.prompt] : [])]) {
        expect(EN).toHaveProperty(key);
        expect(UA).toHaveProperty(key);
      }
    }
  });
});

describe('placesOf', () => {
  it('spreads a grid around the part and doubles it in the mirror', () => {
    const places = placesOf(part({ at: [1, 0, 0], grid: { count: [2, 1, 1], gap: [1, 0, 0] }, mirror: 'x' }));

    expect(places.map(({ position, mirrored }) => [position[0], mirrored])).toEqual([
      [0.5, false], [1.5, false], [0.5, true], [1.5, true],
    ]);
  });

  it('makes as many copies as the limit counts', () => {
    const one = part({ ring: { count: 5 }, grid: { count: [2, 3, 1], gap: [1, 1, 1] }, mirror: 'z' });

    expect(placesOf(one)).toHaveLength(copiesOf(one));
  });
});

const stream = (events: BuildEvent[]) =>
  new Response(events.map(event => JSON.stringify(event)).join('\n'));

describe('useBuilder', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('keeps the old parts in place until the new ones replace them', () => {
    const [a, b, c] = ['a', 'b', 'c'].map(name => part({ name }));

    expect(merge([c], [a, b]).map(({ name }) => name)).toEqual(['c', 'b']);
  });

  it('builds the model Claude streams', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => stream([
      { type: 'title', title: 'Boat' },
      { type: 'part', part: part() },
      { type: 'done', ms: 4200, tokens: 300 },
    ])));
    const { result } = renderHook(() => useBuilder());

    await act(() => result.current.ask('a boat'));
    expect(result.current.build).toMatchObject({ status: 'done', source: 'live', title: 'Boat', fresh: 1, ms: 4200 });
  });

  it('goes back to the model on screen when a change fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => stream([
      { type: 'part', part: part({ name: 'half done' }) },
      { type: 'error', error: 'failed' },
    ])));
    const { result } = renderHook(() => useBuilder());

    await act(() => result.current.ask('add wings', { title: 'Boat', parts: [part()] }));
    expect(result.current.build).toMatchObject({ status: 'error', error: 'failed', title: 'Boat' });
    expect(result.current.build.parts.map(({ name }) => name)).toEqual(['Case']);
  });

  it.each([
    [Response.json({ error: 'rate_limited' }, { status: 429 }), 'rate_limited'],
    [new Response('<html>', { status: 500 }), 'failed'],
    [stream([{ type: 'part', part: part() }]), 'failed'],
  ])('names what went wrong (%#)', async (response, error) => {
    vi.stubGlobal('fetch', vi.fn(async () => response));
    const { result } = renderHook(() => useBuilder());

    await act(() => result.current.ask('a boat'));
    expect(result.current.build).toMatchObject({ status: 'error', error });
    expect(EN).toHaveProperty(`ai_error_${error}`);
  });

  it('plays a saved model part by part, or at once', async () => {
    const { result } = renderHook(() => useBuilder());
    const model = { title: 'Pair', parts: [part(), part({ name: 'Two' })] };

    act(() => result.current.play(model));
    expect(result.current.build).toMatchObject({ status: 'building', fresh: 0 });
    await waitFor(() => expect(result.current.build).toMatchObject({ status: 'done', source: 'saved', fresh: 2 }));
    act(() => result.current.play(model, { atOnce: true }));
    expect(result.current.build.status).toBe('done');
  });
});
