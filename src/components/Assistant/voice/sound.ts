import { useClientValue } from '@/utils/clientValue';

const KEY = 'assistant-sound';
const listeners = new Set<() => void>();

/** Survives a browser that keeps nothing. */
let now: boolean | undefined;

const subscribe = (onChange: () => void) => {
  listeners.add(onChange);

  return () => {
    listeners.delete(onChange);
  };
};

export const soundOn = () => {
  if (now === undefined) {
    try {
      now = localStorage.getItem(KEY) !== 'off';
    } catch {
      now = true;
    }
  }

  return now;
};

/** Whether answers are read aloud; the choice is remembered. */
export const setSoundOn = (on: boolean) => {
  now = on;

  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // It holds until the page closes.
  }

  listeners.forEach(listener => listener());
};

export const useSoundOn = () => useClientValue(subscribe, soundOn, true);
