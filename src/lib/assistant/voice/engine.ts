import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { InferenceSession, Tensor } from 'onnxruntime-node';
import type { Lang } from '@/lib/locale';

/**
 * Reads a sentence aloud right here, in the site's own server function: Supertonic 3 through ONNX
 * Runtime, about twice as fast as speech on one processor core. The files come with the build
 * (scripts/get-voice.mjs), so there is no service to pay and no key.
 */
const DIR = path.join(process.cwd(), 'voice');
const FILES = [
  'duration_predictor.onnx', 'text_encoder.onnx', 'vector_estimator.onnx', 'vocoder.onnx',
  'unicode_indexer.json', 'style.json',
];

/** Samples a second in what the model makes. */
export const ENGINE_RATE = 44_100;
/** Samples in one step of the sound's draft, and the numbers that describe a step. */
const STEP = 512 * 6;
const DEPTH = 24 * 6;
/** The model's own pace is a little slow. */
const SPEED = 1.05;
/** How many times the draft is refined: fewer is faster and rougher. */
const FINE = 8;
const QUICK = 5;
/** Slower than this, in seconds of work per second of speech, and the visitor would hear gaps. */
const TOO_SLOW = 0.65;
/** A phrase shorter than this, in seconds, says nothing about the pace: it always takes longer. */
const TELLING = 2;

type Style = { data: number[][][]; dims: number[] };
type Kit = {
  tensor: typeof Tensor;
  duration: InferenceSession;
  encoder: InferenceSession;
  estimator: InferenceSession;
  vocoder: InferenceSession;
  /** The model's number for every UTF-16 code, -1 when it doesn't know the character. */
  codes: number[];
  durationStyle: Tensor;
  voiceStyle: Tensor;
};

export const voiceInstalled = () => FILES.every(file => existsSync(path.join(DIR, file)));

const now = () => performance.now() / 1000;

/** Seconds that loading took, told once to whoever asks first. */
let loading = 0;

const load = async (): Promise<Kit> => {
  const start = now();
  const { InferenceSession, Tensor } = await import('onnxruntime-node');
  // A function has one core, and what isn't running is not paid for.
  const open = (file: string) => InferenceSession.create(path.join(DIR, file), {
    intraOpNumThreads: 1, interOpNumThreads: 1, logSeverityLevel: 3,
  });
  const json = async (file: string) => JSON.parse(await readFile(path.join(DIR, file), 'utf8'));
  const { style_ttl: voice, style_dp: duration } = await json('style.json') as Record<string, Style>;
  const style = ({ data, dims }: Style) =>
    new Tensor('float32', Float32Array.from(data.flat(2)), dims);

  const loaded = {
    tensor: Tensor,
    codes: await json('unicode_indexer.json'),
    durationStyle: style(duration),
    voiceStyle: style(voice),
    // One by one: each blocks the server for a moment.
    duration: await open('duration_predictor.onnx'),
    encoder: await open('text_encoder.onnx'),
    estimator: await open('vector_estimator.onnx'),
    vocoder: await open('vocoder.onnx'),
  };

  loading = now() - start;

  return loaded;
};

let kit: Promise<Kit> | undefined;

/** Loads the voice once per server instance; can be called ahead of the first sentence. */
export const warmUp = async (took: (seconds: number) => void) => {
  kit ??= load().catch(error => {
    kit = undefined;
    throw error;
  });
  const loaded = await kit;

  took(loading);
  loading = 0;

  return loaded;
};

let line: Promise<unknown> = Promise.resolve();

/**
 * The work blocks the server and wants a whole core, so it is done one part at a time, and between
 * the parts others get their turn. This way the time of a part is its own, whoever else is heard.
 */
const inLine = <T>(work: () => Promise<T>): Promise<T> => {
  const turn = line.then(work);

  line = turn.catch(() => {});

  return turn;
};

/** What the model was taught to read: plain punctuation, no decoration, an end to every phrase. */
const plain = (text: string) => {
  const words = text
    .normalize('NFKD')
    .replace(/\p{Extended_Pictographic}|[\u{1f1e6}-\u{1f1ff}\ufe0f\u200d♥☆♡©\\]/gu, '')
    .replace(/[–‑—]/g, '-')
    .replace(/[“”„«»]/g, '"')
    .replace(/[‘’´`]/g, '\'')
    .replace(/[¯_[\]|/#→←]/g, ' ')
    .replace(/ (?=[,.!?;:'])/g, '')
    .replace(/(["'])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  return /[.!?;:,'")\]}…]$/.test(words) ? words : `${words}.`;
};

/** The same noise for the same text, so a sentence always sounds the same. */
const noise = (text: string, length: number) => {
  let seed = 7;

  for (let i = 0; i < text.length; i += 1) {
    seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
  }

  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return Float32Array.from({ length }, () =>
    Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()));
};

/** Seconds of work per second of speech at its best here; a fair guess until it is known. */
let pace = 0.45;

type Phrase = {
  /** A few hundred characters at most. */
  text: string;
  lang: Lang;
  /**
   * "quick" is a little rougher and takes a third less time, for someone who is waiting; "good" is
   * quick only on a slow server; "best" takes the time it needs, for a recording.
   */
  manner: 'quick' | 'good' | 'best';
  signal: AbortSignal;
  /** Told how many seconds of the processor each part of the work took. */
  took: (seconds: number) => void;
};

/** One sentence or phrase as samples from -1 to 1 at ENGINE_RATE. */
export const say = async ({ text, lang, manner, signal, took }: Phrase) => {
  const {
    tensor: T, codes, durationStyle, voiceStyle, duration, encoder, estimator, vocoder,
  } = await warmUp(took);
  let worked = 0;

  const run = (session: InferenceSession, feeds: Record<string, Tensor>) => inLine(async () => {
    signal.throwIfAborted();
    const start = now();
    const out = (await session.run(feeds))[session.outputNames[0]];
    const passed = now() - start;

    worked += passed;
    took(passed);

    return out;
  });

  const marked = `<${lang}>${plain(text)}</${lang}>`;
  const ids = Array.from({ length: marked.length }, (_, i) => codes[marked.charCodeAt(i)] ?? -1)
    .filter(id => id >= 0);
  const count = ids.length;
  const textIds = new T('int64', BigInt64Array.from(ids, BigInt), [1, count]);
  const textMask = new T('float32', new Float32Array(count).fill(1), [1, 1, count]);

  const length = await run(duration, {
    text_ids: textIds, style_dp: durationStyle, text_mask: textMask,
  });
  const seconds = Number(length.data[0]) / SPEED;
  const samples = Math.floor(seconds * ENGINE_RATE);
  const steps = Math.max(1, Math.ceil(samples / STEP));

  const words = await run(encoder, {
    text_ids: textIds, style_ttl: voiceStyle, text_mask: textMask,
  });
  const mask = new T('float32', new Float32Array(steps).fill(1), [1, 1, steps]);
  const rounds = manner === 'best' || (manner === 'good' && pace < TOO_SLOW) ? FINE : QUICK;
  const total = new T('float32', [rounds], [1]);
  let draft: Tensor = new T('float32', noise(marked, DEPTH * steps), [1, DEPTH, steps]);

  const before = worked;

  for (let round = 0; round < rounds; round += 1) {
    draft = await run(estimator, {
      noisy_latent: draft,
      text_emb: words,
      style_ttl: voiceStyle,
      text_mask: textMask,
      latent_mask: mask,
      current_step: new T('float32', [round], [1]),
      total_step: total,
    });
  }

  const round = (worked - before) / rounds;
  const wave = await run(vocoder, { latent: draft });

  if (seconds > TELLING) {
    // What it would have taken with all the rounds; one slow moment is not yet a slow server.
    pace = (pace + (worked + round * (FINE - rounds)) / seconds) / 2;
  }

  return (wave.data as Float32Array).subarray(0, samples);
};
