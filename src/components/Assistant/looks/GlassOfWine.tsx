import { useCurrentTheme } from '../../../theme';
import { useAssistant, type Status } from '../context';
import { GLASS_SHADER } from './glassShader';
import { useShader } from './shader';
import { useRef } from 'react';

/** How high the wine stands: it rises while the assistant listens. */
const FILL: Record<Status, number> = { idle: 0, listening: 0.2, thinking: 0.05, speaking: 0.06 };

const WINES = {
  dark: { deep: [0.11, 0, 0.02], wine: [0.44, 0.045, 0.1], bright: [0.8, 0.13, 0.25] },
  light: { deep: [0.2, 0, 0.04], wine: [0.47, 0.03, 0.1], bright: [0.84, 0.12, 0.25] },
};

type Props = {
  reduced: boolean;
  /** Size on screen; in the corner the canvas is scaled down and needs fewer pixels. */
  sizeOf: () => number;
};

/** Look 1: a glass ball with wine that the voice sets in motion. */
const GlassOfWine = ({ reduced, sizeOf }: Props) => {
  const { status, level, sway } = useAssistant();
  const theme = useCurrentTheme();
  const state = useRef({ time: 0, level: 0, fill: 0, x: 0, z: 0, vx: 0, vz: 0, swirl: 0 });

  const canvas = useShader({
    fragment: GLASS_SHADER,
    frame: (set, dt) => {
      const s = state.current;
      const wine = WINES[theme];
      const ease = 1 - Math.exp(-dt * 5);

      s.time += dt * (reduced ? 0.5 : 1);
      s.level += (level.current - s.level) * (1 - Math.exp(-dt * 14));
      s.fill += (FILL[status] - s.fill) * ease * 0.5;
      s.swirl += ((status === 'thinking' ? 1 : 0) - s.swirl) * ease * 0.6;

      // The wine hangs on a spring: a flight throws it back, then it settles.
      const push = reduced ? 0 : 1;

      s.vx += (-sway.current.x * 900 * push - s.x * 60 - s.vx * 3.4) * dt;
      s.vz += (sway.current.y * 700 * push - s.z * 60 - s.vz * 3.4) * dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;

      const turn = s.time * 5.2;
      const swirl = s.swirl * (reduced ? 0.08 : 0.24);
      const clamp = (v: number) => Math.max(-0.55, Math.min(0.55, v));

      set('uTime', s.time);
      set('uLevel', s.level * (reduced ? 0.4 : 1));
      set('uFill', s.fill);
      set('uTilt', clamp(s.x + Math.cos(turn) * swirl), clamp(s.z + Math.sin(turn) * swirl * 0.7));
      set('uDeep', ...wine.deep);
      set('uWine', ...wine.wine);
      set('uBright', ...wine.bright);
      const size = sizeOf();

      set('uDetail', size > 120 ? 1 : 0);

      return { width: size, height: size };
    },
  });

  return <canvas ref={canvas} aria-hidden className="va-glass" />;
};

export default GlassOfWine;
