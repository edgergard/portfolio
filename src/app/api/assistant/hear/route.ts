import { NoTranscriptGeneratedError, transcribe } from 'ai';
import { LIMITS, type AssistantError } from '@/lib/assistant/protocol';
import { voiceConfigured } from '@/lib/assistant/speech';
import { JOBS } from '@/data/content';
import { createRateLimit, WINDOW_MS } from '@/lib/rateLimit';
import { clientIp, sameOrigin } from '@/lib/sameOrigin';

/**
 * A recorded question → its words, through Vercel AI Gateway (signs in like lib/assistant/speech.ts).
 * The recording is not stored; what was said is not logged. Hearing is billed by the second and the
 * length of a recording shows only afterwards, so a long one uses up its sender's share.
 */
export const runtime = 'nodejs';
export const maxDuration = 30;

const MODEL = 'openai/gpt-transcribe';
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
const perDay = createRateLimit({ windowMs: 24 * 60 * 60 * 1000, max: 300 });

const fail = (error: AssistantError | 'forbidden' | 'too_large', status: number) =>
  Response.json({ error }, { status });

const log = (message: string, error?: unknown) =>
  // eslint-disable-next-line no-console
  console.error(`Assistant: ${message}`, error instanceof Error ? error.message : error ?? '');

/** The Gateway's errors carry the status they came with. */
const statusOf = (error: unknown) => (error as { statusCode?: number } | null)?.statusCode ?? 0;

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

  if (!voiceConfigured()) {
    log('AI Gateway is not set up.');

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
    const { text, durationInSeconds } = await transcribe({
      model: MODEL,
      audio: recording,
      providerOptions: { openai: { languages: ['en', 'uk'], keywords: NAMES } },
      maxRetries: 1,
      abortSignal: over.signal,
    });

    seconds = durationInSeconds ?? seconds;

    return Response.json(
      { text: text.trim().slice(0, LIMITS.question) }, { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    if (NoTranscriptGeneratedError.isInstance(error)) {
      return Response.json({ text: '' });
    }

    log('the recording was not understood.', error);

    if ([401, 402, 403].includes(statusOf(error))) {
      return fail('not_configured', 503);
    }

    return statusOf(error) === 429 ? fail('busy', 429) : fail('failed', 502);
  } finally {
    clearTimeout(timer);

    // The first LIMITS.seconds are counted already.
    for (let rest = seconds - LIMITS.seconds; rest > 0; rest -= LIMITS.seconds) {
      perVisitor.limited(visitor);
      perDay.limited('all');
    }
  }
}
