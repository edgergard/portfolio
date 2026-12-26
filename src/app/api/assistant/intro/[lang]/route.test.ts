import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTRO, type AssistantEvent } from '@/lib/assistant/protocol';
import { dynamic, dynamicParams, generateStaticParams, GET } from './route';

const record = vi.hoisted(() => vi.fn());

const voiceInstalled = vi.hoisted(() => vi.fn());

vi.mock('@/lib/assistant/speech', async original => ({ ...await original<object>(), record }));
vi.mock('@/lib/assistant/voice/engine', () => ({ voiceInstalled }));

const get = async (lang: string) => {
  const response = await GET(
    new Request(`https://site.test/api/assistant/intro/${lang}`), { params: Promise.resolve({ lang }) },
  );

  return { status: response.status, body: await response.text() };
};

const eventsOf = (body: string) =>
  body.trim().split('\n').map(line => JSON.parse(line) as AssistantEvent);

describe('GET /api/assistant/intro/[lang]', () => {
  beforeEach(() => {
    record.mockReset();
    voiceInstalled.mockReturnValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('is made once, while the site is built', () => {
    expect(dynamic).toBe('force-static');
    expect(dynamicParams).toBe(false);
    expect(generateStaticParams()).toEqual([{ lang: 'en' }, { lang: 'uk' }]);
  });

  it('holds the words and the voice reading them', async () => {
    record.mockResolvedValue([new Uint8Array([1, 2, 3, 4]), new Uint8Array([5, 6])]);
    const events = eventsOf((await get('uk')).body);

    expect(record).toHaveBeenCalledWith(INTRO.uk, 'uk');
    expect(events).toEqual([
      { type: 'lang', lang: 'uk' },
      { type: 'text', text: INTRO.uk },
      { type: 'audio', audio: 'AQIDBA==' },
      { type: 'audio', audio: 'BQY=' },
      { type: 'done' },
    ]);
  });

  it('keeps the words when the build has no voice', async () => {
    const inText = ['lang', 'text', 'silent', 'done'];

    voiceInstalled.mockReturnValue(false);
    expect(eventsOf((await get('en')).body).map(event => event.type)).toEqual(inText);
    expect(record).not.toHaveBeenCalled();

    voiceInstalled.mockReturnValue(true);
    record.mockRejectedValue(new Error('Out of memory'));
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');
    expect(eventsOf((await get('en')).body).map(event => event.type)).toEqual(inText);
  });

  it('is not kept without its voice when the site has to make it again', async () => {
    record.mockRejectedValue(new Error('Out of memory'));
    await expect(get('en')).rejects.toThrow('Out of memory');
  });

  it('knows no other languages', async () => {
    expect((await get('de')).status).toBe(404);
  });
});
