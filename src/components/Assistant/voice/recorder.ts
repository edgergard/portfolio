import { LIMITS } from '@/lib/assistant/protocol';
import { loudness } from './player';

/** A question ends after this much silence, seconds. */
const PAUSE = 1.6;
/** Nobody has said anything for this long: stop listening. */
const PATIENCE = 8;
/** How often the recorder listens to itself, seconds. */
const TICK = 0.05;
/** This much sound makes speech, seconds; a click of the button is shorter. */
const SPEECH = 0.18;

/** The first sound of a microphone is cut or missing: what comes this soon after it says nothing. */
const SETTLE = 0.1;
/** The quietest of this many moments is the noise of the room: speech always has gaps. */
const ROOM = 60;

/**
 * Decides when the visitor has finished: 'on' while they may go on. Told the time with every
 * volume, because a busy page is late to listen.
 */
export const createEar = () => {
  const recent: number[] = [];
  let ready: number | undefined;
  let before = 0;
  let loud = 0;
  let last = 0;

  return (volume: number, time: number): 'on' | 'done' | 'nothing' => {
    if (volume > 0) {
      ready ??= time + SETTLE;
    }

    if (ready === undefined || time < ready) {
      before = time;

      return time >= PATIENCE ? 'nothing' : 'on';
    }

    recent.push(volume);

    if (recent.length > ROOM) {
      recent.shift();
    }

    if (volume > Math.max(0.012, Math.min(...recent) * 3)) {
      loud += time - before;
      last = time;
    }

    before = time;

    if (loud < SPEECH) {
      return time >= PATIENCE ? 'nothing' : 'on';
    }

    return time - last >= PAUSE ? 'done' : 'on';
  };
};

/** The first format the browser can record; Safari knows MP4, the others WebM or Ogg. */
const FORMATS = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];

export type Recorder = {
  /** The recording once it is over; null when nothing was said. */
  done: Promise<Blob | null>;
  /** The question is finished. */
  finish: () => void;
  /** Throws the recording away. */
  cancel: () => void;
  /** Loudness now, 0 to 1. */
  level: () => number;
};

/** Why the microphone can't be used. */
export type MicError = 'mic_denied' | 'mic_missing';

export const micError = (error: unknown): MicError =>
  (error instanceof DOMException && ['NotAllowedError', 'SecurityError'].includes(error.name)
    ? 'mic_denied'
    : 'mic_missing');

/** Opens the microphone, which may ask the visitor first, and records until they finish. */
export const openRecorder = async (): Promise<Recorder> => {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  // As much sound as comes between two ticks.
  const samples = new Float32Array(2048);
  let timer: ReturnType<typeof setInterval> | undefined;
  let limit: ReturnType<typeof setTimeout> | undefined;

  const release = () => {
    clearInterval(timer);
    clearTimeout(limit);
    stream.getTracks().forEach(track => track.stop());
    context.close().catch(() => {});
  };

  try {
    const mimeType = FORMATS.find(format => MediaRecorder.isTypeSupported(format));
    const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
    const ear = createEar();
    const parts: Blob[] = [];
    let wanted = true;

    analyser.fftSize = samples.length;
    context.createMediaStreamSource(stream).connect(analyser);

    const end = (keep: boolean) => {
      wanted = keep;

      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    };

    // Also comes by itself when the microphone is unplugged.
    const done = new Promise<Blob | null>(resolve => {
      recorder.ondataavailable = event => parts.push(event.data);
      recorder.onstop = () => {
        release();
        const recording = new Blob(parts, { type: recorder.mimeType });

        resolve(wanted && recording.size ? recording : null);
      };
    });

    recorder.start();
    limit = setTimeout(() => end(true), LIMITS.seconds * 1000);
    timer = setInterval(() => {
      // Deaf until the browser wakes it up: then only a press or the limit ends the question.
      if (context.state !== 'running') {
        context.resume().catch(() => {});

        return;
      }

      const state = ear(loudness(analyser, samples, 1), context.currentTime);

      if (state !== 'on') {
        end(state === 'done');
      }
    }, TICK * 1000);

    return {
      done,
      finish: () => end(true),
      cancel: () => end(false),
      level: () => loudness(analyser, samples, 6),
    };
  } catch (error) {
    release();
    throw error;
  }
};
