import { z } from 'zod';
import { LIMITS, type AssistantError } from '@/lib/assistant/protocol';
import { JOBS } from '@/data/content';
import { createRateLimit, WINDOW_MS } from '@/lib/rateLimit';
import { clientIp, sameOrigin } from '@/lib/sameOrigin';

/**
 * A recorded question → its words, by Whisper on Groq's free plan.
 * Env (server only, set in Vercel):
 *   GROQ_API_KEY  from console.groq.com, no card needed; without it questions can only be typed
 * What is over the free limits is turned down, never billed. The recording is not stored here; what
 * was said is not logged. Hearing is counted by the second and the length of a recording shows only
 * afterwards, so a long one uses up its sender's share.
 */
export const runtime = 'nodejs';
export const maxDuration = 30;

const HEARING_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const MODEL = 'whisper-large-v3';
const PATIENCE_MS = 20_000;
/** Shorter than any spoken word in any browser's format. */
const TOO_SHORT = 800;
/** What the page's recorder makes, to guess the length of a recording by its size. */
const BYTES_PER_SECOND = 4000;

/** Names a listener would misspell. */
const NAMES = [...new Set([
  'Oleksandr Bryksin', 'Олександр Бриксін', ...JOBS.flatMap(job => [job.company, ...job.stack]),
])];

const perVisitor = createRateLimit({ windowMs: WINDOW_MS, max: 20 });
// As many as the free plan hears in a day.
const perDay = createRateLimit({ windowMs: 24 * 60 * 60 * 1000, max: 100 });

const fail = (error: AssistantError | 'forbidden' | 'too_large', status: number) =>
  Response.json({ error }, { status });

const log = (message: string, error?: unknown) =>
  // eslint-disable-next-line no-console
  console.error(`Assistant: ${message}`, error instanceof Error ? error.message : error ?? '');

const HeardSchema = z.object({
  text: z.string(),
  duration: z.number().optional(),
  segments: z.array(z.object({
    text: z.string(), no_speech_prob: z.number(), avg_logprob: z.number(),
  })).optional(),
});

/** Groq tells the format by the file's name: Chrome and Firefox record WebM or Ogg, Safari MP4. */
const nameOf = (recording: Uint8Array) => {
  const start = String.fromCharCode(...recording.subarray(0, 12));

  return start.startsWith('OggS') ? 'question.ogg' : start.slice(4, 8) === 'ftyp' ? 'question.mp4' : 'question.webm';
};

/** In silence Whisper makes up a phrase; it does say that it doubts it. */
const wordsIn = ({ text, segments }: z.infer<typeof HeardSchema>) => (segments
  ? segments.filter(one => one.no_speech_prob < 0.6 || one.avg_logprob > -1).map(one => one.text).join('')
  : text).trim();

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return fail('forbidden', 403);
  }

  if (Number(request.headers.get('content-length')) > LIMITS.recording) {
    return fail('too_large', 413);
  }

  const recording = new Uint8Array(await request.arrayBuffer());

  if (recording.length > LIMITS.recording) {
    return fail('too_large', 413);
  }

  if (!recording.length) {
    return fail('invalid', 400);
  }

  const key = process.env.GROQ_API_KEY;

  if (!key) {
    log('GROQ_API_KEY is not set.');

    return fail('not_configured', 503);
  }

  if (recording.length < TOO_SHORT) {
    return Response.json({ text: '' });
  }

  const visitor = clientIp(request);

  if (perVisitor.limited(visitor)) {
    return fail('rate_limited', 429);
  }

  if (perDay.limited('all')) {
    log('the limit of a day is reached.');

    return fail('not_configured', 503);
  }

  const over = new AbortController();
  const leave = () => over.abort();
  const timer = setTimeout(leave, PATIENCE_MS);
  let seconds = recording.length / BYTES_PER_SECOND;

  request.signal.addEventListener('abort', leave);

  try {
    const body = new FormData();

    body.set('file', new Blob([recording]), nameOf(recording));
    body.set('model', MODEL);
    body.set('prompt', NAMES.join(', '));
    body.set('response_format', 'verbose_json');
    body.set('temperature', '0');

    const response = await fetch(HEARING_URL, {
      method: 'POST', body, signal: over.signal, headers: { Authorization: `Bearer ${key}` },
    });

    if (!response.ok) {
      log(`the recording was not taken (${response.status}).`);

      if ([401, 402, 403].includes(response.status)) {
        return fail('not_configured', 503);
      }

      return response.status === 429 ? fail('busy', 429) : fail('failed', 502);
    }

    const heard = HeardSchema.parse(await response.json());

    seconds = heard.duration ?? seconds;

    return Response.json(
      { text: wordsIn(heard).slice(0, LIMITS.question) }, { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    log('the recording was not understood.', error);

    return fail('failed', 502);
  } finally {
    clearTimeout(timer);

    // The first LIMITS.seconds are counted already.
    for (let rest = seconds - LIMITS.seconds; rest > 0; rest -= LIMITS.seconds) {
      perVisitor.limited(visitor);
      perDay.limited('all');
    }
  }
}
