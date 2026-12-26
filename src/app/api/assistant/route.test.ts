import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AssistantEvent } from '@/lib/assistant/protocol';

const claude = vi.fn();
const say = vi.hoisted(() => vi.fn());
const voiceInstalled = vi.hoisted(() => vi.fn());
const warmUp = vi.hoisted(() => vi.fn());

/** Vercel's shared cache, where the voice's day is counted. */
const cache = vi.hoisted(() => new Map<string, unknown>());

vi.mock('@/lib/assistant/voice/engine', () => ({ say, voiceInstalled, warmUp }));
/** What the server still does after the answer. */
const afterwards = vi.hoisted(() => [] as Promise<unknown>[]);

vi.mock('@vercel/functions', () => ({
  waitUntil: (work: Promise<unknown>) => void afterwards.push(work),
  getCache: () => ({
    get: async (key: string) => cache.get(key),
    set: async (key: string, value: unknown) => void cache.set(key, value),
  }),
}));

/** The Claude API's event stream for an answer, cut into small pieces like the real one. */
const written = (text: string, stop = 'end_turn') => {
  const events: [string, object][] = [
    ['message_start', {
      message: {
        id: 'msg_1', type: 'message', role: 'assistant', model: 'm', content: [],
        stop_reason: null, stop_sequence: null, usage: { input_tokens: 9, output_tokens: 1 },
      },
    }],
    ['content_block_start', { index: 0, content_block: { type: 'text', text: '' } }],
    ...(text.match(/[\s\S]{1,17}/g) ?? []).map((piece): [string, object] =>
      ['content_block_delta', { index: 0, delta: { type: 'text_delta', text: piece } }]),
    ['content_block_stop', { index: 0 }],
    ['message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 32 } }],
    ['message_stop', {}],
  ];
  const body = events.map(([type, data]) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`).join('');

  return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
};

type Phrase = { text: string; lang: string; signal: AbortSignal; took: (seconds: number) => void };

/** A tenth of a second of a loud voice. */
const SOUND = new Float32Array(4410).fill(0.2);

/** A fresh copy of the route, so each test starts with untouched limits. */
const load = async () => {
  vi.resetModules();

  return (await import('./route')).POST;
};

const QUESTION = { question: 'Does he know Vue?', history: [], lang: 'en', voice: true };

const ask = (body: unknown, headers: Record<string, string> = {}, signal?: AbortSignal) =>
  new Request('https://site.test/api/assistant', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': '1.2.3.4', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    signal,
  });

const eventsOf = async (response: Response) =>
  (await response.text()).trim().split('\n').map(line => JSON.parse(line) as AssistantEvent);

const textIn = (events: AssistantEvent[]) =>
  events.map(event => (event.type === 'text' ? event.text : '')).join('');

const ANSWER = 'en\nYes. He built a B2B portal with Vue and Pinia.';

describe('POST /api/assistant', () => {
  let heard: string[];
  let errors: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    heard = [];
    claude.mockReset();
    claude.mockImplementation(async () => written(ANSWER));
    cache.clear();
    afterwards.length = 0;
    voiceInstalled.mockReturnValue(true);
    warmUp.mockReset();
    say.mockReset();
    say.mockImplementation(async ({ text }: Phrase) => {
      heard.push(text);

      return SOUND;
    });
    vi.stubGlobal('fetch', claude);
    // The SDK refuses to run in a browser, which jsdom looks like.
    vi.stubGlobal('navigator', undefined);
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
    errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('streams the language, the words and the voice reading them', async () => {
    const POST = await load();
    const response = await POST(ask(QUESTION));

    expect(response.headers.get('content-type')).toContain('application/x-ndjson');
    expect(response.headers.get('cache-control')).toBe('no-store');
    const events = await eventsOf(response);

    expect(events[0]).toEqual({ type: 'lang', lang: 'en' });
    expect(textIn(events)).toBe('Yes. He built a B2B portal with Vue and Pinia.');
    // Written one way, said another: see readings.ts.
    expect(heard).toEqual(['Yes. He built a B2B portal with Vue and Peenya.']);
    expect(events.filter(event => event.type === 'audio')).toHaveLength(1);
    expect(events[events.length - 1]).toEqual({ type: 'done' });
    expect(say.mock.calls[0][0]).toMatchObject({ lang: 'en' });
  });

  it('bounds the answer and quotes the conversation inside one question', async () => {
    const POST = await load();

    await (await POST(ask({ ...QUESTION, history: [{ question: 'And React?', answer: 'Yes.' }] }))).text();
    const body = JSON.parse(claude.mock.calls[0][1].body as string);

    expect(body.model).toBe('claude-sonnet-5-6');
    expect(body.max_tokens).toBeLessThanOrEqual(3000);
    expect(body.output_config).toEqual({ effort: 'low' });
    expect(body.system[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(body.messages).toHaveLength(1);
    expect(body.messages[0].role).toBe('user');
    expect(body.messages[0].content).toContain('Visitor: And React?\nYou: Yes.');
    expect(body.messages[0].content).toContain('<question>Does he know Vue?</question>');
  });

  it('makes no voice when the sound is off', async () => {
    const POST = await load();
    const events = await eventsOf(await POST(ask({ ...QUESTION, voice: false })));

    expect(say).not.toHaveBeenCalled();
    expect(events.map(event => event.type)).not.toContain('silent');
    expect(textIn(events)).toContain('Pinia');
  });

  it('goes on in text when the voice fails, at the start or halfway', async () => {
    const POST = await load();

    claude.mockImplementation(async () => written(`${ANSWER} He also moved a site from Vue to React.`));
    say.mockRejectedValueOnce(new Error('Out of memory'));
    say.mockResolvedValueOnce(SOUND);
    say.mockRejectedValueOnce(new Error('Out of memory'));

    for (const sounds of [0, 1]) {
      const events = await eventsOf(await POST(ask(QUESTION)));

      expect(events.filter(event => event.type === 'audio')).toHaveLength(sounds);
      expect(events).toContainEqual({ type: 'silent' });
      expect(textIn(events)).toContain('He also moved a site from Vue to React.');
      expect(events[events.length - 1]).toEqual({ type: 'done' });
    }
  });

  it('goes on in text where there are no voice files or no time for the voice', async () => {
    let POST = await load();

    voiceInstalled.mockReturnValue(false);
    let events = await eventsOf(await POST(ask(QUESTION)));

    expect(events).toContainEqual({ type: 'silent' });
    expect(textIn(events)).toContain('Pinia');

    POST = await load();
    voiceInstalled.mockReturnValue(true);
    // A day's worth of work in one answer.
    say.mockImplementationOnce(async ({ took }: Phrase) => {
      took(300);

      return SOUND;
    });
    events = await eventsOf(await POST(ask(QUESTION)));
    expect(events.map(event => event.type)).toContain('audio');
    await Promise.all(afterwards);
    // Another server knows it too, and does not even load the voice.
    warmUp.mockClear();
    POST = await load();
    events = await eventsOf(await POST(ask(QUESTION)));
    expect(events).toContainEqual({ type: 'silent' });
    expect(textIn(events)).toContain('Pinia');
    expect(say).toHaveBeenCalledTimes(1);
    expect(warmUp).not.toHaveBeenCalled();
  });

  it('counts the voice\'s time however the answer ends', async () => {
    const POST = await load();
    const spent = () => [...cache.entries()].find(([key]) => key !== 'mark')?.[1];

    warmUp.mockImplementation(async (took: (seconds: number) => void) => took(1.5));
    claude.mockImplementationOnce(async () => written('en\n', 'max_tokens'));
    await eventsOf(await POST(ask(QUESTION)));
    await Promise.all(afterwards);
    expect(spent()).toBeCloseTo(1.5);

    claude.mockImplementationOnce(async () => Response.json({ type: 'error', error: { type: 'api_error' } }, { status: 500 }));
    await eventsOf(await POST(ask(QUESTION)));
    await Promise.all(afterwards);
    expect(spent()).toBeCloseTo(3);
  });

  it('reads two answers at once and gives the third in text', async () => {
    const POST = await load();
    let go = () => {};

    const gate = new Promise<void>(resolve => {
      go = resolve;
    });

    say.mockImplementation(async () => {
      await gate;

      return SOUND;
    });
    const first = [await POST(ask(QUESTION)), await POST(ask(QUESTION))].map(eventsOf);

    await vi.waitFor(() => expect(say).toHaveBeenCalledTimes(2));
    expect(await eventsOf(await POST(ask(QUESTION)))).toContainEqual({ type: 'silent' });
    go();

    for (const events of await Promise.all(first)) {
      expect(events.map(event => event.type)).toContain('audio');
    }

    await Promise.all(afterwards);
    expect((await eventsOf(await POST(ask(QUESTION)))).map(event => event.type)).toContain('audio');
  });

  it('goes on in text when the voice is too slow', async () => {
    const POST = await load();

    say.mockImplementation(() => new Promise(() => {}));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const events = eventsOf(await POST(ask(QUESTION)));

    await vi.waitFor(() => expect(say).toHaveBeenCalled());
    await vi.advanceTimersByTimeAsync(6100);
    vi.useRealTimers();
    expect((await events).map(event => event.type).slice(-2)).toEqual(['silent', 'done']);
  });

  it('tells a refusal from an empty answer', async () => {
    const POST = await load();

    claude.mockImplementationOnce(async () => written('', 'refusal'));
    expect(await eventsOf(await POST(ask(QUESTION)))).toEqual([{ type: 'error', error: 'declined' }]);
    claude.mockImplementationOnce(async () => written('en\n', 'max_tokens'));
    expect((await eventsOf(await POST(ask(QUESTION)))).pop()).toEqual({ type: 'error', error: 'failed' });
  });

  it('tells a full stop from one that may pass, without leaking details or the question', async () => {
    const POST = await load();

    for (const [type, status, error] of [
      ['authentication_error', 401, 'not_configured'],
      ['invalid_request_error', 400, 'not_configured'],
      ['rate_limit_error', 429, 'busy'],
      ['overloaded_error', 529, 'busy'],
      ['api_error', 500, 'failed'],
    ] as const) {
      claude.mockImplementationOnce(async () => Response.json({ type: 'error', error: { type, message: '…' } }, { status }));
      expect(await eventsOf(await POST(ask(QUESTION)))).toEqual([{ type: 'error', error }]);
    }

    // One call each: no silent retries while the visitor waits.
    expect(claude).toHaveBeenCalledTimes(5);
    expect(JSON.stringify(errors.mock.calls)).not.toContain('Vue');
  });

  it('stops Claude and the voice when the visitor leaves', async () => {
    const POST = await load();
    const visitor = new AbortController();
    let voice: AbortSignal | undefined;

    say.mockImplementationOnce(({ signal }: Phrase) => {
      voice = signal;

      return new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')));
      });
    });
    const response = await POST(ask(QUESTION, {}, visitor.signal));
    const reader = response.body!.getReader();

    await reader.read();
    await vi.waitFor(() => expect(voice).toBeDefined());
    visitor.abort();
    await vi.waitFor(() => expect(voice!.aborted).toBe(true));
    // Nobody is there to be told, and nothing went wrong.
    expect(errors).not.toHaveBeenCalled();
  });

  it('never calls Claude for a foreign page, a bad body or without a key', async () => {
    const POST = await load();

    expect((await POST(ask(QUESTION, { origin: 'https://other.test' }))).status).toBe(403);
    expect((await POST(ask('{'))).status).toBe(400);
    expect((await POST(ask({ ...QUESTION, question: '  ' }))).status).toBe(400);
    expect((await POST(ask({ ...QUESTION, question: 'x'.repeat(901) }))).status).toBe(400);
    expect((await POST(ask({ ...QUESTION, history: Array(7).fill({ question: 'a', answer: 'b' }) }))).status).toBe(400);
    expect((await POST(ask('x'.repeat(70_000)))).status).toBe(413);
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    expect((await POST(ask(QUESTION))).status).toBe(503);
    expect(claude).not.toHaveBeenCalled();
  });

  it('stops one visitor after twenty questions, not the next one', async () => {
    const POST = await load();

    for (let i = 0; i < 20; i += 1) {
      expect(await eventsOf(await POST(ask({ ...QUESTION, voice: false })))).toContainEqual({ type: 'done' });
    }

    expect((await POST(ask(QUESTION))).status).toBe(429);
    expect(await eventsOf(await POST(ask(QUESTION, { 'x-forwarded-for': '5.6.7.8' })))).toContainEqual({ type: 'done' });
  });
});
