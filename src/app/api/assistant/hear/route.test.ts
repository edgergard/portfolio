import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const transcribe = vi.hoisted(() => vi.fn());

class NoTranscript extends Error {
  static isInstance = (error: unknown) => error instanceof NoTranscript;
}

vi.mock('ai', () => ({ transcribe, NoTranscriptGeneratedError: NoTranscript }));

const load = async () => {
  vi.resetModules();

  return (await import('./route')).POST;
};

const send = (bytes: number, headers: Record<string, string> = {}) =>
  new Request('https://site.test/api/assistant/hear', {
    method: 'POST',
    headers: { 'content-type': 'audio/webm', 'x-forwarded-for': '1.2.3.4', ...headers },
    body: new Uint8Array(bytes),
  });

describe('POST /api/assistant/hear', () => {
  beforeEach(() => {
    transcribe.mockReset();
    transcribe.mockResolvedValue({ text: ' Чи знає він Vue? ' });
    vi.stubEnv('AI_GATEWAY_API_KEY', 'test-key');
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('gives back the words, helped with the names it may hear', async () => {
    const POST = await load();

    expect(await (await POST(send(5000))).json()).toEqual({ text: 'Чи знає він Vue?' });
    const { audio, providerOptions } = transcribe.mock.calls[0][0];

    expect(audio).toHaveLength(5000);
    expect(providerOptions.openai.languages).toEqual(['en', 'uk']);
    expect(providerOptions.openai.keywords).toEqual(expect.arrayContaining(['Pecode', 'React Native', 'Pinia']));
  });

  it('answers with nothing when nothing was said', async () => {
    const POST = await load();

    expect(await (await POST(send(300))).json()).toEqual({ text: '' });
    expect(transcribe).not.toHaveBeenCalled();
    transcribe.mockRejectedValueOnce(new NoTranscript());
    expect(await (await POST(send(5000))).json()).toEqual({ text: '' });
  });

  it('keeps a long story to the length of a question', async () => {
    const POST = await load();

    transcribe.mockResolvedValueOnce({ text: 'word '.repeat(300) });
    expect((await (await POST(send(5000))).json()).text).toHaveLength(900);
  });

  it('lets a recording longer than the page makes use up the share of its sender', async () => {
    const POST = await load();
    const from = (address: string) => send(5000, { 'x-forwarded-for': address });

    // Half an hour at a low bitrate weighs less than a megabyte.
    transcribe.mockResolvedValueOnce({ text: 'word', durationInSeconds: 1800 });
    expect((await POST(from('1.1.1.1'))).status).toBe(200);
    expect((await POST(from('1.1.1.1'))).status).toBe(429);
    transcribe.mockResolvedValueOnce({ text: 'word', durationInSeconds: 44 });
    expect((await POST(from('2.2.2.2'))).status).toBe(200);
    expect((await POST(from('2.2.2.2'))).status).toBe(200);

    // And the share of a day, for everybody.
    transcribe.mockResolvedValueOnce({ text: 'word', durationInSeconds: 14_400 });
    expect((await POST(from('3.3.3.3'))).status).toBe(200);
    expect((await POST(from('4.4.4.4'))).status).toBe(503);
  });

  it('tells apart no credits, too much load and a failure', async () => {
    const POST = await load();

    for (const [statusCode, error] of [[402, 'not_configured'], [429, 'busy'], [500, 'failed']] as const) {
      transcribe.mockRejectedValueOnce(Object.assign(new Error('…'), { statusCode }));
      expect(await (await POST(send(5000))).json()).toEqual({ error });
    }
  });

  it('turns down a foreign page, an empty or huge recording and a site without the Gateway', async () => {
    const POST = await load();

    expect((await POST(send(5000, { origin: 'https://other.test' }))).status).toBe(403);
    expect((await POST(send(0))).status).toBe(400);
    expect((await POST(send(1_000_001))).status).toBe(413);
    vi.stubEnv('AI_GATEWAY_API_KEY', '');
    vi.stubEnv('VERCEL', '');
    expect((await POST(send(5000))).status).toBe(503);
    expect(transcribe).not.toHaveBeenCalled();
  });
});
