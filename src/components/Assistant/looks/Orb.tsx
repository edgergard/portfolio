import { useRef } from 'react';
import { useCurrentTheme } from '@/theme';
import { useAssistant } from '../context';
import { useShader } from '../useShader';
import { ORB_SHADER } from './orbShader';
import { createTrail } from './trail';

/** The canvas is this many balls wide: the light under the ball needs room. */
const ROOM = 1.6;

/** The wine is a spring: it lags behind the ball when the ball moves, and sways on after it stops. */
const SWAY = { stiffness: 46, damping: 3.4, push: 0.0042, most: 0.42 };

const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value));

/** The voice button of this look: a glass ball with wine that answers the voice. */
const Orb = ({ reduced }: { reduced: boolean }) => {
  const { level, status, away } = useAssistant();
  const theme = useCurrentTheme();
  const state = useRef({
    time: 0,
    spin: 0,
    stir: 0,
    loud: 0,
    glow: 1,
    /** Where the ball was on the screen and how fast it moved. */
    x: NaN,
    vx: 0,
    tilt: 0,
    speed: 0,
    trail: createTrail(),
  });

  const canvas = useShader({
    fragment: ORB_SHADER,
    frame: (set, dt, el) => {
      const s = state.current;
      const box = el.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const pace = reduced ? 0.5 : 1;

      s.time += dt * pace;
      s.stir += ((status === 'thinking' ? 1 : 0) - s.stir) * (1 - Math.exp(-dt * 2.6));
      s.spin += dt * pace * (0.15 + 3.4 * s.stir);
      s.glow += ((away ? 0 : 1) - s.glow) * (1 - Math.exp(-dt * 6));
      s.loud += (level.current * (reduced ? 0.4 : 1) - s.loud) * (1 - Math.exp(-dt * 26));

      // Pixels a second across the screen; the flight to the corner is what it feels.
      const vx = dt > 0 && !Number.isNaN(s.x) ? (x - s.x) / dt : 0;
      const push = reduced ? 0 : clamp((vx - s.vx) * SWAY.push, 6);

      s.x = x;
      s.vx = vx;
      s.speed += (-SWAY.stiffness * s.tilt - SWAY.damping * s.speed) * dt + push * 0.12;
      s.tilt = clamp(s.tilt + s.speed * dt, SWAY.most);

      const swirl = s.stir * 0.20;

      set('uTime', s.time);
      set('uSpin', s.spin);
      set('uStir', s.stir);
      set('uGlow', s.glow);
      set('uRoom', ROOM);
      set('uLight', theme === 'light' ? 1 : 0);
      set(
        'uTilt',
        0.045 * Math.sin(s.time * 0.8) + s.tilt + swirl * Math.cos(s.time * 4.6),
        0.035 * Math.cos(s.time * 0.63) + swirl * Math.sin(s.time * 4.6),
      );
      set('uVoice', s.trail(dt, s.loud));
      el.dataset.live = '';

      // In the corner it is drawn at the size it has there, in flight at its full size.
      const resting = away && el.closest<HTMLElement>('.va-button')?.dataset.at === 'corner';

      return resting
        ? { width: box.width, height: box.height }
        : { width: el.clientWidth, height: el.clientHeight };
    },
  });

  return (
    <>
      <canvas ref={canvas} aria-hidden className="va-orb" />
      {/* Before the first frame and without WebGL. */}
      <span aria-hidden className="va-orb-still" />
    </>
  );
};

export default Orb;
