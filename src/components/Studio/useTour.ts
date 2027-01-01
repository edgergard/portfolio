import { useCallback, useEffect, useRef, useState } from 'react';

/** How long a finished model stands before the next one starts, ms. */
export const HOLD_MS = 5000;
/** How long the old model takes to leave, ms. */
export const LEAVE_MS = 420;

type Options = {
  count: number;
  /** The model on screen is finished and nobody is busy with it: its time runs. */
  running: boolean;
  /** Puts a model on the empty stage. */
  onShow: (index: number) => void;
};

/** Shows the saved models one after another, for as long as the visitor only looks. */
export const useTour = ({ count, running, onShow }: Options) => {
  const [index, setIndex] = useState(0);
  /** The model that comes next, while the old one is leaving. */
  const [next, setNext] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!running || next !== null) {
      return;
    }

    timer.current = setTimeout(() => setNext((index + 1) % count), HOLD_MS);

    return () => clearTimeout(timer.current);
  }, [running, next, index, count]);

  useEffect(() => {
    if (next === null) {
      return;
    }

    timer.current = setTimeout(() => {
      setIndex(next);
      setNext(null);
      onShow(next);
    }, LEAVE_MS);

    return () => clearTimeout(timer.current);
  }, [next, onShow]);

  /** The visitor has other plans: a model on its way out stays, and none comes after it. */
  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    setNext(null);
  }, []);

  return { index: next ?? index, leaving: next !== null, go: setNext, cancel };
};
