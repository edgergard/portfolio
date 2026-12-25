import { useRef } from 'react';
import { useCurrentTheme } from '../../../theme';
import { useAssistant } from '../context';
import { HISTORY, RINGS_SHADER } from './ringsShader';
import { useShader } from './shader';

/** A new moment of the voice joins the rings this often, seconds. */
const BEAT = 1 / 40;

/** Look 2: the whole wine panel answers the voice with rings around the button. */
const Rings = ({ reduced }: { reduced: boolean }) => {
  const { berth, level, away } = useAssistant();
  const theme = useCurrentTheme();
  const state = useRef({ time: 0, beat: 0, strength: 1, voice: new Float32Array(HISTORY) });

  const canvas = useShader({
    fragment: RINGS_SHADER,
    maxDpr: 1.5,
    frame: (set, dt, el) => {
      const s = state.current;
      const box = el.getBoundingClientRect();
      const at = berth?.getBoundingClientRect() ?? box;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      s.time += dt * (reduced ? 0.5 : 1);
      s.beat += dt;
      s.strength += ((away ? 0 : 1) - s.strength) * (1 - Math.exp(-dt * 6));

      while (s.beat > BEAT) {
        s.beat -= BEAT;
        s.voice.copyWithin(1, 0);
        s.voice[0] = level.current * (reduced ? 0.4 : 1);
      }

      set('uTime', s.time);
      set('uCentre', (at.left + at.width / 2 - box.left) * dpr, (box.bottom - at.top - at.height / 2) * dpr);
      set('uStart', at.width / 2);
      set('uReach', Math.max(box.width, box.height) * 0.72);
      set('uStrength', s.strength * (theme === 'light' ? 1.15 : 1));
      set('uVoice', s.voice);

      return { width: box.width, height: box.height };
    },
  });

  return <canvas ref={canvas} aria-hidden className="va-rings" />;
};

export default Rings;
