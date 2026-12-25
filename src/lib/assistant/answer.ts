import type { Lang } from '@/lib/locale';
import { LIMITS } from './protocol';

/** The code on the first line of an answer, and what could still become one. */
const CODE = /^\s*(en|uk)\b[\s:]+/;
const MAYBE_CODE = /^\s*(e|en|u|uk)?$/;
const UKRAINIAN = /[а-яґєії]/i;

type Listener = {
  onLang: (lang: Lang) => void;
  onText: (text: string) => void;
};

/**
 * Reads Claude's answer as it is written: the language from its first line, then clean text in
 * whole words, cut at the limit. `take` says whether more is wanted.
 */
export const createAnswer = ({ onLang, onText }: Listener) => {
  let head = '';
  let known = false;
  /** The word that is still being written. */
  let rest = '';
  let length = 0;

  /** Passes on whole words, each with the space before it. */
  const say = (text: string) => {
    let piece = '';

    for (const word of text.split(/\s+/)) {
      const next = word && `${length ? ' ' : ''}${word}`;

      if (length + next.length > LIMITS.answer) {
        onText(`${piece}…`);
        length = LIMITS.answer;

        return false;
      }

      piece += next;
      length += next.length;
    }

    if (piece) {
      onText(piece);
    }

    return true;
  };

  const write = (delta: string) => {
    // Markdown would be read aloud, and square brackets are stage directions for the voice.
    // A '#' stays only after a letter: C#.
    rest = (rest + delta.replace(/[*`[\]]/g, '')).replace(/(?<![\p{L}\p{N}])#+/gu, '');
    const end = rest.search(/\s\S*$/);

    if (end < 0) {
      return true;
    }

    const whole = rest.slice(0, end);

    rest = rest.slice(end + 1);

    return say(whole);
  };

  /** Without the first line the language shows in the letters. */
  const begin = () => {
    const code = CODE.exec(head);

    known = true;
    onLang(code ? code[1] as Lang : UKRAINIAN.test(head) ? 'uk' : 'en');

    return write(code ? head.slice(code[0].length) : head);
  };

  return {
    take: (delta: string) => {
      if (known) {
        return write(delta);
      }

      head += delta;

      return MAYBE_CODE.test(head) ? true : begin();
    },
    /** Nothing more will come. Says whether there was an answer. */
    end: () => {
      if (!known && head.trim() && !CODE.test(`${head}\n`)) {
        begin();
      }

      if (length < LIMITS.answer) {
        say(rest);
      }

      return length > 0;
    },
  };
};
