import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTRO, type AssistantEvent } from '@/lib/assistant/protocol';
import { I18nProvider } from '@/lib/i18n-client';
import { useVoice } from './useVoice';
import { setSoundOn } from './voice/sound';

const voice = vi.hoisted(() => ({
  heard: 0, length: 0, stop: vi.fn(), made: vi.fn(), contexts: 0, frozen: false,
}));
const openRecorder = vi.hoisted(() => vi.fn());

vi.mock('./voice/player', () => ({
  createPlayer: () => {
    voice.made();
    let live = true;

    return {
      add: () => {
        // Sound that comes after Stop must not reach anyone.
        expect(live).toBe(true);
        voice.length += 1;
      },
      heard: () => voice.heard,
      length: () => voice.length,
      level: () => 0.5,
      stop: () => {
        live = false;
        voice.stop();
      },
    };
  },
}));
vi.mock('./voice/recorder', async original => ({
  ...await original<typeof import('./voice/recorder')>(), openRecorder,
}));

const server = vi.fn();

/** An answer the test writes line by line. */
const answer = () => {
  let out: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start: controller => {
      out = controller;
    },
  });
  const say = (...events: AssistantEvent[]) => act(async () => {
    events.forEach(event =>
      out.enqueue(new TextEncoder().encode(`${JSON.stringify(event)}\n`)));
  });

  server.mockImplementationOnce(async () => new Response(body));

  return {
    say,
    end: () => act(async () => out.close()),
    lose: () => act(async () => out.error(new Error('lost'))),
  };
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider lang="en" dict={{}}>{children}</I18nProvider>
);

const start = () => {
  const { result } = renderHook(() => useVoice(), { wrapper });

  return {
    now: () => result.current,
    last: () => result.current.turns[result.current.turns.length - 1],
    press: (action: (it: ReturnType<typeof useVoice>) => void) =>
      act(async () => action(result.current)),
  };
};

const TEXT = 'Yes. He built a B2B portal with Vue and Pinia.';
const WORDS = TEXT.split(' ').length;
const text = (words: string): AssistantEvent => ({ type: 'text', text: words });
const AUDIO: AssistantEvent = { type: 'audio', audio: 'AAA=' };

describe('useVoice', () => {
  beforeEach(() => {
    voice.heard = 0;
    voice.length = 0;
    voice.stop.mockReset();
    voice.made.mockReset();
    openRecorder.mockReset();
    server.mockReset();
    vi.stubGlobal('fetch', server);
    voice.contexts = 0;
    voice.frozen = false;
    vi.stubGlobal('AudioContext', class {
      constructor() {
        voice.contexts += 1;
      }

      get currentTime() {
        return voice.frozen ? 1 : performance.now() / 1000;
      }

      resume = async () => {};
      close = async () => {};
    });
    setSoundOn(true);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lights up the words with the voice and falls quiet at its end', async () => {
    const { now, last, press } = start();
    const { say, end } = answer();

    await press(it => it.ask('Does he know Vue?'));
    expect(now().status).toBe('thinking');
    await say({ type: 'lang', lang: 'en' }, text('Yes. He built a B2B'), text(' portal with Vue and Pinia.'));
    // The words are here, the voice is not: nothing is shown ahead of it.
    expect(now().status).toBe('thinking');
    await say(AUDIO, AUDIO);
    expect(now().status).toBe('speaking');
    expect(last()).toMatchObject({ question: 'Does he know Vue?', words: TEXT.split(' '), aloud: true });

    voice.heard = 1;
    await waitFor(() => expect(last().spoken).toBeGreaterThan(1));
    expect(last().spoken).toBeLessThan(WORDS);
    expect(now().level.current).toBe(0.5);

    await say({ type: 'done' });
    await end();
    expect(now().status).toBe('speaking');
    voice.heard = 2;
    await waitFor(() => expect(now().status).toBe('idle'));
    expect(last().spoken).toBe(WORDS);
    expect(now().level.current).toBe(0);
  });

  it('writes the answer when the sound is off, and asks for no voice', async () => {
    const { now, last, press } = start();
    const { say, end } = answer();

    await press(it => it.setSound(false));
    await press(it => it.ask('Does he know Vue?'));
    expect(JSON.parse(server.mock.calls[0][1].body)).toEqual({
      question: 'Does he know Vue?', history: [], lang: 'en', voice: false,
    });
    await say(text('Yes. He'));
    expect(now().status).toBe('writing');
    expect(last()).toMatchObject({ words: ['Yes.', 'He'], spoken: 2 });
    await say(text(' did.'), { type: 'done' });
    await end();
    expect(now().status).toBe('idle');
    expect(voice.made).not.toHaveBeenCalled();
    // Not even a silent one: on a phone it would stop the visitor's music.
    expect(voice.contexts).toBe(0);
  });

  it('goes on in writing when the voice dies halfway, after what has already come', async () => {
    const { now, last, press } = start();
    const { say, end } = answer();

    await press(it => it.ask('Does he know Vue?'));
    await say(text('Yes. He built a B2B portal'), AUDIO, { type: 'silent' });
    voice.heard = 0.5;
    expect(now().status).toBe('speaking');
    voice.heard = 1;
    await waitFor(() => expect(now().status).toBe('writing'));
    await say(text(' with Vue and Pinia.'));
    expect(last()).toMatchObject({ words: TEXT.split(' '), spoken: WORDS });
    await say({ type: 'done' });
    await end();
    expect(now().status).toBe('idle');
  });

  it('goes on in writing when the voice never comes or is turned off', async () => {
    const { now, last, press } = start();
    const first = answer();

    await press(it => it.ask('One?'));
    await first.say(text('Yes.'), { type: 'silent' });
    expect(now().status).toBe('writing');
    await first.say({ type: 'done' });
    await first.end();
    expect(now().status).toBe('idle');

    const second = answer();

    await press(it => it.ask('Two?'));
    await second.say(text('No. He'), AUDIO);
    await press(it => it.setSound(false));
    expect(voice.stop).toHaveBeenCalled();
    expect(now().status).toBe('writing');
    // More sound may still be on its way.
    await second.say(AUDIO, text(' does not.'), { type: 'done' });
    await second.end();
    expect(last()).toMatchObject({ words: ['No.', 'He', 'does', 'not.'], spoken: 4 });
    expect(now().status).toBe('idle');
  });

  it('shows the words when the voice is late, and lets it join in', async () => {
    const { now, last, press } = start();
    const { say, end } = answer();

    await press(it => it.ask('Does he know Vue?'));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await say(text(TEXT));
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(now().status).toBe('thinking');
    await act(() => vi.advanceTimersByTimeAsync(1000));
    vi.useRealTimers();
    expect(now().status).toBe('writing');
    expect(last().spoken).toBe(WORDS);

    await say(AUDIO);
    expect(now().status).toBe('speaking');
    expect(last().spoken).toBeLessThan(WORDS);
    await end();
    voice.heard = 1;
    await waitFor(() => expect(now().status).toBe('idle'));
    expect(last().spoken).toBe(WORDS);
  });

  it('keeps quiet when the sound is turned off before the answer comes', async () => {
    const { now, last, press } = start();

    for (const begin of [
      (it: ReturnType<typeof useVoice>) => it.ask('Does he know Vue?'),
      (it: ReturnType<typeof useVoice>) => it.introduce(),
    ]) {
      const { say, end } = answer();

      await press(it => it.setSound(true));
      await press(begin);
      await press(it => it.setSound(false));
      await say({ type: 'lang', lang: 'en' }, text('Yes. He did.'), AUDIO, { type: 'done' });
      await end();
      expect(now().status).toBe('idle');
      expect(last()).toMatchObject({ words: ['Yes.', 'He', 'did.'], spoken: 3 });
    }

    expect(voice.made).not.toHaveBeenCalled();
  });

  it('shows the answer when a call or pulled out headphones stop the sound', async () => {
    const { now, last, press } = start();
    const { say, end } = answer();

    await press(it => it.ask('Does he know Vue?'));
    await say(text(TEXT), AUDIO, AUDIO, { type: 'done' });
    await end();
    voice.heard = 0.5;
    await waitFor(() => expect(last().spoken).toBeGreaterThan(0));
    voice.frozen = true;
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 60));
    });
    expect(now().status).toBe('speaking');

    const real = performance.now.bind(performance);

    vi.spyOn(performance, 'now').mockImplementation(() => real() + 3000);
    await waitFor(() => expect(now().status).toBe('idle'));
    // Not heard to the end, so a screen reader reads it out.
    expect(last()).toMatchObject({ spoken: WORDS, aloud: false });
    expect(voice.stop).toHaveBeenCalled();
  });

  it('hears nothing more of an answer after Stop or a new question', async () => {
    const { now, last, press } = start();
    const old = answer();

    await press(it => it.ask('Old?'));
    await old.say(text('Old answer.'), AUDIO);
    const fresh = answer();

    await press(it => it.ask('New?'));
    expect(server.mock.calls[0][1].signal.aborted).toBe(true);
    await old.say(text(' And more.'), AUDIO, { type: 'done' });
    expect(last()).toMatchObject({ question: 'New?', words: [] });
    expect(now().turns[0]).toMatchObject({ words: ['Old', 'answer.'], spoken: 2 });
    expect(now().status).toBe('thinking');

    await fresh.say(text('New answer.'), AUDIO);
    await press(it => it.talk());
    expect(now().status).toBe('idle');
    await fresh.say(text(' And more.'), AUDIO);
    expect(last()).toMatchObject({ words: ['New', 'answer.'], spoken: 2 });
    expect(now().notice).toBeNull();
  });

  it('forgets a question cancelled before its answer', async () => {
    const { now, press } = start();

    answer();
    await press(it => it.ask('Does he know Vue?'));
    await press(it => it.stop());
    expect(now().turns).toEqual([]);
  });

  it('says what went wrong and keeps what has come', async () => {
    const { now, last, press } = start();

    server.mockImplementationOnce(async () => Response.json({ error: 'rate_limited' }, { status: 429 }));
    await press(it => it.ask('One?'));
    expect(now()).toMatchObject({ status: 'idle', notice: 'rate_limited' });
    expect(last()).toMatchObject({ question: 'One?', words: [] });

    const { say, lose } = answer();

    await press(it => it.ask('Two?'));
    expect(now().notice).toBeNull();
    expect(now().turns).toHaveLength(1);
    await say(text('Yes. He'), AUDIO);
    await lose();
    await waitFor(() => expect(now()).toMatchObject({ status: 'idle', notice: 'failed' }));
    expect(last()).toMatchObject({ words: ['Yes.', 'He'], spoken: 2 });
  });

  it('sends the last six answers along', async () => {
    const { press } = start();

    await press(it => it.setSound(false));

    for (let i = 0; i < 8; i += 1) {
      const { say, end } = answer();

      await press(it => it.ask(`Question ${i}?`));
      await say(text(`Answer ${i}.`), { type: 'done' });
      await end();
    }

    const { history } = JSON.parse(server.mock.calls[7][1].body);

    expect(history).toHaveLength(6);
    expect(history[0]).toEqual({ question: 'Question 1?', answer: 'Answer 1.' });
  });

  it('introduces him in fixed words, with or without the voice', async () => {
    const { now, last, press } = start();

    server.mockImplementationOnce(async () => Response.json({ error: 'failed' }, { status: 503 }));
    await press(it => it.introduce());
    expect(server.mock.calls[0][0]).toBe('/api/assistant/intro/en');
    expect(now()).toMatchObject({ status: 'idle', notice: null });
    expect(last().words.join(' ')).toBe(INTRO.en);

    await press(it => it.setSound(false));
    await press(it => it.introduce('Tell me about him'));
    expect(server).toHaveBeenCalledTimes(1);
    expect(last()).toMatchObject({ question: 'Tell me about him', words: INTRO.en.split(' ') });
  });

  it('turns a recording into a question', async () => {
    const { now, last, press } = start();
    let finish: (recording: Blob | null) => void;

    const mic = {
      done: new Promise<Blob | null>(resolve => {
        finish = resolve;
      }),
      finish: () => finish(new Blob(['sound'])),
      cancel: vi.fn(),
      level: () => 0.7,
    };

    openRecorder.mockResolvedValueOnce(mic);
    await press(it => it.talk());
    expect(now().status).toBe('listening');
    await waitFor(() => expect(now().level.current).toBe(0.7));

    server.mockImplementationOnce(async () => Response.json({ text: 'Does he know Vue?' }));
    const { say } = answer();

    await press(it => it.talk());
    await say(text('Yes.'), AUDIO);
    expect(server.mock.calls.map(call => call[0])).toEqual(['/api/assistant/hear', '/api/assistant']);
    expect(last()).toMatchObject({ question: 'Does he know Vue?', words: ['Yes.'] });
    expect(now().status).toBe('speaking');
  });

  it('says why it could not hear, and lets the visitor type', async () => {
    const { now, press } = start();
    const recording = (blob: Blob | null) => ({
      done: Promise.resolve(blob), finish: vi.fn(), cancel: vi.fn(), level: () => 0,
    });

    openRecorder.mockRejectedValueOnce(new DOMException('', 'NotAllowedError'));
    await press(it => it.talk());
    expect(now()).toMatchObject({ status: 'idle', notice: 'mic_denied' });

    openRecorder.mockResolvedValueOnce(recording(null));
    await press(it => it.talk());
    expect(now()).toMatchObject({ status: 'idle', notice: 'unheard' });

    openRecorder.mockResolvedValue(recording(new Blob(['sound'])));
    server.mockImplementationOnce(async () => Response.json({ text: '' }));
    await press(it => it.talk());
    expect(now()).toMatchObject({ status: 'idle', notice: 'unheard' });

    server.mockImplementationOnce(async () => Response.json({ error: 'not_configured' }, { status: 503 }));
    await press(it => it.talk());
    expect(now()).toMatchObject({ status: 'idle', notice: 'deaf' });
  });

  it('closes a microphone that opens after the visitor has changed their mind', async () => {
    const { now, press } = start();
    let open: (mic: object) => void;

    const cancel = vi.fn();

    openRecorder.mockReturnValueOnce(new Promise(resolve => {
      open = resolve;
    }));
    await press(it => it.talk());
    expect(now().status).toBe('thinking');
    await press(it => it.talk());
    expect(now().status).toBe('idle');
    await act(async () => open({
      done: new Promise(() => {}), cancel, finish: vi.fn(), level: () => 0,
    }));
    expect(cancel).toHaveBeenCalled();
    expect(now().status).toBe('idle');
  });
});
