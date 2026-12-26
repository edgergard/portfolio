import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ASSISTANT_ENDPOINT, errorIn, HEAR_ENDPOINT, INTRO, introEndpoint, LIMITS, readLines, SAMPLE_RATE,
  SUGGESTIONS, type AssistantError, type AssistantEvent,
} from '@/lib/assistant/protocol';
import { useLang } from '@/lib/i18n-client';
import type { Notice, Status, Turn } from './context';
import { createPlayer, type Player } from './voice/player';
import { micError, openRecorder, type Recorder } from './voice/recorder';
import { setSoundOn, soundOn, useSoundOn } from './voice/sound';
import { spokenAt } from './voice/timing';

/** The server turned the request down, or stopped halfway. */
class Refused extends Error {
  constructor(readonly reason: AssistantError) {
    super(reason);
  }
}

/**
 * Safari decides by this whether the ring switch mutes the page and whether other sound goes on,
 * so it is asked for only while the voice or the microphone needs it.
 */
const setAudioMode = (type: 'auto' | 'playback' | 'play-and-record') => {
  const { audioSession } = navigator as { audioSession?: { type: string } };

  if (audioSession) {
    audioSession.type = type;
  }
};

const linesOf = async (response: Response) => {
  if (!response.ok || !response.body) {
    throw new Refused(await errorIn(response));
  }

  return readLines(response.body);
};

const post = (url: string, body: BodyInit, signal: AbortSignal, type?: string) =>
  fetch(url, { method: 'POST', body, signal, headers: type ? { 'Content-Type': type } : undefined });

/** Words that the voice has not begun to say after this long, ms, are shown without it. */
const OVERDUE = 3500;

/** The clock of the sound may stand still for this long, ms: wireless headphones wake up slowly. */
const STALLED = 2500;

let lastId = 0;

/** The conversation: listens, asks the server, and plays the answer while it is being written. */
export const useVoice = () => {
  const lang = useLang();
  const sound = useSoundOn();
  const [status, setStatus] = useState<Status>('idle');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const level = useRef(0);
  const context = useRef<AudioContext | null>(null);
  /** What is going on now: aborted by the next thing, by Stop, or on leaving. */
  const job = useRef<AbortController | null>(null);
  const recorder = useRef<Recorder | null>(null);
  /** Turns the voice of the current answer off and leaves its text. */
  const hush = useRef(() => {});
  const conversation = useRef<Turn[]>([]);

  useEffect(() => {
    conversation.current = turns;
  }, [turns]);

  const change = useCallback((id: number, next: Partial<Turn>) => {
    setTurns(all => all.map(turn => (turn.id === id ? { ...turn, ...next } : turn)));
  }, []);

  /** Ends whatever was going on. What was cut off was never said: its text stays, all of it. */
  const begin = useCallback(() => {
    job.current?.abort();
    job.current = new AbortController();
    recorder.current = null;
    hush.current = () => {};

    level.current = 0;
    setNotice(null);
    setTurns(all => all
      .filter(turn => turn.words.length)
      .map(turn => (turn.spoken < turn.words.length
        ? { ...turn, spoken: turn.words.length }
        : turn)));

    return job.current.signal;
  }, []);

  /**
   * Browsers let a page sound only after a press, so this runs inside one. Only for a voice: on a
   * phone it stops the music.
   */
  const wake = useCallback(() => {
    if (!soundOn()) {
      return;
    }

    try {
      context.current ??= new AudioContext({ sampleRate: SAMPLE_RATE });
      context.current.resume().catch(() => {});
    } catch {
      // No Web Audio: answers come as text.
    }
  }, []);

  const fail = useCallback((reason: Notice) => {
    level.current = 0;
    setNotice(reason);
    setStatus('idle');
  }, []);

  /** Shows an answer as it arrives, in step with the voice when there is one. */
  const receive = useCallback(async (
    events: AsyncIterable<AssistantEvent>, id: number, aloud: boolean, signal: AbortSignal,
  ) => {
    let text = '';
    let words: string[] = [];
    let player: Player | undefined;
    /** More of the answer may come. */
    let open = true;
    /** The voice will not be complete: its length says nothing about the pace. */
    let broken = false;
    let voiceOver = false;
    let spoken = 0;
    let frame = 0;
    let clock = 0;
    let ticked = 0;
    /** The voice is late: the words are shown, and it may still join in. */
    let overdue = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const silence = () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      player?.stop();
      player = undefined;
      level.current = 0;
      setAudioMode('auto');
    };

    /** The rest is for reading. */
    const read = () => {
      const cut = player && (open || broken || player.heard() < player.length() - 0.02);

      silence();
      hush.current = () => {};

      voiceOver = true;
      // Cut off, the answer was not heard: a screen reader gets it as text.
      change(id, { words, spoken: words.length, ...(cut && { aloud: false }) });
      setStatus(open ? words.length ? 'writing' : 'thinking' : 'idle');
    };

    const follow = () => {
      if (!player || signal.aborted) {
        return;
      }

      const now = performance.now();

      if (context.current && context.current.currentTime !== clock) {
        clock = context.current.currentTime;
        ticked = now;
      }

      // A call, or headphones pulled out: the phone has stopped the sound and may not bring it
      // back. Going on by ourselves could speak out loud in a quiet room.
      if (now - ticked > STALLED) {
        read();

        return;
      }

      const at = player.heard();
      const length = player.length();
      const complete = !open && !broken;

      if ((broken || !open) && at >= length - 0.02) {
        read();

        return;
      }

      const count = Math.max(spoken, spokenAt({ words, at, total: complete ? length : undefined }));

      level.current = player.level();

      if (count !== spoken) {
        spoken = count;
        change(id, { spoken });
      }

      frame = requestAnimationFrame(follow);
    };

    /** What is written so far: all of it, or only as much as the voice has said. */
    const show = () => {
      const all = voiceOver || overdue;

      change(id, all ? { words, spoken: words.length } : { words });

      if (all) {
        setStatus('writing');
      }
    };

    signal.addEventListener('abort', silence);

    if (aloud) {
      hush.current = read;
    } else {
      voiceOver = true;
    }

    try {
      for await (const event of events) {
        if (signal.aborted) {
          return;
        }

        if (event.type === 'error') {
          throw new Refused(event.error);
        }

        if (event.type === 'lang') {
          change(id, { lang: event.lang });
        } else if (event.type === 'text') {
          text += event.text;
          words = text.trim().split(/\s+/);
          show();
          timer ??= setTimeout(() => {
            overdue = !player;
            show();
          }, OVERDUE);
        } else if (event.type === 'audio' && !voiceOver && context.current) {
          if (!player) {
            player = createPlayer(context.current);
            clock = context.current.currentTime;
            ticked = performance.now();
            overdue = false;
            clearTimeout(timer);
            change(id, { aloud: true, spoken: 0 });
            setStatus('speaking');
            frame = requestAnimationFrame(follow);
          }

          player.add(event.audio);
        } else if (event.type === 'silent') {
          broken = true;

          if (!player) {
            read();
          }
        }
      }

      open = false;

      if (!player && !signal.aborted) {
        read();
      }
    } catch (error) {
      open = false;

      if (!signal.aborted) {
        read();
      }

      throw error;
    }
  }, [change]);

  const answer = useCallback(async (
    turn: Pick<Turn, 'question' | 'words'>,
    request: (signal: AbortSignal, aloud: boolean) => Promise<Response>,
    otherwise?: string,
  ) => {
    const signal = begin();
    const aloud = soundOn() && context.current !== null;

    lastId += 1;
    const id = lastId;

    if (aloud) {
      setAudioMode('playback');
      context.current?.resume().catch(() => {});
    }

    setTurns(all => [...all, { ...turn, id, lang, spoken: 0 }]);
    setStatus('thinking');

    try {
      const lines = await linesOf(await request(signal, aloud));

      // The voice may have been turned off while the answer was on its way.
      await receive(lines, id, aloud && soundOn(), signal);
    } catch (error) {
      if (signal.aborted) {
        return;
      }

      if (otherwise) {
        const words = otherwise.split(' ');

        change(id, { words, spoken: words.length });
        setStatus('idle');
      } else {
        fail(error instanceof Refused ? error.reason : 'failed');
      }
    }
  }, [begin, change, fail, lang, receive]);

  const ask = useCallback((question: string) => {
    wake();
    const history = conversation.current
      .filter(turn => turn.words.length)
      .slice(-LIMITS.history)
      .map(turn => ({
        question: turn.question || SUGGESTIONS[lang][0],
        answer: turn.words.join(' ').slice(0, LIMITS.answer),
      }));

    answer({ question, words: [] }, (signal, voice) => post(
      ASSISTANT_ENDPOINT, JSON.stringify({ question, history, lang, voice }), signal, 'application/json',
    ));
  }, [answer, lang, wake]);

  const introduce = useCallback((question = '') => {
    const text = INTRO[lang];

    if (soundOn()) {
      wake();
      answer({ question, words: [] }, signal => fetch(introEndpoint(lang), { signal }), text);

      return;
    }

    begin();
    lastId += 1;
    const id = lastId;
    const words = text.split(' ');

    setTurns(all => [...all, { id, question, words, spoken: words.length, lang }]);
    setStatus('idle');
  }, [answer, begin, lang, wake]);

  const stop = useCallback(() => {
    recorder.current?.cancel();
    begin();
    setStatus('idle');
  }, [begin]);

  const listen = useCallback(async () => {
    const signal = begin();

    wake();
    setStatus('thinking');
    setAudioMode('play-and-record');
    let mic: Recorder;

    try {
      mic = await openRecorder();
    } catch (error) {
      if (!signal.aborted) {
        setAudioMode('auto');
        fail(micError(error));
      }

      return;
    }

    if (signal.aborted) {
      mic.cancel();

      return;
    }

    signal.addEventListener('abort', () => {
      mic.cancel();
      setAudioMode('auto');
    });
    recorder.current = mic;
    setStatus('listening');
    let frame = 0;
    const follow = () => {
      level.current = mic.level();
      frame = requestAnimationFrame(follow);
    };

    frame = requestAnimationFrame(follow);
    const recording = await mic.done;

    cancelAnimationFrame(frame);
    level.current = 0;

    if (signal.aborted) {
      return;
    }

    setAudioMode('auto');

    if (!recording) {
      fail('unheard');

      return;
    }

    setStatus('thinking');

    try {
      const response = await post(HEAR_ENDPOINT, recording, signal);

      if (!response.ok) {
        throw new Refused(await errorIn(response));
      }

      const { text } = await response.json() as { text: string };

      if (signal.aborted) {
        return;
      }

      if (text) {
        ask(text);
      } else {
        fail('unheard');
      }
    } catch (error) {
      if (!signal.aborted) {
        // The answer may still work: the visitor can type.
        fail(error instanceof Refused && error.reason === 'rate_limited' ? 'rate_limited' : 'deaf');
      }
    }
  }, [ask, begin, fail, wake]);

  const talk = useCallback(() => {
    if (status === 'idle') {
      listen();
    } else if (status === 'listening') {
      recorder.current?.finish();
    } else {
      stop();
    }
  }, [listen, status, stop]);

  const setSound = useCallback((on: boolean) => {
    setSoundOn(on);

    if (on) {
      wake();
    } else {
      hush.current();
    }
  }, [wake]);

  useEffect(() => () => {
    job.current?.abort();
    context.current?.close().catch(() => {});
    context.current = null;
  }, []);

  return useMemo(() => ({
    status, turns, notice, level, sound, setSound, ask, introduce, talk, stop,
  }), [status, turns, notice, sound, setSound, ask, introduce, talk, stop]);
};
