import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const groq = vi.fn();

/** What Whisper answers, for a recording of so many seconds. */
const heard = (text: string, duration = 3, [silence, words] = [0, -0.1]) => Response.json({
  text, duration, segments: [{ text, no_speech_prob: silence, avg_logprob: words }],
});

const load = async () => {
  vi.resetModules();

  return (await import('./route')).POST;
};

const send = (bytes: number, headers: Record<string, string> = {}, start: number[] = []) =>
  new Request('https://site.test/api/assistant/hear', {
    method: 'POST',
    headers: { 'content-type': 'audio/webm', 'x-forwarded-for': '1.2.3.4', ...headers },
    body: Uint8Array.from({ length: bytes }, (_, i) => start[i] ?? 0),
  });

describe('POST /api/assistant/hear', () => {
  beforeEach(() => {
    groq.mockReset();
    groq.mockImplementation(async () => heard(' Чи знає він Vue? '));
    vi.stubGlobal('fetch', groq);
    vi.stubEnv('GROQ_API_KEY', 'test-key');
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('gives back the words, helped with the names it may hear', async () => {
    const POST = await load();

    expect(await (await POST(send(5000))).json()).toEqual({ text: 'Чи знає він Vue?' });
    const [url, options] = groq.mock.calls[0] as [string, { headers: object; body: FormData }];
    const { headers, body } = options;

    expect(url).toBe('https://api.groq.com/openai/v1/audio/transcriptions');
    expect(headers).toEqual({ Authorization: 'Bearer test-key' });
    expect((body.get('file') as File).size).toBe(5000);
    expect(body.get('model')).toBe('whisper-large-v3');
    // The language is left to Whisper: a visitor may ask in either.
    expect(body.has('language')).toBe(false);

    for (const name of ['Pecode', 'React Native', 'Pinia']) {
      expect(body.get('prompt')).toContain(name);
    }

    // Whisper takes 224 tokens of it, Cyrillic ones are short.
    expect((body.get('prompt') as string).length).toBeLessThan(400);
  });

  it('names the file by what is in it, not by what the page says', async () => {
    const POST = await load();
    const starts = {
      'question.webm': [0x1a, 0x45, 0xdf, 0xa3],
      'question.ogg': [...'OggS'].map(letter => letter.charCodeAt(0)),
      'question.mp4': [0, 0, 0, 28, ...[...'ftypiso5'].map(letter => letter.charCodeAt(0))],
    };

    for (const [name, start] of Object.entries(starts)) {
      groq.mockClear();
      await POST(send(5000, {}, start));
      expect((groq.mock.calls[0][1].body.get('file') as File).name).toBe(name);
    }
  });

  it('answers with nothing when nothing was said', async () => {
    const POST = await load();

    expect(await (await POST(send(300))).json()).toEqual({ text: '' });
    expect(groq).not.toHaveBeenCalled();
    // What Whisper makes up in silence.
    groq.mockResolvedValueOnce(heard('Дякую за перегляд!', 3, [0.9, -1.4]));
    expect(await (await POST(send(5000))).json()).toEqual({ text: '' });
    // Quiet, but certain.
    groq.mockResolvedValueOnce(heard('Vue?', 3, [0.7, -0.3]));
    expect(await (await POST(send(5000))).json()).toEqual({ text: 'Vue?' });
  });

  it('keeps a long story to the length of a question', async () => {
    const POST = await load();

    groq.mockResolvedValueOnce(heard('word '.repeat(300)));
    expect((await (await POST(send(5000))).json()).text).toHaveLength(900);
  });

  it('lets a recording longer than the page makes use up the share of its sender', async () => {
    const POST = await load();
    const from = (address: string) => send(5000, { 'x-forwarded-for': address });

    // Half an hour at a low bitrate weighs less than a megabyte.
    groq.mockResolvedValueOnce(heard('word', 1800));
    expect((await POST(from('1.1.1.1'))).status).toBe(200);
    expect((await POST(from('1.1.1.1'))).status).toBe(429);
    groq.mockResolvedValueOnce(heard('word', 44));
    expect((await POST(from('2.2.2.2'))).status).toBe(200);
    expect((await POST(from('2.2.2.2'))).status).toBe(200);

    // And the share of a day, for everybody.
    groq.mockResolvedValueOnce(heard('word', 14_400));
    expect((await POST(from('3.3.3.3'))).status).toBe(200);
    expect((await POST(from('4.4.4.4'))).status).toBe(503);
  });

  it('tells apart a wrong key, a used up free limit and a failure', async () => {
    const POST = await load();

    for (const [status, error] of [[401, 'not_configured'], [429, 'busy'], [500, 'failed']] as const) {
      groq.mockResolvedValueOnce(Response.json({ error: { message: '…' } }, { status }));
      expect(await (await POST(send(5000))).json()).toEqual({ error });
    }

    groq.mockRejectedValueOnce(new Error('The connection was lost'));
    expect(await (await POST(send(5000))).json()).toEqual({ error: 'failed' });
    groq.mockResolvedValueOnce(Response.json({ words: 'in another shape' }));
    expect(await (await POST(send(5000))).json()).toEqual({ error: 'failed' });
  });

  it('turns down a foreign page, an empty or huge recording and a site without a key', async () => {
    const POST = await load();

    expect((await POST(send(5000, { origin: 'https://other.test' }))).status).toBe(403);
    expect((await POST(send(0))).status).toBe(400);
    expect((await POST(send(1_000_001))).status).toBe(413);
    vi.stubEnv('GROQ_API_KEY', '');
    expect((await POST(send(5000))).status).toBe(503);
    expect(groq).not.toHaveBeenCalled();
  });
});
