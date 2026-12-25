import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTRO } from '@/lib/assistant/protocol';

const streamSpeech = vi.hoisted(() => vi.fn());

vi.mock('ai', () => ({ experimental_streamSpeech: streamSpeech }));

const load = async () => {
  vi.resetModules();

  return (await import('./route')).GET;
};

const get = (lang: string) => [
  new Request(`https://site.test/api/assistant/intro/${lang}`), { params: Promise.resolve({ lang }) },
] as const;

describe('GET /api/assistant/intro/[lang]', () => {
  beforeEach(() => {
    streamSpeech.mockReset();
    vi.stubEnv('AI_GATEWAY_API_KEY', 'test-key');
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('reads the fixed words aloud and lets the CDN keep the sound', async () => {
    streamSpeech.mockImplementation(() => ({
      audioStream: (async function* sounds() {
        yield new Uint8Array([1, 2, 3, 4]);
        yield new Uint8Array([5, 6]);
      })(),
    }));
    const GET = await load();
    const response = await GET(...get('uk'));
    const events = (await response.text()).trim().split('\n').map(line => JSON.parse(line));

    expect(response.headers.get('cache-control')).toContain('s-maxage=31536000');
    expect(events.map(event => event.type)).toEqual(['lang', 'text', 'audio', 'audio', 'done']);
    expect(events[1].text).toBe(INTRO.uk);
    expect(streamSpeech.mock.calls[0][0]).toMatchObject({ text: INTRO.uk, language: 'uk' });
  });

  it('pays for the voice once, however it is asked', async () => {
    streamSpeech.mockImplementation(() => ({
      audioStream: (async function* sounds() {
        yield new Uint8Array([1, 2, 3, 4]);
      })(),
    }));
    const GET = await load();
    const first = await (await GET(...get('en'))).text();

    for (let i = 0; i < 20; i += 1) {
      const response = await GET(
        new Request(`https://site.test/api/assistant/intro/en?x=${i}`), { params: Promise.resolve({ lang: 'en' }) },
      );

      expect(await response.text()).toBe(first);
    }

    expect(streamSpeech).toHaveBeenCalledTimes(1);
    await (await GET(...get('uk'))).text();
    expect(streamSpeech).toHaveBeenCalledTimes(2);
  });

  it('keeps nothing when the voice does not start', async () => {
    streamSpeech.mockImplementation(() => {
      throw new Error('Insufficient credits');
    });
    const GET = await load();
    const response = await GET(...get('en'));

    expect(response.status).toBe(503);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('breaks off, rather than ends, when the voice is lost halfway', async () => {
    streamSpeech.mockImplementation(() => ({
      audioStream: (async function* sounds() {
        yield new Uint8Array([1, 2]);
        await new Promise(resolve => setTimeout(resolve, 5));
        throw new Error('The connection was lost');
      })(),
    }));
    const GET = await load();

    await expect((await GET(...get('en'))).text()).rejects.toThrow();
    // Half of it is not kept for the next visitor.
    await expect((await GET(...get('en'))).text()).rejects.toThrow();
    expect(streamSpeech).toHaveBeenCalledTimes(2);
  });

  it('knows no other languages and does not speak without end', async () => {
    const GET = await load();

    expect((await GET(...get('de'))).status).toBe(404);
    streamSpeech.mockImplementation(() => {
      throw new Error('…');
    });
    const statuses: number[] = [];

    for (let i = 0; i < 7; i += 1) {
      statuses.push((await GET(...get('en'))).status);
    }

    expect(statuses).toEqual([503, 503, 503, 503, 503, 503, 429]);
  });
});
