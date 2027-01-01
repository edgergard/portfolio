/**
 * Cuts an answer that is still being written into pieces for the voice. A piece is a sentence: the
 * voice needs the whole of it to find the tone. Only the first one may end at a comma, because the
 * visitor is waiting for the first word.
 */

/** Characters before a full stop: "Yes." alone sounds clipped, so it is said with the next one. */
const SHORT = 16;
/** Characters before a comma that may end the first piece, and how much has to be written by then. */
const OPENING = 28;
const WAITED = 48;
/** Longer sentences are cut at a comma, or at a space. */
const LONG = 280;

/** The end of a sentence, seen only once the next one has begun: "Next.js", "B.Sc. in", "3.5". */
const END = /[.!?…]+["'”’»)]*\s+(?=["'“«(]?[\p{Lu}\d])|\s*\n\s*/gu;

export type Piece = {
  text: string;
  /** Whether the sentence goes on in the next piece. */
  open: boolean;
};

export const createSentences = () => {
  let rest = '';
  let first = true;

  /** Where the first piece of what is written ends; 0 while it can't be told. */
  const cut = (): { at: number; open: boolean } => {
    for (const { index = 0, 0: end } of rest.matchAll(END)) {
      const at = index + end.length;
      const initial = /(?:^|\s)\p{Lu}\.\s*$/u.test(rest.slice(0, at));

      if (at > LONG) {
        break;
      }

      if (index >= SHORT && !initial) {
        return { at, open: false };
      }
    }

    const until = (limit: number, pattern: RegExp) =>
      Math.max(0, ...[...rest.slice(0, limit).matchAll(pattern)].map(({ index = 0 }) => index + 2));

    if (first && rest.length >= WAITED) {
      const comma = rest.slice(OPENING).search(/[,;:]\s/);

      if (comma >= 0) {
        return { at: OPENING + comma + 2, open: true };
      }
    }

    return rest.length > LONG
      ? { at: until(LONG, /[,;:]\s/g) || until(LONG, /\S\s/g) || LONG, open: true }
      : { at: 0, open: true };
  };

  const pieces = () => {
    const ready: Piece[] = [];

    for (let { at, open } = cut(); at > 0; { at, open } = cut()) {
      const text = rest.slice(0, at).trim();

      rest = rest.slice(at);

      if (text) {
        ready.push({ text, open });
        first = false;
      }
    }

    return ready;
  };

  return {
    /** More of the answer; returns what can be said already. */
    take: (text: string) => {
      rest += text;

      return pieces();
    },
    /** The answer is over: the last sentence. */
    end: () => {
      const ready = pieces();
      const text = rest.trim();

      rest = '';

      return text ? [...ready, { text, open: false }] : ready;
    },
  };
};
