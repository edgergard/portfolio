import { INTRO, type AssistantEvent } from '@/lib/assistant/protocol';
import { speak, toBase64 } from '@/lib/assistant/speech';
import { isLang } from '@/lib/locale';
import { createRateLimit, WINDOW_MS } from '@/lib/rateLimit';
import { clientIp, sameOrigin } from '@/lib/sameOrigin';

/**
 * The introduction, read aloud. The words never change, so the CDN keeps the sound until the next
 * release and the voice is paid for about once per region. The page has the words itself: when
 * the voice fails, it shows them.
 */
export const runtime = 'nodejs';
export const maxDuration = 60;

const KEEP = 'public, max-age=3600, s-maxage=31536000';

// Only what the CDN does not have yet gets here.
const perVisitor = createRateLimit({ windowMs: WINDOW_MS, max: 6 });
const perDay = createRateLimit({ windowMs: 24 * 60 * 60 * 1000, max: 60 });

const silent = (status: number) =>
  Response.json({ error: 'failed' }, { status, headers: { 'Cache-Control': 'no-store' } });

const log = (error: unknown) =>
  // eslint-disable-next-line no-console
  console.error('Assistant: the introduction failed.', error instanceof Error ? error.message : error);

type Context = { params: Promise<{ lang: string }> };

export async function GET(request: Request, { params }: Context) {
  const { lang } = await params;

  if (!isLang(lang)) {
    return silent(404);
  }

  if (!sameOrigin(request)) {
    return silent(403);
  }

  if (perVisitor.limited(clientIp(request)) || perDay.limited('all')) {
    return silent(429);
  }

  const encoder = new TextEncoder();
  const line = (event: AssistantEvent) => encoder.encode(`${JSON.stringify(event)}\n`);
  let heard = () => {};

  const first = new Promise<void>(resolve => {
    heard = resolve;
  });
  const over = new AbortController();
  let done: Promise<void> = Promise.resolve();

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(line({ type: 'lang', lang }));
      controller.enqueue(line({ type: 'text', text: INTRO[lang] }));
      done = speak({
        text: INTRO[lang],
        lang,
        signal: over.signal,
        onAudio: sound => {
          controller.enqueue(line({ type: 'audio', audio: toBase64(sound) }));
          heard();
        },
      }).then(() => {
        controller.enqueue(line({ type: 'done' }));
        controller.close();
      });
      // A broken-off response is not kept by the CDN.
      done.catch(error => {
        if (!over.signal.aborted) {
          log(error);
          controller.error(error);
        }
      });
    },
    cancel: () => over.abort(),
  });

  try {
    // A voice that can't start is known before the first sound: then nothing is sent or kept.
    await Promise.race([first, done]);
  } catch {
    return silent(503);
  }

  return new Response(body, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': KEEP },
  });
}
