import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT, userMessage } from '@/lib/model3d/prompt';
import {
  copiesOf, LIMITS, parseLine, RequestSchema, type BuildError, type BuildEvent,
} from '@/lib/model3d/spec';
import { createRateLimit, WINDOW_MS } from '@/lib/rateLimit';
import { clientIp, sameOrigin } from '@/lib/sameOrigin';

/**
 * A visitor's words → a 3D model, through the Claude API.
 * Env (server only, set in Vercel):
 *   ANTHROPIC_API_KEY  a Claude API key; without it the hero only plays its saved examples
 * Claude answers in JSON Lines; every line is checked here (lib/model3d/spec.ts) and only checked
 * parts are passed on, as they arrive. The page is public, so spending is bounded four ways: a cap
 * on the answer, per visitor, per instance per day, and the spend limit in the Claude Console.
 */
export const runtime = 'nodejs';
/** Room for the longest answer; most take well under a minute. */
export const maxDuration = 300;

const MODEL = 'claude-opus-5-6';
/** Bounds the price of one answer; a 40-part model takes about half of it. */
const MAX_TOKENS = 8000;
/** How long Claude may stay silent, before the answer or in the middle of it. */
const SILENCE_MS = 30_000;
/** A full model sent back for a change fits well within this. */
const MAX_BODY = 60_000;

const perVisitor = createRateLimit({ windowMs: WINDOW_MS, max: 6 });
const perDay = createRateLimit({ windowMs: 24 * 60 * 60 * 1000, max: 150 });

const fail = (error: BuildError | 'forbidden' | 'too_large', status: number) => Response.json({ error }, { status });

const log = (message: string, detail?: unknown) =>
  // eslint-disable-next-line no-console
  console.error(`3D model: ${message}`, detail ?? '');

type Input = ReturnType<typeof RequestSchema.parse>;
type Send = (event: BuildEvent) => void;

/** Reads Claude's stream line by line and sends on what fits the spec. */
const build = async (request: Request, input: Input, send: Send) => {
  const started = Date.now();
  // No retries: the visitor is told at once and can press the button again.
  const claude = new Anthropic({
    maxRetries: 0, timeout: SILENCE_MS, streamIdleTimeout: SILENCE_MS,
  });
  const stream = claude.beta.messages.stream(
    {
      model: MODEL,
      max_tokens: MAX_TOKENS,
      // Quick to start: the visitor is watching.
      output_config: { effort: 'low' },
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: userMessage(input.prompt, input.base) }],
      // A harmless prompt that trips a safety classifier is answered by another model instead.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    },
    // The visitor left or asked for something else: stop paying for the answer.
    // On Vercel this needs supportsCancellation in vercel.json.
    { signal: request.signal },
  );

  let buffer = '';
  let parts = 0;
  let meshes = 0;
  let declined = false;
  let isNew = !input.base;

  const take = (raw: string) => {
    const line = parseLine(raw);

    if (line?.kind === 'title') {
      send({ type: 'title', title: line.title, isNew: line.isNew });
      isNew ||= line.isNew;
    } else if (line?.kind === 'decline') {
      declined = true;
    } else if (line && parts < LIMITS.parts && meshes + copiesOf(line.part) <= LIMITS.meshes) {
      parts += 1;
      meshes += copiesOf(line.part);
      send({ type: 'part', part: line.part });
    }
  };

  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      const lines = (buffer + event.delta.text).split('\n');

      buffer = lines.pop() ?? '';
      lines.forEach(take);
    }
  }

  take(buffer);

  const { stop_reason: stop, usage } = await stream.finalMessage();

  if (declined || stop === 'refusal') {
    send({ type: 'error', error: 'declined' });
  // A changed model cut short would lose its last parts; a new one is still worth showing.
  } else if (parts === 0 || (!isNew && stop !== 'end_turn')) {
    log(`no usable parts (${stop})`);
    send({ type: 'error', error: 'failed' });
  } else {
    send({ type: 'done', ms: Date.now() - started, tokens: usage.output_tokens });
  }
};

const errorOf = (error: unknown): BuildError => {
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
    return fail('busy', 429);
  }

  const encoder = new TextEncoder();

  const answer = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: BuildEvent) => {
        if (!request.signal.aborted) {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        }
      };

      try {
        await build(request, parsed.data, send);
      } catch (error) {
        if (!request.signal.aborted) {
          log('the request to Claude failed.', error instanceof Error ? error.message : error);
          send({ type: 'error', error: errorOf(error) });
        }
      }

      try {
        controller.close();
      } catch {
        // Already closed: the visitor left.
      }
    },
  });

  return new Response(answer, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
