import type { BuildEvent, Model } from '@/lib/model3d/spec';
import { useClientValue } from '@/utils/clientValue';
import type { Source } from '../useBuilder';

/* Demo only: three looks of the wait for Claude, to choose one. Goes away with the pick. */

export type WaitVariant = 1 | 2 | 3;
export type WaitDemo = {
  variant: WaitVariant;
  /** Goes up each time the wait is played. */
  run: number;
};

const START: WaitDemo = { variant: 1, run: 0 };
let demo = START;
const listeners = new Set<() => void>();

export const playWait = (variant: WaitVariant) => {
  demo = { variant, run: demo.run + 1 };
  listeners.forEach(tell => tell());
};

const subscribe = (tell: () => void) => {
  listeners.add(tell);

  return () => {
    listeners.delete(tell);
  };
};

export const useWaitDemo = () => useClientValue(subscribe, () => demo, START);

/** How long Claude usually takes before the first part, and between parts. */
const THINK_MS = 7000;
const PART_MS = 480;

const nap = (ms: number) => new Promise<void>((resolve) => {
  setTimeout(resolve, ms);
});

/** Answers with a saved model at the pace of the real thing. */
export const rehearsal = ({ title, parts }: Model): Source => async () => {
  const events = async function* events(): AsyncGenerator<BuildEvent> {
    await nap(THINK_MS);
    yield { type: 'title', title, isNew: true };

    for (const part of parts) {
      yield { type: 'part', part };
      await nap(PART_MS);
    }

    yield { type: 'done', ms: THINK_MS + parts.length * PART_MS, tokens: 0 };
  };

  return events();
};
