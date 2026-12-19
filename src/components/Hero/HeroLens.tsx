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

type Spring = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; raf: number };

/**
 * The hero's liquid glass lens: a round piece of glass over a slowly turning colour orb
 * (styles.css .lens, .lens-orb). Frosted everywhere (and in the static HTML); once on the client
 * in Chromium it also refracts, so the orb flows inside the glass like liquid.
 * The block tilts in 3D after the pointer, with the orb behind and the lens in front (parallax)
 * and a highlight running over the glass; it eases back when the pointer leaves. Still under
 * reduced motion.
 */
const HeroLens = ({ children }: { children: ReactNode }) => {
  const [refract, setRefract] = useState(false);
  const reduced = usePrefersReducedMotion();
  const scene = useRef<HTMLDivElement>(null);
  const shine = useRef<HTMLDivElement>(null);
  const spring = useRef<Spring>({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, raf: 0 });

  useEffect(() => {
    setRefract(canRefract());
    const s = spring.current;

    return () => cancelAnimationFrame(s.raf);
  }, []);

  const apply = (x: number, y: number) => {
    if (scene.current) {
      scene.current.style.transform = `rotateY(${x * TILT_Y}deg) rotateX(${-y * TILT_X}deg)`;
    }

    if (shine.current) {
      shine.current.style.setProperty('--sx', `${50 - x * 80}%`);
      shine.current.style.setProperty('--sy', `${45 - y * 80}%`);
    }
  };

  const tick = () => {
    const s = spring.current;

    s.vx = (s.vx + (s.tx - s.x) * 0.08) * 0.8;
    s.vy = (s.vy + (s.ty - s.y) * 0.08) * 0.8;
    s.x += s.vx;
    s.y += s.vy;
    apply(s.x, s.y);
    const rest = Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y);
    const moving = rest > 0.001;

    s.raf = moving ? requestAnimationFrame(tick) : 0;
  };

  const aim = (x: number, y: number) => {
    const s = spring.current;

    s.tx = x;
    s.ty = y;
    if (!s.raf) {
      s.raf = requestAnimationFrame(tick);
    }
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced) {
      return;
    }

    const r = e.currentTarget.getBoundingClientRect();

    aim((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  };

  return (
    <div
      data-testid="hero-lens"
      onPointerMove={onMove}
      onPointerLeave={() => aim(0, 0)}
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
