import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BuildEvent } from '@/lib/model3d/spec';

const claude = vi.fn();

/** The Claude API's event stream for an answer, cut into small pieces like the real one. */
const answer = (text: string, stop = 'end_turn') => {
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
    ['message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 321 } }],
    ['message_stop', {}],
  ];
  const body = events.map(([type, data]) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`).join('');

  return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
};

const BOAT = [
  '{"title":"Paper boat"}',
  '{"shape":"box","name":"Hull","color":"#ffffff","size":[2,1,1]}',
  'Now the mast:',
  '{"shape":"cylinder","name":"Mast","color":"#8a5a34","radius":0.05,"height":2}',
].join('\n');

/** A fresh copy of the route, so each test starts with untouched limits. */
const load = async () => {
  vi.resetModules();

  return (await import('./route')).POST;
};

const ask = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://site.test/api/model', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': '1.2.3.4', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const eventsOf = async (response: Response) =>
  (await response.text()).trim().split('\n').map(line => JSON.parse(line) as BuildEvent);

describe('POST /api/model', () => {
  beforeEach(() => {
    claude.mockReset();
    claude.mockImplementation(async () => answer(BOAT));
    vi.stubGlobal('fetch', claude);
    // The SDK refuses to run in a browser, which jsdom looks like.
    vi.stubGlobal('navigator', undefined);
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('streams the title and every usable part, then the time and tokens it took', async () => {
    const POST = await load();
    const response = await POST(ask({ prompt: 'a paper boat' }));

    expect(response.headers.get('content-type')).toContain('application/x-ndjson');
    const events = await eventsOf(response);

    expect(events.map(event => event.type)).toEqual(['title', 'part', 'part', 'done']);
    expect(events[1]).toMatchObject({ part: { name: 'Hull', at: [0, 0, 0] } });
    expect(events[3]).toMatchObject({ tokens: 321 });
  });

  it('bounds the answer and sends the prompt as a request, not as instructions', async () => {
    const POST = await load();

    await (await POST(ask({ prompt: 'a paper boat' }))).text();
    const body = JSON.parse(claude.mock.calls[0][1].body as string);

    expect(body.max_tokens).toBeLessThanOrEqual(8000);
    expect(body.messages).toEqual([{ role: 'user', content: '<request>a paper boat</request>' }]);
    expect(body.system[0].text).toContain('JSON Lines');
  });

  it('says so when Claude declines, by itself or through a safety stop', async () => {
    const POST = await load();

    claude.mockImplementationOnce(async () => answer('{"decline":true}'));
    expect(await eventsOf(await POST(ask({ prompt: 'something bad' })))).toEqual([{ type: 'error', error: 'declined' }]);
    claude.mockImplementationOnce(async () => answer('', 'refusal'));
    expect(await eventsOf(await POST(ask({ prompt: 'something bad' })))).toEqual([{ type: 'error', error: 'declined' }]);
  });

  it('reports an answer without a single part and an API error without leaking details', async () => {
    const POST = await load();

    claude.mockImplementationOnce(async () => answer('Sorry, here is a poem.'));
    expect(await eventsOf(await POST(ask({ prompt: 'a poem' })))).toEqual([{ type: 'error', error: 'failed' }]);
    claude.mockImplementation(async () =>
      Response.json({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }, { status: 401 }));
    expect(await eventsOf(await POST(ask({ prompt: 'a boat' })))).toEqual([{ type: 'error', error: 'not_configured' }]);
  });

  it('drops what would be too much to draw on a phone', async () => {
    const POST = await load();
    const seats = '{"shape":"box","name":"Seats","color":"#ffffff","size":[1,1,1],"grid":{"count":[10,1,8],"gap":[1,1,1]}}';

    claude.mockImplementationOnce(async () => answer(Array(5).fill(seats).join('\n')));
    expect((await eventsOf(await POST(ask({ prompt: 'a stadium' })))).filter(event => event.type === 'part')).toHaveLength(3);
  });

  it('tells a full stop from one that may pass', async () => {
    const POST = await load();
    const refuse = (type: string, status: number) =>
      claude.mockImplementationOnce(async () => Response.json({ type: 'error', error: { type, message: '…' } }, { status }));

    for (const [type, status, error] of [
      ['invalid_request_error', 400, 'not_configured'],
      ['rate_limit_error', 429, 'busy'],
      ['overloaded_error', 529, 'busy'],
      ['api_error', 500, 'failed'],
    ] as const) {
      refuse(type, status);
      expect(await eventsOf(await POST(ask({ prompt: 'a boat' })))).toEqual([{ type: 'error', error }]);
    }

    // One call each: no silent retries while the visitor waits.
    expect(claude).toHaveBeenCalledTimes(4);
  });

  it('shows a new model cut short, but not a changed one, which would lose parts', async () => {
    const POST = await load();
    const base = { title: 'Case', parts: [{ shape: 'box', name: 'Case', color: '#ffffff', size: [1, 1, 1] }] };

    claude.mockImplementation(async () => answer(BOAT, 'max_tokens'));
    const last = async (body: object) => (await eventsOf(await POST(ask(body)))).pop();

    expect(await last({ prompt: 'a boat' })).toMatchObject({ type: 'done' });
    expect(await last({ prompt: 'add a flag', base })).toEqual({ type: 'error', error: 'failed' });
  });

  it('never calls Claude for a foreign page, a bad body or without a key', async () => {
    const POST = await load();

    expect((await POST(ask({ prompt: 'a boat' }, { origin: 'https://other.test' }))).status).toBe(403);
    expect((await POST(ask('{'))).status).toBe(400);
    expect((await POST(ask({ prompt: '' }))).status).toBe(400);
    expect((await POST(ask('x'.repeat(70_000)))).status).toBe(413);
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    expect((await POST(ask({ prompt: 'a boat' }))).status).toBe(503);
    expect(claude).not.toHaveBeenCalled();
  });

  it('stops one visitor after six models, not the next one', async () => {
    const POST = await load();

    for (let i = 0; i < 6; i += 1) {
      expect(await eventsOf(await POST(ask({ prompt: 'a boat' })))).toHaveLength(4);
    }

    expect((await POST(ask({ prompt: 'a boat' }))).status).toBe(429);
    expect(await eventsOf(await POST(ask({ prompt: 'a boat' }, { 'x-forwarded-for': '5.6.7.8' }))))
      .toHaveLength(4);
  });
});
