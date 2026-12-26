import type { Lang } from '@/lib/locale';
import { SAMPLE_RATE } from './protocol';
import { reserve } from './voice/budget';
import { say, voiceInstalled, warmUp } from './voice/engine';
import { readable } from './voice/readings';
import { createSentences, type Piece } from './voice/sentences';
import { halve, toPcm, trim } from './voice/sound';
import { loadStress, markStress } from './voice/stress';

/**
 * Text → voice, made by the site itself (voice/engine.ts), so it costs nothing. The text comes as
 * it is being written; every finished sentence is read at once.
 */

/** Seconds of silence after a sentence, and where one is cut at a comma. */
const PAUSE = 0.32;
const BREATH = 0.08;
/** Seconds of sound sent at a time. */
const PART = 0.5;

/** How long the visitor may wait for the next sound before the answer goes on as text, ms. */
const PATIENCE_MS = 6000;
/** Answers read at the same time: more of them would come out with gaps, a server has one core. */
const AT_ONCE = 2;

type Speech = {
  /** As it is being written. */
  text: ReadableStream<string>;
  lang: Lang;
  /** Gets every piece of sound: 16-bit samples at SAMPLE_RATE. */
  onAudio: (sound: Uint8Array) => void;
};

type Voice = {
  /** Reads an answer aloud; rejects when the voice fails, is too slow, or may not speak now. */
  speak: (speech: Speech) => Promise<void>;
  /** Ends the voice, whatever it is doing, and counts its time. To be called after every answer. */
  close: () => Promise<void>;
};

async function* piecesOf(
  text: Speech['text'], signal: AbortSignal,
): AsyncGenerator<Piece, void, undefined> {
  const sentences = createSentences();
  const reader = text.getReader();
  // Whoever stopped listening does not want the rest. This also ends the wait for more text.
  const leave = () => {
    reader.cancel().catch(() => {});
  };

  signal.addEventListener('abort', leave);

  try {
    for (;;) {
      const { value, done } = await reader.read();

      if (done) {
        break;
      }

      yield* sentences.take(value);
    }

    yield* sentences.end();
  } finally {
    signal.removeEventListener('abort', leave);
    leave();
  }
}

/** One piece as 16-bit samples, with the pause after it. */
const read = async (
  { text, open }: Piece, lang: Lang, how: Pick<Parameters<typeof say>[0], 'manner' | 'signal' | 'took'>,
) => {
  const words = readable(text, lang);
  const sound = await say({
    ...how, lang, text: lang === 'uk' ? markStress(words, await loadStress()) : words,
  });

  how.signal.throwIfAborted();

  // The engine makes twice as many samples as the page plays.
  return toPcm(trim(halve(sound), SAMPLE_RATE), Math.round((open ? BREATH : PAUSE) * SAMPLE_RATE));
};

const PART_BYTES = Math.round(PART * SAMPLE_RATE) * 2;

const inParts = (pcm: Uint8Array) => Array.from(
  { length: Math.ceil(pcm.length / PART_BYTES) },
  (_, i) => pcm.subarray(i * PART_BYTES, (i + 1) * PART_BYTES),
);

const NO_FILES = 'there are no voice files, see scripts/get-voice.mjs.';

/** Reads words that never change, once per build and as well as it can. */
export const record = async (text: string, lang: Lang) => {
  if (!voiceInstalled()) {
    throw new Error(NO_FILES);
  }

  const sentences = createSentences();
  const { signal } = new AbortController();
  const parts: Uint8Array[] = [];

  for (const piece of [...sentences.take(text), ...sentences.end()]) {
    parts.push(...inParts(await read(piece, lang, { manner: 'best', signal, took: () => {} })));
  }

  return parts;
};

/** Answers being read now. */
let speaking = 0;

/** Takes a place and time for one answer; the result gives them back. */
const enter = async () => {
  if (!voiceInstalled()) {
    throw new Error(NO_FILES);
  }

  if (speaking >= AT_ONCE) {
    throw new Error('the voice is busy with other answers.');
  }

  speaking += 1;
  const settle = await reserve();

  if (!settle) {
    speaking -= 1;

    throw new Error('the voice has no time left today.');
  }

  return (used: number) => {
    speaking -= 1;

    return settle(used);
  };
};

/**
 * Gets the voice ready while the answer is still being thought up: the first sentence then doesn't
 * wait for it. Nothing is loaded when the voice may not speak.
 */
export const openVoice = (lang: Lang): Voice => {
  const over = new AbortController();
  const { signal } = over;
  let used = 0;
  const took = (seconds: number) => {
    used += seconds;
  };

  const place = enter();
  const ready = place.then(() => Promise.all([warmUp(took), lang === 'uk' && loadStress()]));
  let reading: Promise<void> | undefined;

  // What fails here is told by `speak`, if it comes to that.
  ready.catch(() => {});

  return {
    speak: async ({ text, lang: spoken, onAudio }) => {
      /** When the sound that was sent will have been heard. */
      let heard = 0;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const expect = () => {
        clearTimeout(timer);
        timer = setTimeout(
          () => over.abort(new Error('the voice is too slow.')),
          Math.max(0, heard - Date.now()) + PATIENCE_MS,
        );
      };

      const stopped = new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason));
      });

      expect();
      reading = ready.then(async () => {
        let first = true;

        for await (const piece of piecesOf(text, signal)) {
          signal.throwIfAborted();

          if (!first) {
            expect();
          }

          // Only words that are still being written have someone waiting for them.
          const manner = first || speaking > 1 ? 'quick' : 'good';
          const pcm = await read(piece, spoken, { manner, signal, took });

          first = false;
          clearTimeout(timer);
          heard = Math.max(heard, Date.now()) + (pcm.length / 2 / SAMPLE_RATE) * 1000;
          inParts(pcm).forEach(onAudio);
        }
      });

      try {
        await Promise.race([reading, stopped]);
      } finally {
        clearTimeout(timer);
      }
    },
    close: async () => {
      over.abort();
      // Work that has begun is finished, and counts.
      await reading?.catch(() => {});
      await ready.catch(() => {});
      await place.then(leave => leave(used), () => {});
    },
  };
};

export const toBase64 = (sound: Uint8Array) => Buffer.from(sound).toString('base64');
