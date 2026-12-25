import { createContext, useContext, type RefObject } from 'react';
import type { AssistantError } from '@/lib/assistant/protocol';
import type { Lang } from '@/lib/locale';
import type { MicError } from './voice/recorder';

/** What the assistant is doing right now; 'writing' is an answer without a voice. */
export type Status = 'idle' | 'listening' | 'thinking' | 'speaking' | 'writing';

/** What went wrong: 'unheard' when nothing was said, 'deaf' when recordings can't be understood. */
export type Notice = AssistantError | MicError | 'unheard' | 'deaf';

export type Turn = {
  id: number;
  /** Empty for the introduction, which nobody asked for in words. */
  question: string;
  /** The answer as far as it has come. */
  words: string[];
  /** Words said aloud so far; all of them when nobody reads them. */
  spoken: number;
  /** A voice reads it, or read it. */
  aloud?: boolean;
  /** The language of the answer. */
  lang: Lang;
};

export type Assistant = {
  status: Status;
  turns: Turn[];
  notice: Notice | null;
  /** Loudness of whoever speaks now, 0 to 1, updated every frame without rendering. */
  level: RefObject<number>;
  /** Answers are read aloud. */
  sound: boolean;
  setSound: (on: boolean) => void;
  ask: (question: string) => void;
  /** The introduction, as an answer to the question if there was one. */
  introduce: (question?: string) => void;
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
};

const nothing = () => {};

/** Quiet stand-in outside the provider (tests, isolated sections). */
const SILENT: Assistant = {
  status: 'idle',
  turns: [],
  notice: null,
  level: { current: 0 },
  sound: true,
  setSound: nothing,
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
