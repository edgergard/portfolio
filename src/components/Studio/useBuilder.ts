import { useCallback, useEffect, useRef, useState } from 'react';
import { MODEL_ENDPOINT, type BuildError, type BuildEvent, type Model, type Part } from '@/lib/model3d/spec';

export type Build = {
  /** thinking: asked, nothing back yet; building: parts are arriving. */
  status: 'idle' | 'thinking' | 'building' | 'done' | 'error';
  /** saved: made earlier and played back; live: asked for just now. */
  source: 'saved' | 'live';
  /** What was asked, as shown to the visitor. */
  prompt: string;
  title: string;
  parts: Part[];
  /** How many parts of the current answer are in; the rest are left from the model being changed. */
  fresh: number;
  ms?: number;
  tokens?: number;
  error?: BuildError;
};

const EMPTY: Build = { status: 'idle', source: 'saved', prompt: '', title: '', parts: [], fresh: 0 };
/** Pace of a saved model, close to how parts arrive from Claude. */
const STEP_MS = 110;

/** While a model is being changed, parts not rewritten yet stay in place, so it never falls apart. */
export const merge = (incoming: Part[], previous: Part[]) =>
  [...incoming, ...previous.slice(incoming.length)];

/** Splits a stream of text into JSON lines. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<BuildEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  for (;;) {
    const { value, done } = await reader.read();

    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split('\n');

    buffer = done ? '' : lines.pop() ?? '';

    for (const line of lines) {
      if (line.trim()) {
        yield JSON.parse(line) as BuildEvent;
      }
    }

    if (done) {
      return;
    }
  }
}

const errorIn = async (response: Response): Promise<BuildError> => {
  const body = await response.json().catch(() => null) as { error?: BuildError } | null;

  return body?.error ?? 'failed';
};

/** The model on screen: plays saved ones, asks the server for new ones, one at a time. */
export const useBuilder = () => {
  const [build, setBuild] = useState<Build>(EMPTY);
  const stop = useRef<() => void>(() => {});

  useEffect(() => () => stop.current(), []);

  /** Plays a model made earlier, part by part (or at once under reduced motion). */
  const play = useCallback((model: Model, { prompt = '', atOnce = false, change = false } = {}) => {
    stop.current();
    const done: Build = {
      status: 'done', source: 'saved', prompt, title: model.title, parts: model.parts, fresh: model.parts.length,
    };

    if (atOnce) {
      setBuild(done);

      return;
    }

    let shown = 0;

    setBuild(now => ({ ...done, status: 'building', fresh: 0, parts: change ? now.parts : [] }));

    const timer = setInterval(() => {
      shown += 1;

      if (shown >= model.parts.length) {
        clearInterval(timer);
        setBuild(done);
      } else {
        const ready = model.parts.slice(0, shown);

        setBuild(now => ({
          ...now, fresh: ready.length, parts: change ? merge(ready, now.parts) : ready,
        }));
      }
    }, STEP_MS);

    stop.current = () => clearInterval(timer);
  }, []);

  /** Asks Claude for a new model, or for a change to `base`. */
  const ask = useCallback(async (prompt: string, base?: Model) => {
    stop.current();
    const controller = new AbortController();

    stop.current = () => controller.abort();

    const fail = (error: BuildError) =>
      setBuild(now => ({
        ...now, status: 'error', error, title: base?.title ?? '', parts: base?.parts ?? [], fresh: 0,
      }));

    // The old model stays on screen until the first new part.
    setBuild(now => ({ ...EMPTY, status: 'thinking', source: 'live', prompt, title: base?.title ?? '', parts: base?.parts ?? now.parts }));

    try {
      const response = await fetch(MODEL_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, base }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        fail(await errorIn(response));

        return;
      }

      const parts: Part[] = [];
      let finished = false;

      for await (const event of readEvents(response.body)) {
        if (event.type === 'title') {
          setBuild(now => ({ ...now, title: event.title }));
        } else if (event.type === 'part') {
          parts.push(event.part);
          const shown = [...parts];

          setBuild(now => ({
            ...now, status: 'building', fresh: shown.length, parts: base ? merge(shown, base.parts) : shown,
          }));
        } else if (event.type === 'done') {
          finished = true;
          setBuild(now => ({ ...now, status: 'done', parts: [...parts], fresh: parts.length, ms: event.ms, tokens: event.tokens }));
        } else {
          finished = true;
          fail(event.error);
        }
      }

      if (!finished) {
        fail('failed');
      }
    } catch {
      if (!controller.signal.aborted) {
        fail('failed');
      }
    }
  }, []);

  return { build, play, ask };
};
