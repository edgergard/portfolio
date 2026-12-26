import Anthropic from '@anthropic-ai/sdk';
import { waitUntil } from '@vercel/functions';
import { z } from 'zod';
import { createAnswer } from '@/lib/assistant/answer';
import { SYSTEM_PROMPT, userMessage } from '@/lib/assistant/prompt';
import { LIMITS, type AssistantError, type AssistantEvent } from '@/lib/assistant/protocol';
import { openVoice, toBase64 } from '@/lib/assistant/speech';
import { LOCALES } from '@/lib/locale';
import { createRateLimit, WINDOW_MS } from '@/lib/rateLimit';
import { clientIp, sameOrigin } from '@/lib/sameOrigin';

/**
 * A question about Oleksandr → an answer in text and in voice, both as they are being made.
 * Env (server only, set in Vercel):
 *   ANTHROPIC_API_KEY  a Claude API key; without it the assistant only introduces itself
 * The voice is made here and costs nothing (lib/assistant/speech.ts); when it fails or its time
 * for the day is over, the same answer comes as text. Questions are not stored or logged. The page
 * is public, so spending is bounded by the length of an answer, per visitor, per instance per day
 * and by the spend limit in the Claude Console.
 */
export const runtime = 'nodejs';
export const maxDuration = 90;

const MODEL = 'claude-sonnet-5-6';
/** Thinking counts too; the answer itself is a few hundred tokens and is cut at LIMITS.answer. */
const MAX_TOKENS = 3000;
/** How long Claude may stay silent, before the answer or in the middle of it. */
const SILENCE_MS = 20_000;
/** A question and six answers, written in Ukrainian and escaped, fit well within this. */
const MAX_BODY = 60_000;

const RequestSchema = z.object({
  question: z.string().trim().min(1).max(LIMITS.question),
  history: z.array(z.object({
    question: z.string().max(LIMITS.question),
    answer: z.string().max(LIMITS.answer + 1),
  })).max(LIMITS.history),
  lang: z.enum(LOCALES),
  voice: z.boolean(),
});

const perVisitor = createRateLimit({ windowMs: WINDOW_MS, max: 20 });
const perDay = createRateLimit({ windowMs: 24 * 60 * 60 * 1000, max: 300 });

const fail = (error: AssistantError | 'forbidden' | 'too_large', status: number) =>
  Response.json({ error }, { status });

/** Says what went wrong, never what was asked. */
const log = (message: string, error?: unknown) =>
  // eslint-disable-next-line no-console
  console.error(`Assistant: ${message}`, error instanceof Error ? error.message : error ?? '');

type Input = z.infer<typeof RequestSchema>;
type Send = (event: AssistantEvent) => void;

/** Claude writes, the voice reads along. Ends when both have finished. */
const reply = async (input: Input, send: Send, signal: AbortSignal) => {
  // No retries: the visitor is told at once and can ask again.
  const claude = new Anthropic({
    maxRetries: 0, timeout: SILENCE_MS, streamIdleTimeout: SILENCE_MS,
  });
  const stream = claude.beta.messages.stream(
    {
      model: MODEL,
      max_tokens: MAX_TOKENS,
      // Quick to start: the visitor is waiting for the first word.
      output_config: { effort: 'low' },
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: userMessage(input) }],
      // A harmless question that trips a safety classifier is answered by another model instead.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    },
    // The visitor left or pressed Stop: stop paying for the answer.
    // On Vercel this needs supportsCancellation in vercel.json.
    { signal },
  );

  // Claude has got the question and thinks; meanwhile the voice clears its throat.
  const voice = input.voice ? openVoice(input.lang) : undefined;

  if (voice) {
    // Every answer ends with `signal`. The server then stays until the voice's time is counted.
    waitUntil(new Promise<void>(resolve => {
      signal.addEventListener('abort', () => resolve(voice.close()));
    }));
  }

  let reading: Promise<void> | undefined;
  let script: ReadableStreamDefaultController<string> | undefined;

  const answer = createAnswer({
    onLang: lang => {
      send({ type: 'lang', lang });

      const text = voice && new ReadableStream<string>({
        start: controller => {
          script = controller;
        },
        cancel: () => {
          script = undefined;
        },
      });

      reading = text && voice.speak({
        text, lang, onAudio: sound => send({ type: 'audio', audio: toBase64(sound) }),
      }).catch(error => {
        script = undefined;

        if (!signal.aborted) {
          log('the voice failed.', error);
          send({ type: 'silent' });
        }
      });
    },
    onText: text => {
      send({ type: 'text', text });
      script?.enqueue(text);
    },
  });
  let stop: string | null = 'cut';

  for await (const event of stream) {
    if (event.type === 'message_delta') {
      stop = event.delta.stop_reason;
    } else if (event.type === 'content_block_delta' && event.delta.type === 'text_delta'
      && !answer.take(event.delta.text)) {
      // Long enough: leaving the loop also closes the request to Claude.
      break;
    }
  }

  if (!answer.end()) {
    log(`no answer (${stop})`);
    send({ type: 'error', error: stop === 'refusal' ? 'declined' : 'failed' });

    return;
  }

  script?.close();
  await reading;
  send({ type: 'done' });
};

const errorOf = (error: unknown): AssistantError => {
  if (!(error instanceof Anthropic.APIError)) {
    return 'failed';
  }

  // Too many requests or too much load on Claude, also in the middle of an answer: later may work.
  if (error.type === 'rate_limit_error' || error.type === 'overloaded_error' || error.status === 529) {
    return error.errorCode === 'enforced_spend_limit_reached' ? 'not_configured' : 'busy';
  }

  // The key, its rights, its billing or its spend limit (a 400): trying again won't help.
  return [400, 401, 402, 403].includes(error.status ?? 0) ? 'not_configured' : 'failed';
};

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return fail('forbidden', 403);
  }

  const raw = await request.text();

  if (raw.length > MAX_BODY) {
    return fail('too_large', 413);
  }

  let body: unknown;

  try {
    body = JSON.parse(raw);
  } catch {
    return fail('invalid', 400);
  }

  const parsed = RequestSchema.safeParse(body);

  if (!parsed.success) {
    return fail('invalid', 400);
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    log('ANTHROPIC_API_KEY is not set.');

    return fail('not_configured', 503);
  }

  if (perVisitor.limited(clientIp(request))) {
    return fail('rate_limited', 429);
  }

  if (perDay.limited('all')) {
    log('the limit of a day is reached.');

    return fail('not_configured', 503);
  }

  const encoder = new TextEncoder();
  /** The visitor left, or Claude failed halfway: the voice ends too. */
  const over = new AbortController();
  const { signal } = over;

  request.signal.addEventListener('abort', () => over.abort());

  const answer = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AssistantEvent) => {
        if (!signal.aborted) {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        }
      };

      try {
        await reply(parsed.data, send, signal);
      } catch (error) {
        if (!signal.aborted) {
          log('the request to Claude failed.', error);
          send({ type: 'error', error: errorOf(error) });
        }
      }

      over.abort();

      try {
        controller.close();
      } catch {
        // Already closed: the visitor left.
      }
    },
    cancel: () => over.abort(),
  });

  return new Response(answer, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
