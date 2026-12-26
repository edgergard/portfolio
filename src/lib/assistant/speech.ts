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

type Speech = {
  /** Whole, or as it is being written. */
  text: string | ReadableStream<string>;
  lang: Lang;
  /** Gets every piece of sound: 16-bit samples at SAMPLE_RATE. */
  onAudio: (sound: Uint8Array) => void;
  signal: AbortSignal;
};

async function* piecesOf(text: Speech['text']): AsyncGenerator<Piece, void, undefined> {
  const sentences = createSentences();

  if (typeof text === 'string') {
    yield* sentences.take(text);
  } else {
    const reader = text.getReader();

    try {
      for (;;) {
        const { value, done } = await reader.read();

        if (done) {
          break;
        }

        yield* sentences.take(value);
      }
    } finally {
      // Whoever stopped listening does not want the rest.
      reader.cancel().catch(() => {});
    }
  }

  yield* sentences.end();
}

/** Loads the voice ahead of the first sentence. What fails here fails again, and loudly, in speak. */
export const prepareVoice = (lang: Lang) => {
  if (voiceInstalled()) {
    Promise.all([warmUp(), lang === 'uk' && loadStress()]).catch(() => {});
  }
};

/** Reads the text aloud, whatever it takes. */
const read = async ({ text, lang, onAudio, signal }: Speech, took: (seconds: number) => void) => {
  if (!voiceInstalled()) {
    throw new Error('there are no voice files, see scripts/get-voice.mjs.');
  }

  const stress = lang === 'uk' ? await loadStress() : null;
  const part = Math.round(PART * SAMPLE_RATE) * 2;
  // Only words that are still being written have someone waiting for them.
  let hurry = typeof text !== 'string';

  for await (const piece of piecesOf(text)) {
    signal.throwIfAborted();

    const words = readable(piece.text, lang);
    const sound = await say({
      text: stress ? markStress(words, stress) : words, lang, hurry, signal, took,
    });

    hurry = false;
    signal.throwIfAborted();

    const pause = Math.round((piece.open ? BREATH : PAUSE) * SAMPLE_RATE);
    // The engine makes twice as many samples as the page plays.
    const pcm = toPcm(trim(halve(sound), SAMPLE_RATE), pause);

    for (let at = 0; at < pcm.length; at += part) {
      onAudio(pcm.subarray(at, at + part));
    }
  }
};

/** Reads words that never change, once per build. */
export const record = async (text: string, lang: Lang) => {
  const parts: Uint8Array[] = [];

  await read({
    text, lang, signal: new AbortController().signal, onAudio: sound => parts.push(sound),
  }, () => {});

  return parts;
};

/** Reads an answer aloud; rejects when the voice fails or its time for the day is over. */
export const speak = async (speech: Speech) => {
  const settle = await reserve();

  if (!settle) {
    throw new Error('the voice has used up its time for today.');
  }

  let used = 0;

  try {
    await read(speech, seconds => {
      used += seconds;
    });
  } finally {
    await settle(used);
  }
};

export const toBase64 = (sound: Uint8Array) => Buffer.from(sound).toString('base64');
