import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LIMITS, MODEL_ENDPOINT, type BuildError, type BuildEvent, type Model, type Part,
} from '@/lib/model3d/spec';

export type Build = {
  /** thinking: asked, nothing back yet; building: parts are arriving. */
  status: 'idle' | 'thinking' | 'building' | 'done' | 'error';
  /** saved: made earlier and played back; live: asked for just now. */
  source: 'saved' | 'live';
  title: string;
  parts: Part[];
  /** How many parts of the current answer are in; the rest are left from the model being changed. */
  fresh: number;
  ms?: number;
  error?: BuildError;
};

const EMPTY: Build = { status: 'idle', source: 'saved', title: '', parts: [], fresh: 0 };
/** Pace of a saved model, close to how parts arrive from Claude. */
const STEP_MS = 140;
const ERRORS: readonly unknown[] = [
  'invalid', 'not_configured', 'rate_limited', 'busy', 'declined', 'failed',
] satisfies BuildError[];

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
  const body = await response.json().catch(() => null) as { error?: unknown } | null;

  return ERRORS.includes(body?.error) ? body?.error as BuildError : 'failed';
};

type Question = { prompt: string; base?: Model };
/** Answers a prompt with a stream of parts, or says why it can't. */
export type Source = (
  question: Question, signal: AbortSignal,
) => Promise<AsyncIterable<BuildEvent> | BuildError>;

const claude: Source = async (question, signal) => {
  const response = await fetch(MODEL_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(question),
    signal,
  });

  return response.ok && response.body ? readEvents(response.body) : errorIn(response);
};

/**
 * The model on screen: plays saved ones, asks the server for new ones, one at a time.
 * `first` is the model a change applies to before anything was built.
 */
export const useBuilder = (first: Model) => {
  const [build, setBuild] = useState<Build>(EMPTY);
  const stop = useRef<() => void>(() => {});
  /** The last model that was finished, or a saved one while it plays: what a change starts from. */
  const whole = useRef(first);

  useEffect(() => () => stop.current(), []);

  /** Plays a model made earlier, part by part (or at once under reduced motion). */
  const play = useCallback((model: Model, { atOnce = false, change = false } = {}) => {
    stop.current();
    whole.current = model;
    const done: Build = { ...EMPTY, ...model, status: 'done', fresh: model.parts.length };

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

  /**
   * Asks Claude for a model; with `change`, for a change to the last one (Claude may still answer
   * with another object). Resolves to what went wrong, or to nothing: done, or stopped on the way.
   */
  const ask = useCallback(async (prompt: string, { change = false, source = claude } = {}) => {
    stop.current();
    const controller = new AbortController();
    const { signal } = controller;
    const before = whole.current;
    let base = change ? before : undefined;

    stop.current = () => controller.abort();

    // Whatever arrived is dropped: the visitor gets the last whole model back.
    const fail = (error: BuildError): BuildError | undefined => {
      if (signal.aborted) {
        return undefined;
      }

      setBuild({ ...EMPTY, ...before, status: 'error', source: 'live', error });

      return error;
    };

    // The old model stays on screen until the first new part.
    setBuild(now => ({ ...now, status: 'thinking', source: 'live', fresh: 0, error: undefined }));

    try {
      const events = await source({ prompt, base }, signal);

      if (typeof events === 'string') {
        return fail(events);
      }

      const parts: Part[] = [];
      let title = base?.title ?? prompt.slice(0, LIMITS.title);

      for await (const event of events) {
        if (signal.aborted) {
          return undefined;
        }

        if (event.type === 'title') {
          title = event.title;
          base = event.isNew ? undefined : base;
        } else if (event.type === 'part') {
          parts.push(event.part);
          const next = { title, fresh: parts.length, parts: merge(parts, base?.parts ?? []) };

          setBuild(now => ({ ...now, ...next, status: 'building' }));
        } else if (event.type === 'done') {
          whole.current = { title, parts };
          setBuild(now => ({ ...now, title, parts, status: 'done', fresh: parts.length, ms: event.ms }));

          return undefined;
        } else {
          return fail(event.error);
        }
      }

      return fail('failed');
    } catch {
      return fail('failed');
    }
  }, []);

  return { build, play, ask };
};
