import { experimental_streamSpeech as streamSpeech } from 'ai';
import type { Lang } from '@/lib/locale';
import { SAMPLE_RATE } from './protocol';

/**
 * Text → voice, through Vercel AI Gateway. On Vercel the site signs in by itself (OIDC) and pays
 * with the team's Gateway credits; elsewhere AI_GATEWAY_API_KEY is needed.
 */
const MODEL = 'elevenlabs/eleven-v4-turbo';
/** One of ElevenLabs' stock voices, the same one in both languages. */
const VOICE = 'CwhRBWXzGAHq8TQ4Fs17';
/** How long the voice may stay silent, before the first sound or in the middle. */
const SILENCE_MS = 8000;

export const voiceConfigured = () => Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL);

type Speech = {
  /** Whole, or as it is being written. */
  text: string | ReadableStream<string>;
  lang: Lang;
  /** Gets every piece of sound: 16-bit samples at SAMPLE_RATE. */
  onAudio: (sound: Uint8Array) => void;
  signal: AbortSignal;
};

/** Reads the text aloud; rejects when the voice fails or keeps silent for too long. */
export const speak = async ({ text, lang, onAudio, signal }: Speech) => {
  if (!voiceConfigured()) {
    throw new Error('AI Gateway is not set up: no AI_GATEWAY_API_KEY and not on Vercel.');
  }

  const over = new AbortController();
  const leave = () => over.abort(signal.reason);
  const giveUp = () => over.abort(new Error('the voice kept silent for too long'));

  signal.throwIfAborted();
  signal.addEventListener('abort', leave);
  let timer = setTimeout(giveUp, SILENCE_MS);

  try {
    const { audioStream } = streamSpeech({
      model: MODEL,
      text,
      voice: VOICE,
      language: lang,
      outputFormat: { type: 'audio/pcm', rate: SAMPLE_RATE },
      // This model takes text as it is written only when its voices are named up front.
      providerOptions: { elevenlabs: { dialogue: { voices: [VOICE] } } },
      abortSignal: over.signal,
      // Whatever ends the voice also rejects the stream below.
      onError: () => {},
    });

    for await (const sound of audioStream) {
      clearTimeout(timer);
      timer = setTimeout(giveUp, SILENCE_MS);
      onAudio(sound);
    }
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', leave);
  }
};

export const toBase64 = (sound: Uint8Array) => Buffer.from(sound).toString('base64');
