import { useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n-client';
import type { Status, Turn } from '../context';
import { SCRIPT } from './script';

/** How long a word takes to say, seconds. */
const wordTime = (word: string) =>
  0.13 + word.length * 0.052 + (/[.!?…]$/.test(word) ? 0.42 : /[,:—]$/.test(word) ? 0.16 : 0);

/** Loudness inside a word: a hump per syllable, quieter towards its end. */
const loudness = (word: string, at: number) => {
  const sound = Math.min(1, 0.13 + word.length * 0.052);
  const x = (at * wordTime(word)) / sound;

  if (x >= 1) {
    return 0;
  }

  const syllables = Math.max(1, Math.round(word.length / 3));

  return Math.abs(Math.sin(Math.PI * x * syllables)) * (0.95 - x * 0.35);
};

const THINKING = 1300;

/** Demo only: plays prepared answers in silence, with the rhythm of speech. */
export const useDemoVoice = () => {
  const lang = useLang();
  const script = SCRIPT[lang];
  const [status, setStatus] = useState<Status>('idle');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [heard, setHeard] = useState('');
  const level = useRef(0);
  const cancel = useRef(() => {});
  const presses = useRef(0);
  const listening = useRef('');

  /** Runs through words at the pace of speech, moving the level. */
  const run = useCallback((words: string[], onWord: (count: number) => void, onEnd: () => void) => {
    let index = 0;
    let started = performance.now();
    let id = 0;

    const tick = (now: number) => {
      const at = (now - started) / 1000 / wordTime(words[index]);

      if (at >= 1) {
        index += 1;
        started = now;

        if (index >= words.length) {
          level.current = 0;
          onEnd();

          return;
        }

        onWord(index + 1);
      }

      const target = loudness(words[index], Math.min(at, 1));

      level.current += (target - level.current) * 0.35;
      id = requestAnimationFrame(tick);
    };

    onWord(1);
    id = requestAnimationFrame(tick);
    cancel.current = () => {
      cancelAnimationFrame(id);
      level.current = 0;
    };
  }, []);

  const answer = useCallback((question: string, text: string, pause = THINKING) => {
    cancel.current();
    const words = text.split(' ');
    const turnId = Date.now();

    setHeard('');
    setTurns(all => [...all, { id: turnId, question, words, spoken: 0 }]);
    setStatus('thinking');

    const timer = setTimeout(() => {
      setStatus('speaking');
      run(
        words,
        spoken => setTurns(all => all.map(
          turn => (turn.id === turnId ? { ...turn, spoken } : turn),
        )),
        () => setStatus('idle'),
      );
    }, pause);

    cancel.current = () => clearTimeout(timer);
  }, [run]);

  const introduce = useCallback(() => answer('', script.intro, 500), [answer, script]);

  const ask = useCallback((question: string) => {
    const known = script.answers.find(([text]) => text === question);

    answer(question, known ? known[1] || script.intro : script.fallback);
  }, [answer, script]);

  const stop = useCallback(() => {
    cancel.current();
    setStatus('idle');
    setHeard('');
    // What was cut off was never said: the text shows the whole answer from here on.
    setTurns(all => all.map(turn => ({ ...turn, spoken: turn.words.length })));
  }, []);

  const talk = useCallback(() => {
    if (status === 'thinking' || status === 'speaking') {
      stop();

      return;
    }

    if (status === 'listening') {
      ask(listening.current);

      return;
    }

    const [question] = script.answers[script.spoken[presses.current % script.spoken.length]];
    const words = question.split(' ');

    presses.current += 1;
    listening.current = question;
    cancel.current();
    setStatus('listening');
    setHeard('');

    const timer = setTimeout(() => {
      run(words, count => setHeard(words.slice(0, count).join(' ')), () => ask(question));
    }, 900);

    cancel.current = () => clearTimeout(timer);
  }, [ask, run, script, status, stop]);

  useEffect(() => () => cancel.current(), []);

  return { status, turns, heard, level, ask, introduce, talk, stop };
};
