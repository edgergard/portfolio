import { useRef } from 'react';
import { useCurrentTheme } from '@/theme';
import { useAssistant } from '../context';
import { useShader } from '../useShader';
import { DUST_FRAGMENT, DUST_VERTEX } from './dustShader';
import { RINGS_SHADER } from './ringsShader';
import { createTrail } from './trail';

const PICTURES = {
  rings: { fragment: RINGS_SHADER, maxDpr: 2 },
  dust: { fragment: DUST_FRAGMENT, vertex: DUST_VERTEX, points: 15_000, maxDpr: 2 },
};

const near = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-dt * rate));

type Props = { look: keyof typeof PICTURES; reduced: boolean };

/** What surrounds the button on the first screen and answers the voice. */
const Backdrop = ({ look, reduced }: Props) => {
  const { berth, level, away, status } = useAssistant();
  const theme = useCurrentTheme();
  const state = useRef({
    time: 0, spin: 0, stir: 0, gather: 0, inward: 0, strength: 1, loud: 0, trail: createTrail(),
  });

  const canvas = useShader({
    ...PICTURES[look],
    frame: (set, dt, el) => {
      const s = state.current;
      const box = el.getBoundingClientRect();
      const at = berth?.getBoundingClientRect() ?? box;
      const dpr = Math.min(window.devicePixelRatio || 1, PICTURES[look].maxDpr);
      const pace = reduced ? 0.5 : 1;
      const loud = status === 'speaking' || status === 'listening';

      s.time += dt * pace;
      s.strength = near(s.strength, away ? 0 : 1, 6, dt);
      s.stir = near(s.stir, status === 'thinking' ? 1 : 0, 3, dt);
      s.gather = near(s.gather, loud && !reduced ? 1 : 0, 2.6, dt);
      s.inward = near(s.inward, status === 'listening' ? 1 : 0, 8, dt);
      s.spin += dt * pace * (0.10 + 1.7 * s.stir);
      s.loud = near(s.loud, level.current * (reduced ? 0.4 : 1), 26, dt);

      set('uTime', s.time);
      set('uSpin', s.spin);
      set('uStir', s.stir);
      set('uGather', s.gather);
      set('uInward', s.inward);
      set('uStrength', s.strength);
      set('uLight', theme === 'light' ? 1 : 0);
      set('uCentre', (at.left + at.width / 2 - box.left) * dpr, (box.bottom - at.top - at.height / 2) * dpr);
      set('uStart', at.width / 2);
      // On a wide screen the text is on the left of the panel, on a phone above it.
      set('uEdge', box.left > 1 ? 110 : 0, box.left > 1 ? 0 : 70);
      // Far enough to fill the panel, but thin by the time they reach the words.
      set('uReach', Math.max(300, Math.min(460, box.width * 0.62)));
      set('uVoice', s.trail(dt, s.loud));

      return { width: box.width, height: box.height };
    },
  });

  return <canvas ref={canvas} aria-hidden className="va-backdrop" />;
};

export default Backdrop;
