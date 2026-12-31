import { useRef } from 'react';
import { useCurrentTheme } from '@/theme';
import { useAssistant } from './context';
import { RINGS_SHADER } from './ringsShader';
import { createTrail } from './trail';
import { useShader } from './useShader';

const MAX_DPR = 2;

/** How fast the light passes over the rings, radians a second. */
const FLOW = 1.15;

/** One step of a value on its way to another; the rate is per second. */
const near = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-dt * rate));

/** Thin rings around the button on the first screen that answer the voice. */
const Rings = ({ reduced }: { reduced: boolean }) => {
  const { berth, level, away, status } = useAssistant();
  const theme = useCurrentTheme();
  const state = useRef({
    time: 0, flow: 0, stir: 0, inward: 0, strength: 1, loud: 0, trail: createTrail(),
  });

  const canvas = useShader({
    fragment: RINGS_SHADER,
    maxDpr: MAX_DPR,
    frame: (set, dt, el) => {
      const s = state.current;
      const box = el.getBoundingClientRect();
      const at = berth?.getBoundingClientRect() ?? box;
      const words = berth?.parentElement?.getBoundingClientRect().bottom ?? box.bottom;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      // On a wide screen the text stands to the left of the panel, on a phone above it.
      const beside = box.left > 1;

      const pace = dt * (reduced ? 0.5 : 1);

      s.time += pace;
      s.strength = near(s.strength, away ? 0 : 1, 6, dt);
      s.stir = near(s.stir, status === 'thinking' ? 1 : 0, 3, dt);
      s.inward = near(s.inward, status === 'listening' ? 1 : 0, 8, dt);
      // Summed up step by step, so that the light turns round smoothly when listening starts.
      s.flow += pace * FLOW * (1 - 2 * s.inward);
      s.loud = near(s.loud, level.current * (reduced ? 0.4 : 1), 26, dt);

      set('uTime', s.time);
      set('uFlow', s.flow);
      set('uStir', s.stir);
      set('uInward', s.inward);
      set('uStrength', s.strength);
      set('uLight', theme === 'light' ? 1 : 0);
      set('uCentre', (at.left + at.width / 2 - box.left) * dpr, (box.bottom - at.top - at.height / 2) * dpr);
      set('uStart', at.width / 2);
      set('uReach', Math.max(300, Math.min(460, box.width * 0.62)));
      set('uEdge', beside ? 110 : 0, beside ? 0 : 70);
      set('uWords', words - box.top);
      set('uVoice', s.trail(dt, s.loud));

      return { width: box.width, height: box.height };
    },
  });

  return <canvas ref={canvas} aria-hidden className="va-rings" />;
};

export default Rings;
