'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { usePrefersReducedMotion } from '@/utils/reducedMotion';

/**
 * True in Chromium, the only engine that bends the backdrop through an SVG filter
 * (backdrop-filter: url(#…)). Safari and Firefox keep the frosted lens.
 */
type UAData = { brands?: { brand: string }[] };

const canRefract = () => {
  const data = (navigator as Navigator & { userAgentData?: UAData }).userAgentData;

  return Boolean(data?.brands?.some(b => b.brand === 'Chromium'))
    && typeof CSS !== 'undefined' && CSS.supports('backdrop-filter', 'url(#lens-refract)');
};

/** Max tilt, in degrees, when the pointer is at the block's edge. */
const TILT_Y = 18;
const TILT_X = 14;

type Tilt = {
  x: number; y: number; vx: number; vy: number; px: number; py: number; hover: boolean;
};

/** Idle sway: a slow figure the block drifts along on its own, as a share of the full tilt. */
const idle = (t: number) => ({ x: Math.sin(t / 2900) * 0.38, y: Math.sin(t / 3700 + 1) * 0.32 });

/**
 * The hero's liquid glass lens: a round piece of glass over a slowly turning colour orb
 * (styles.css .lens, .lens-orb). Frosted everywhere (and in the static HTML); once on the client
 * in Chromium it also refracts, so the orb flows inside the glass like liquid.
 * The block tilts in 3D with the orb behind and the lens in front (parallax) and a highlight
 * running over the glass: on its own it sways slowly; under the pointer it follows it, quicker.
 * Still under reduced motion.
 */
const HeroLens = ({ children }: { children: ReactNode }) => {
  const [refract, setRefract] = useState(false);
  const reduced = usePrefersReducedMotion();
  const scene = useRef<HTMLDivElement>(null);
  const shine = useRef<HTMLDivElement>(null);
  const tilt = useRef<Tilt>({ x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, hover: false });

  useEffect(() => {
    setRefract(canRefract());
  }, []);

  useEffect(() => {
    if (reduced) {
      return undefined;
    }

    const s = tilt.current;
    let raf = 0;

    const frame = (t: number) => {
      const target = s.hover ? { x: s.px, y: s.py } : idle(t);
      // Stiff spring under the pointer, a lazy one while drifting.
      const [k, damp] = s.hover ? [0.09, 0.78] : [0.012, 0.9];

      s.vx = (s.vx + (target.x - s.x) * k) * damp;
      s.vy = (s.vy + (target.y - s.y) * k) * damp;
      s.x += s.vx;
      s.y += s.vy;
      if (scene.current) {
        scene.current.style.transform = `rotateY(${s.x * TILT_Y}deg) rotateX(${-s.y * TILT_X}deg)`;
      }

      if (shine.current) {
        shine.current.style.setProperty('--sx', `${50 - s.x * 80}%`);
        shine.current.style.setProperty('--sy', `${45 - s.y * 80}%`);
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);

    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const s = tilt.current;

    s.hover = true;
    s.px = (e.clientX - r.left) / r.width - 0.5;
    s.py = (e.clientY - r.top) / r.height - 0.5;
  };

  return (
    <div
      data-testid="hero-lens"
      onPointerMove={onMove}
      onPointerLeave={() => {
        tilt.current.hover = false; 
      }}
      className="lens-stage relative mx-auto aspect-square w-full max-w-[320px] min-[900px]:max-w-[420px]"
    >
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id="lens-refract" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves={2} seed={11} result="noise" />
          <feGaussianBlur in="noise" stdDeviation="3" result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="90" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div ref={scene} data-testid="hero-lens-scene" className="lens-scene absolute inset-0">
        <div
          aria-hidden
          className="lens-orb absolute right-0 top-0 h-[82%] w-[82%] rounded-full [transform:translateZ(-40px)]"
        />
        <div
          data-refract={refract || undefined}
          className="lens absolute bottom-[4%] left-0 grid h-[76%] w-[76%] place-items-center rounded-full text-center [transform:translateZ(60px)]"
        >
          <div ref={shine} aria-hidden className="lens-shine pointer-events-none absolute inset-0 rounded-full" />
          {children}
        </div>
      </div>
    </div>
  );
};

export default HeroLens;
