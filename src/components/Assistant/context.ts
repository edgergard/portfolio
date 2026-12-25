import { createContext, useContext, type RefObject } from 'react';

/** What the assistant is doing right now. */
export type Status = 'idle' | 'listening' | 'thinking' | 'speaking';

export type Turn = {
  id: number;
  /** Empty for the introduction, which nobody asked for in words. */
  question: string;
  words: string[];
  /** Words said aloud so far. */
  spoken: number;
};

/** Three ways to see the voice; the demo switches between them. */
export type Look = 'glass' | 'rings' | 'type';

export type Assistant = {
  status: Status;
  turns: Turn[];
  /** The visitor's words while they are still speaking. */
  heard: string;
  /** Loudness of whoever speaks now, 0 to 1, updated every frame without rendering. */
  level: RefObject<number>;
  /** Speed of the button's flight in screen widths a second: the wine in the glass feels it. */
  sway: RefObject<{ x: number; y: number }>;
  ask: (question: string) => void;
  /** The introduction. */
  introduce: () => void;
  /** Starts listening, finishes the question, or stops the answer, whichever fits. */
  talk: () => void;
  stop: () => void;
  /** The floating menu is unfolded. */
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Where the button lives on the first screen; null on other pages. */
  berth: HTMLElement | null;
  setBerth: (el: HTMLElement | null) => void;
  /** The button has flown to the corner. */
  away: boolean;
  setAway: (away: boolean) => void;
  look: Look;
  setLook: (look: Look) => void;
};

const nothing = () => {};

/** Quiet stand-in outside the provider (tests, isolated sections). */
const SILENT: Assistant = {
  status: 'idle',
  turns: [],
  heard: '',
  level: { current: 0 },
  sway: { current: { x: 0, y: 0 } },
  ask: nothing,
  introduce: nothing,
  talk: nothing,
  stop: nothing,
  open: false,
  setOpen: nothing,
  berth: null,
  setBerth: nothing,
  away: false,
  setAway: nothing,
  look: 'glass',
  setLook: nothing,
};

export const AssistantContext = createContext<Assistant>(SILENT);

export const useAssistant = () => useContext(AssistantContext);

export const lastOf = (turns: Turn[]): Turn | undefined => turns[turns.length - 1];

/** A sentence ends with its mark; the site's Ukrainian and English use the same ones. */
const ENDS = /[.!?…]["»”)]?$/;

/** The sentence being said: its words and how many of them are out. */
export const currentSentence = (turn: Turn | undefined) => {
  if (!turn) {
    return { words: [], spoken: 0, at: 0 };
  }

  const said = Math.max(turn.spoken - 1, 0);
  let from = 0;

  for (let i = 0; i < said; i++) {
    if (ENDS.test(turn.words[i])) {
      from = i + 1;
    }
  }

  const end = turn.words.findIndex((word, i) => i >= from && ENDS.test(word));

  return {
    words: turn.words.slice(from, end < 0 ? undefined : end + 1),
    spoken: turn.spoken - from,
    at: from,
  };
};
