import { act, renderHook, waitFor } from '@testing-library/react';
import { Box3 } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toPalette } from '@/lib/model3d/palette';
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

  it.each(models)('$id: is written in the portfolio colours', ({ parts }) => {
    for (const { name, color } of parts) {
      expect(toPalette(color), name).toBe(color);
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

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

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

  const boat = { title: 'Boat', parts: [part({ name: 'Hull' }), part({ name: 'Mast' })] };
  const answer = (...events: BuildEvent[]) => {
    const fetched = vi.fn<Fetch>(async () => stream(events));

    vi.stubGlobal('fetch', fetched);

    return fetched;
  };

  it('builds the model Claude streams', async () => {
    const fetched = answer(
      { type: 'title', title: 'Kite', isNew: false },
      { type: 'part', part: part() },
      { type: 'done', ms: 4200, tokens: 300 },
    );
    const { result } = renderHook(() => useBuilder(boat));

    await act(() => result.current.ask('a kite'));
    expect(result.current.build).toMatchObject({ status: 'done', source: 'live', title: 'Kite', fresh: 1, ms: 4200 });
    expect(JSON.parse(fetched.mock.calls[0][1].body as string)).toEqual({ prompt: 'a kite' });
  });

  it('sends the last whole model along with a change', async () => {
    const fetched = answer({ type: 'part', part: part() }, { type: 'done', ms: 1, tokens: 1 });
    const { result } = renderHook(() => useBuilder(boat));

    await act(() => result.current.ask('add a sail', { change: true }));
    expect(JSON.parse(fetched.mock.calls[0][1].body as string).base).toMatchObject({ title: 'Boat' });
    await act(() => result.current.ask('and a flag', { change: true }));
    // Without a title line the name stays, and the changed model is the next one to change.
    expect(JSON.parse(fetched.mock.calls[1][1].body as string).base)
      .toMatchObject({ title: 'Boat', parts: [{ name: 'Case' }] });
  });

  it.each([
    [false, ['Case', 'Mast']],
    [true, ['Case']],
  ])('while parts arrive, keeps the rest of the old model unless it is another object (%s)', async (isNew, names) => {
    let release = () => {};

    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        const events: BuildEvent[] = [{ type: 'title', title: 'New', isNew }, { type: 'part', part: part() }];

        controller.enqueue(new TextEncoder().encode(events.map(event => `${JSON.stringify(event)}\n`).join('')));
        release = () => controller.close();
      },
    });

    vi.stubGlobal('fetch', vi.fn(async () => new Response(body)));
    const { result } = renderHook(() => useBuilder(boat));

    act(() => void result.current.ask('do it', { change: true }));
    await waitFor(() => expect(result.current.build.status).toBe('building'));
    expect(result.current.build.parts.map(({ name }) => name)).toEqual(names);
    await act(async () => release());
  });

  it.each([true, false])('goes back to the last whole model when a prompt fails (change: %s)', async (change) => {
    answer({ type: 'part', part: part({ name: 'half done' }) }, { type: 'error', error: 'failed' });
    const { result } = renderHook(() => useBuilder(boat));

    await act(async () => expect(await result.current.ask('add wings', { change })).toBe('failed'));
    expect(result.current.build).toMatchObject({ status: 'error', error: 'failed', title: 'Boat' });
    expect(result.current.build.parts.map(({ name }) => name)).toEqual(['Hull', 'Mast']);
  });

  it('stays quiet when a newer request replaced it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'busy' }, { status: 429 })));
    const { result } = renderHook(() => useBuilder(boat));

    await act(async () => {
      const asked = result.current.ask('a kite');

      result.current.play(boat, { atOnce: true });
      expect(await asked).toBeUndefined();
    });
    expect(result.current.build).toMatchObject({ status: 'done', title: 'Boat' });
  });

  it.each([
    [Response.json({ error: 'rate_limited' }, { status: 429 }), 'rate_limited'],
    [new Response('<html>', { status: 500 }), 'failed'],
    [Response.json({ error: 'forbidden' }, { status: 403 }), 'failed'],
    [stream([{ type: 'part', part: part() }]), 'failed'],
  ])('names what went wrong (%#)', async (response, error) => {
    vi.stubGlobal('fetch', vi.fn(async () => response));
    const { result } = renderHook(() => useBuilder(boat));

    await act(() => result.current.ask('a boat'));
    expect(result.current.build).toMatchObject({ status: 'error', error });
    expect(EN).toHaveProperty(`ai_error_${error}`);
  });

  it('plays a saved model part by part, or at once', async () => {
    const { result } = renderHook(() => useBuilder(boat));
    const model = { title: 'Pair', parts: [part(), part({ name: 'Two' })] };

    act(() => result.current.play(model));
    expect(result.current.build).toMatchObject({ status: 'building', fresh: 0 });
    await waitFor(() => expect(result.current.build).toMatchObject({ status: 'done', source: 'saved', fresh: 2 }));
    act(() => result.current.play(model, { atOnce: true }));
    expect(result.current.build.status).toBe('done');
  });
});
